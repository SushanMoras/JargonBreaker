import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import rulesConfig from './src/config/rulesConfig.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// CHANGED: allow both local dev and your deployed frontend URL.
// Set FRONTEND_URL in Railway/Render env vars once you have the Vercel/Netlify URL.
const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Primary model tried first; falls back to secondary only when primary's
// quota is exhausted (HTTP 429). Order = usage priority.
const primaryModel = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });
const fallbackModel = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

let primaryExhausted = false; // once true for this server run, skip straight to fallback

const getCategoriesForType = (type) => {
  if (!rulesConfig[type]) return [];
  return [...new Set(rulesConfig[type].redFlagRules.map(rule => rule.category))];
};

const cleanJson = (text) => {
  return text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
};

const isQuotaError = (error) =>
  error?.status === 429 || error?.message?.includes('quota') || error?.message?.includes('RESOURCE_EXHAUSTED');

const isTransientError = (error) =>
  error?.status === 503 ||
  error?.message?.includes('fetch failed') ||
  error?.message?.includes('Service Unavailable');

const generateWithModel = async (activeModel, requestConfig, maxRetries = 3) => {
  let lastError;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await activeModel.generateContent(requestConfig);
    } catch (error) {
      lastError = error;
      if (!isTransientError(error) || attempt === maxRetries) throw error;
      const delayMs = attempt * 1500;
      console.warn(`⚠️ Attempt ${attempt} failed (${error.status || 'network'}). Retrying in ${delayMs}ms...`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
};

const generateWithRetry = async (requestConfig, maxRetries = 3) => {
  if (!primaryExhausted) {
    try {
      return await generateWithModel(primaryModel, requestConfig, maxRetries);
    } catch (error) {
      if (!isQuotaError(error)) throw error;
      console.warn('⚠️ gemini-3.1-flash-lite quota exhausted — switching to gemini-3.5-flash for the rest of this session.');
      primaryExhausted = true;
    }
  }
  return generateWithModel(fallbackModel, requestConfig, maxRetries);
};

export function generateSummary(scoredClauses) {
  const summary = {
    totalClauses: scoredClauses.length,
    highRisk: 0,
    mediumRisk: 0,
    lowRisk: 0,
    safe: 0
  };

  scoredClauses.forEach(clause => {
    const risk = String(clause.riskLevel).toLowerCase();
    if (risk === 'high') summary.highRisk++;
    else if (risk === 'medium') summary.mediumRisk++;
    else if (risk === 'low') summary.lowRisk++;
    else summary.safe++;
  });

  return summary;
}

// ==========================================
// ROUTE 0: Health check (for uptime pings / deploy verification)
// ==========================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// ==========================================
// ROUTE 1: Document Type Detection
// ==========================================
app.post('/api/detect-type', async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ error: 'No text provided for classification.' });
  }

  try {
    const systemInstruction = `You are an expert legal document classification engine. Evaluate the provided document excerpt and output ONLY a valid JSON object matching this schema exactly:
    {
      "documentType": "rental" | "job_offer" | "loan",
      "confidence": <float between 0 and 1>
    }
    Do not include any conversational text, markdown code blocks, greetings, or explanations. Only return pure JSON.`;

    const result = await generateWithRetry({
      contents: [{ role: 'user', parts: [{ text: `Classify this document text:\n\n${text}` }] }],
      systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] },
    });

    const rawText = result.response.text();
    const resultText = cleanJson(rawText);
    const jsonResult = JSON.parse(resultText);
    res.json(jsonResult);
  } catch (error) {
    console.error('Error in /api/detect-type:', error);
    res.status(500).json({ error: 'Failed to process classification request with Gemini API.' });
  }
});

