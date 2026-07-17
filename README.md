# ⚖️ JargonBreaker

**Instantly audit legal agreements, extract toxic clauses, and generate negotiation talking points.**

Live app: [jargon-breaker.vercel.app](https://jargon-breaker.vercel.app)

## The Problem

Most people sign rental agreements, job offers, and loan contracts without reading — or fully understanding — the fine print. Predatory clauses (illegal deposit forfeiture, unenforceable non-competes, hidden loan penalties) go unnoticed until it's too late, and legal review is expensive or inaccessible for most people. JargonBreaker gives anyone a fast, AI-powered first read of a contract, flagging real legal red flags and explaining exactly what to push back on.

## Tech Stack

- **Frontend:** React (Vite) + Tailwind CSS
- **Backend:** Express (Node.js, ES modules)
- **AI:** Google Gemini API (`gemini-3.1-flash-lite`, with automatic failover to `gemini-3.5-flash` on quota exhaustion)
- **Database:** Supabase (client configured; optional save/history feature)
- **Deployment:** Railway (backend) + Vercel (frontend)

## How It Works

JargonBreaker runs a 3-step AI pipeline on any pasted contract text:

1. **Detect** (`/api/detect-type`) — classifies the document as a rental agreement, job offer, or loan disclosure.
2. **Extract** (`/api/extract-clauses`) — scans the text and pulls out clauses relevant to that document type's risk categories.
3. **Score** (`/api/score-clauses`) — checks each extracted clause against every rule in `rulesConfig.js` for that document type (not filtered by category, since AI-assigned categories can drift from a rule's filed category), and returns a risk level, plain-language reason, and a specific negotiation tip.

The rules in `rulesConfig.js` aren't AI-generated — they're researched from real sources: Indian tenant rights guides, Section 27 of the Indian Contract Act (non-compete enforceability), and RBI lending guidelines. This is what makes the AI's output grounded rather than generic — it's checking clauses against actual legal standards, not just "does this sound risky."

### Sources for `rulesConfig.js`

- **Rental rules** (deposit caps, refund timelines, notice periods, essential services): [The Model Tenancy Act, 2021 — official text, Ministry of Housing and Urban Affairs](https://mohua.gov.in/upload/uploadfiles/files/Model-Tenancy-Act-English-02_06_2021.pdf) · [PRS Legislative summary](https://prsindia.org/billtrack/the-model-tenancy-act-2021)
- **Job offer rules** (non-compete enforceability): [Section 27, Indian Contract Act, 1872 — overview](https://blog.ipleaders.in/overview-of-section-27-of-indian-contract-act-1872/) · [judicial precedents analysis](https://www.caclubindia.com/articles/the-enforceability-of-noncompete-clauses-in-india-section-27-and-judicial-precedents-53956.asp)
- **Loan rules** (interest rate transparency, prepayment penalties, fee disclosure): [RBI (Digital Lending) Directions, 2025 — official PDF](https://rbidocs.rbi.org.in/rdocs/notification/PDFs/GUIDELINESDIGITALLENDINGD5C35A71D8124A0E92AEB940A7D25BB3.PDF) · [RBI Fair Practices Code overview](https://bankkeeping.com/post/complete-guide-to-rbis-fair-practices-code-fpc-rules-reforms-impact-on-borrowers)

> Note: rental law in India varies by state — the Model Tenancy Act is a central template only a few states have formally adopted. Rules are written to reflect general/model-law principles, not a single state's binding statute.

## Setup Instructions

```bash
# clone and install
git clone https://github.com/SushanMoras/JargonBreaker.git
cd JargonBreaker
npm install

# create .env in the project root with:
GEMINI_API_KEY=your_gemini_key_here
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_BACKEND_URL=http://localhost:5001   # or your deployed backend URL

# run the backend
node server.js

# in a separate terminal, run the frontend
npm run dev
```

## Deployed App

Frontend: [jargon-breaker.vercel.app](https://jargon-breaker.vercel.app)
Backend: hosted on Railway

Three pre-loaded sample documents (rental, job offer, loan) are available on the live app for quick testing — no login required.