// ==========================================
// ROUTE 2: Clause Extraction
// ==========================================
app.post('/api/extract-clauses', async (req, res) => {
  const { text, documentType } = req.body;
  if (!text || !documentType) {
    return res.status(400).json({ error: 'Both text and documentType parameters are required.' });
  }

  const validCategories = getCategoriesForType(documentType);
  if (validCategories.length === 0) {
    return res.status(400).json({ error: `Invalid or unconfigured documentType: "${documentType}".` });
  }

  try {
    const systemInstruction = `You are a legal document scanner trained to flag problematic, high-risk, or non-compliant clauses based on Indian laws and regulatory norms.
    For the document classification "${documentType}", evaluate the text and extract segments that align with these target categories: ${JSON.stringify(validCategories)}.

    Output ONLY a valid JSON object matching this exact schema:
    {
      "clauses": [
        {
          "id": <sequential integer starting at 1>,
          "text": "exact literal text excerpted from the document segment containing the issue",
          "category": "must match one of the provided category targets exactly"
        }
      ]
    }
    Do not wrap your answer in markdown code blocks. Do not include introductory text or commentary. Output pure JSON only.`;

    const result = await generateWithRetry({
      contents: [{ role: 'user', parts: [{ text: `Scan this text for legal risks:\n\n${text}` }] }],
      systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] },
    });

    const rawText = result.response.text();
    const resultText = cleanJson(rawText);
    const jsonResult = JSON.parse(resultText);
    res.json(jsonResult);
  } catch (error) {
    console.error('Error in /api/extract-clauses:', error);
    res.status(500).json({ error: 'Failed to extract clauses with Gemini API.' });
  }
});

// ==========================================
// ROUTE 3: Red-Flag Risk Scoring
// ==========================================
app.post('/api/score-clauses', async (req, res) => {
  const { clauses, documentType } = req.body;

  if (!clauses || !Array.isArray(clauses) || !documentType) {
    return res.status(400).json({ error: "Parameters 'clauses' (array) and 'documentType' are required." });
  }

  const documentRules = rulesConfig[documentType]?.redFlagRules || [];

  try {
    const scoredClauses = [];

    for (const clause of clauses) {
      // Check against ALL rules for this document type, not just rules matching
      // clause.category, since extraction-assigned categories don't always align
      // with the category a rule is filed under.
      const candidateRules = documentRules;

      if (candidateRules.length === 0) {
        scoredClauses.push({
          id: clause.id,
          text: clause.text,
          category: clause.category,
          riskLevel: "safe",
          reason: "No red-flag configurations exist for this document type.",
          whatToNegotiate: "None Required"
        });
        continue;
      }

      const systemInstruction = `You are an elite legal auditor analyzing Indian contract violations.
      Evaluate if the provided clause text violates ANY of the conditions detailed in these
      reference rules. Check every rule's description against the clause's actual content —
      do not rely on the clause's stated category, since category tags can be imperfect:
      ${JSON.stringify(candidateRules)}

      Output ONLY a valid JSON object with this exact schema:
      {
        "matchesRule": true | false,
        "matchedRuleId": "the_id_of_the_violated_rule_or_null",
        "customExplanation": "Provide a concise explanation detailing why this clause triggers the rule's criteria, or output null if safe."
      }
      Do not include any conversational text or markdown code blocks. Pure JSON format only.`;

      const result = await generateWithRetry({
        contents: [{ role: 'user', parts: [{ text: `Evaluate this clause text:\n"${clause.text}"\nExtraction-assigned category (may be imperfect): "${clause.category}"` }] }],
        systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] }
      });

      const rawText = result.response.text();
      const auditResult = JSON.parse(cleanJson(rawText));

      if (auditResult.matchesRule) {
        const ruleData = candidateRules.find(r => r.id === auditResult.matchedRuleId) || candidateRules[0];

        scoredClauses.push({
          id: clause.id,
          text: clause.text,
          category: clause.category,
          riskLevel: ruleData.severity,
          reason: auditResult.customExplanation || ruleData.description,
          whatToNegotiate: ruleData.whatToNegotiate
        });
      } else {
        scoredClauses.push({
          id: clause.id,
          text: clause.text,
          category: clause.category,
          riskLevel: "safe",
          reason: "This clause aligns with standard parameters and does not trigger any configured red flags.",
          whatToNegotiate: "None"
        });
      }
    }

    const summary = generateSummary(scoredClauses);

    res.json({ scoredClauses, summary });

  } catch (error) {
    console.error('Error in /api/score-clauses:', error);
    res.status(500).json({ error: 'Failed to score clauses with Gemini API.' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Backend pipeline listening at http://localhost:${PORT}`);
});