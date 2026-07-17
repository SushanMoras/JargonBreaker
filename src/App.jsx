import React, { useState, useMemo } from 'react';

const SAMPLES = [
  {
    name: "Indian Residential Rental Lease Agreement",
    text: "The Tenant hereby deposits a sum of Rs. 2,50,000 as a security deposit (monthly rent is Rs. 20,000). The Landlord shall retain this security deposit after the completion of tenancy and has no obligation to define a fixed return window. Furthermore, the Landlord reserves the absolute right to break into and inspect the premises at any time of day or night without prior notice. If any minor covenant is breached, the full security deposit shall be entirely forfeited automatically, and the tenant will immediately be subject to eviction without legal recourse or written notice period."
  },
  {
    name: "Corporate Employment Job Offer Contract",
    text: "Employee agrees that following the termination of this employment agreement for any reason whatsoever, Employee shall be completely restricted from operating, joining, or consulting with any technology or software company inside the borders of India for a timeline of five (5) consecutive years. Any operational dispute regarding intellectual property or discrimination will bypass standard courts and be managed purely by private binding arbitration. The company reserves the right to terminate employee on 24 hours notice, while employee must provide 90 days notice."
  },
  {
    name: "Micro Lending Consumer Loan Disclosure",
    text: "The Borrower acknowledges a convenience interest rate charge calculated flatly at 48% annually on the aggregate credit amount. The lender reserves the complete right to alter the rate of interest, loan parameters, or fee structure mid-tenure at its absolute discretion without notice to the Borrower. If any single payment cycle is delayed past 24 hours, an additional late payment penalty fee equal to 15% of the total principal loan balance will be added immediately to the account."
  }
];

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5001";

export default function App() {
  const [documentText, setDocumentText] = useState("");
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [copiedId, setCopiedId] = useState(null);

  const handleAnalyze = async () => {
    if (!documentText.trim()) return;

    setError(null);
    setAnalysisResult(null);
    setActiveFilter("all");
    setExpandedIds(new Set());

    try {
      setLoadingStep("detecting");
      const detectRes = await fetch(`${BACKEND_URL}/api/detect-type`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: documentText })
      });
      if (!detectRes.ok) throw new Error(`Step 1 (Classification) failed with status ${detectRes.status}`);
      const detectData = await detectRes.json();
      const detectedType = detectData.documentType;

      setLoadingStep("extracting");
      const extractRes = await fetch(`${BACKEND_URL}/api/extract-clauses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: documentText, documentType: detectedType })
      });
      if (!extractRes.ok) throw new Error(`Step 2 (Clause Extraction) failed with status ${extractRes.status}`);
      const extractData = await extractRes.json();

      if (!extractData.clauses || extractData.clauses.length === 0) {
        setAnalysisResult({
          documentType: detectedType,
          scoredClauses: [],
          summary: { totalClauses: 0, highRisk: 0, mediumRisk: 0, lowRisk: 0, safe: 0 }
        });
        setLoadingStep("");
        return;
      }

      setLoadingStep("scoring");
      const scoreRes = await fetch(`${BACKEND_URL}/api/score-clauses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clauses: extractData.clauses, documentType: detectedType })
      });
      if (!scoreRes.ok) throw new Error(`Step 3 (Risk Scoring) failed with status ${scoreRes.status}`);
      const scoreData = await scoreRes.json();

      setAnalysisResult({
        documentType: detectedType,
        scoredClauses: scoreData.scoredClauses,
        summary: scoreData.summary
      });
    } catch (err) {
      console.error("Pipeline Error:", err);
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setLoadingStep("");
    }
  };

  const toggleExpand = (id) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleCopy = async (clause) => {
    const text = `Clause: "${clause.text}"\n\nRisk: ${clause.riskLevel.toUpperCase()}\nReason: ${clause.reason}\nNegotiate: ${clause.whatToNegotiate}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(clause.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // clipboard unavailable, silently ignore
    }
  };

  const filteredClauses = useMemo(() => {
    if (!analysisResult) return [];
    if (activeFilter === "all") return analysisResult.scoredClauses;
    return analysisResult.scoredClauses.filter(
      c => String(c.riskLevel).toLowerCase() === activeFilter
    );
  }, [analysisResult, activeFilter]);

  const getSeverityStyles = (severity) => {
    switch (String(severity).toLowerCase()) {
      case 'high':
        return { bg: 'bg-red-50 border-red-200', badge: 'bg-red-100 text-red-800', borderLeft: 'border-l-4 border-l-red-500' };
      case 'medium':
        return { bg: 'bg-amber-50 border-amber-200', badge: 'bg-amber-100 text-amber-800', borderLeft: 'border-l-4 border-l-amber-500' };
      case 'low':
        return { bg: 'bg-blue-50 border-blue-200', badge: 'bg-blue-100 text-blue-800', borderLeft: 'border-l-4 border-l-blue-500' };
      default:
        return { bg: 'bg-emerald-50 border-emerald-200', badge: 'bg-emerald-100 text-emerald-800', borderLeft: 'border-l-4 border-l-emerald-500' };
    }
  };

  const summary = analysisResult?.summary;
  const total = summary?.totalClauses || 1;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 py-10 px-4 md:px-12">
      <div className="max-w-6xl mx-auto">

        <header className="mb-8 text-center md:text-left">
          <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
            ⚖️ JargonBreaker AI Pipeline
          </h1>
          <p className="text-slate-400 mt-2 text-sm md:text-base">
            Instantly audit legal agreements, extract toxic clauses, and generate negotiation talking points.
          </p>
        </header>

        <section className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">⚡ Quick-Test Samples (For Judges)</p>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((sample, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setDocumentText(sample.text);
                  setError(null);
                  setAnalysisResult(null);
                }}
                className="px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 active:bg-slate-600 border border-slate-700 rounded-lg transition-all hover:scale-105"
              >
                📂 {sample.name}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 shadow-lg">
            <textarea
              value={documentText}
              onChange={(e) => setDocumentText(e.target.value)}
              placeholder="Paste raw contract text here, or click one of the quick-test samples above..."
              className="w-full h-48 bg-slate-950 border border-slate-800 rounded-lg p-4 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono leading-relaxed transition-shadow"
            />
            <div className="mt-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <button
                onClick={handleAnalyze}
                disabled={!!loadingStep || !documentText.trim()}
                className="w-full md:w-auto px-6 py-3 font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 transition-all active:scale-95 text-sm shadow-md"
              >
                {loadingStep ? "Running Audit..." : "🔍 Run Audit Pipeline"}
              </button>

              {loadingStep && (
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-xs font-mono text-blue-400 font-semibold animate-pulse">
                    {loadingStep === "detecting" && "👉 Step 1: Classifying Document Type..."}
                    {loadingStep === "extracting" && "👉 Step 2: Scanning & Extracting Clauses..."}
                    {loadingStep === "scoring" && "👉 Step 3: Auditing Rules & Scoring Risks..."}
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-8 p-4 bg-red-950/50 border border-red-800/80 rounded-xl text-red-200 text-xs md:text-sm font-mono flex flex-col gap-2 shadow-lg">
            <span className="font-bold text-red-400">🚨 PIPELINE BREAKAGE ENCOUNTERED:</span>
            <span>{error}</span>
          </div>
        )}

        {analysisResult && (
          <div className="space-y-6 animate-fadeIn">

            <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Risk Distribution</span>
                <span className="text-xs text-blue-400 font-mono uppercase font-bold">{analysisResult.documentType}</span>
              </div>
              <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden flex">
                <div className="bg-red-500 transition-all duration-700" style={{ width: `${(summary.highRisk / total) * 100}%` }} />
                <div className="bg-amber-500 transition-all duration-700" style={{ width: `${(summary.mediumRisk / total) * 100}%` }} />
                <div className="bg-blue-500 transition-all duration-700" style={{ width: `${(summary.lowRisk / total) * 100}%` }} />
                <div className="bg-emerald-500 transition-all duration-700" style={{ width: `${(summary.safe / total) * 100}%` }} />
              </div>
            </div>

            <section className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { key: "all", label: "All Clauses", value: summary.totalClauses, color: "text-slate-200", ring: "ring-slate-500" },
                { key: "high", label: "🔴 High Risk", value: summary.highRisk, color: "text-red-500", ring: "ring-red-500" },
                { key: "medium", label: "🟡 Med Risk", value: summary.mediumRisk, color: "text-amber-500", ring: "ring-amber-500" },
                { key: "low", label: "🔵 Low Risk", value: summary.lowRisk, color: "text-blue-500", ring: "ring-blue-500" },
                { key: "safe", label: "🟢 Safe", value: summary.safe, color: "text-emerald-500", ring: "ring-emerald-500" },
              ].map(card => (
                <button
                  key={card.key}
                  onClick={() => setActiveFilter(card.key)}
                  className={`bg-slate-800 border border-slate-700 rounded-xl p-4 shadow text-center transition-all hover:scale-105 ${
                    activeFilter === card.key ? `ring-2 ${card.ring}` : ''
                  }`}
                >
                  <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">{card.label}</p>
                  <p className={`text-2xl font-bold mt-1 ${card.color}`}>{card.value}</p>
                </button>
              ))}
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                  📋 Showing {filteredClauses.length} of {analysisResult.summary.totalClauses} Clauses
                </h3>
                {activeFilter !== "all" && (
                  <button
                    onClick={() => setActiveFilter("all")}
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold"
                  >
                    Clear filter ✕
                  </button>
                )}
              </div>

              {filteredClauses.length === 0 ? (
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 text-center text-slate-500">
                  No clauses match this filter.
                </div>
              ) : (
                filteredClauses.map((clause) => {
                  const styles = getSeverityStyles(clause.riskLevel);
                  const isExpanded = expandedIds.has(clause.id);
                  return (
                    <div
                      key={clause.id}
                      className={`border rounded-xl shadow-md overflow-hidden text-slate-900 transition-all ${styles.bg} ${styles.borderLeft}`}
                    >
                      <button
                        onClick={() => toggleExpand(clause.id)}
                        className="w-full text-left p-5 flex flex-wrap items-center gap-x-3 gap-y-2"
                      >
                        <span className="font-mono text-xs font-bold text-slate-500 uppercase tracking-wide">
                          Clause #{clause.id}
                        </span>
                        <span className="text-slate-400 text-xs">•</span>
                        <span className="font-mono text-xs font-bold text-slate-500 uppercase tracking-wide">
                          {clause.category.replace(/_/g, " ")}
                        </span>
                        <span className={`ml-auto px-2.5 py-1 text-xs font-extrabold uppercase rounded-full shadow-sm ${styles.badge}`}>
                          {clause.riskLevel} Risk
                        </span>
                        <span className="text-slate-500 text-xs ml-2 transition-transform duration-200" style={{ transform: isExpanded ? 'rotate(180deg)' : 'none' }}>
                          ▼
                        </span>
                      </button>

                      <div
                        className="overflow-hidden transition-all duration-300"
                        style={{ maxHeight: isExpanded ? '500px' : '0px' }}
                      >
                        <div className="px-5 pb-5">
                          <div className="mb-4 bg-white/60 rounded-lg p-3 border border-slate-200">
                            <p className="text-xs text-slate-500 font-semibold mb-1 select-none">Original Excerpt:</p>
                            <p className="text-sm font-medium leading-relaxed italic text-slate-800">"{clause.text}"</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                            <div>
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">🚨 Reason Flagged:</h4>
                              <p className="text-sm text-slate-700 leading-relaxed">{clause.reason}</p>
                            </div>
                            <div className="md:border-l md:pl-4 border-slate-200">
                              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">💬 How to Negotiate:</h4>
                              <p className="text-sm text-slate-700 font-medium leading-relaxed">{clause.whatToNegotiate}</p>
                            </div>
                          </div>

                          <button
                            onClick={(e) => { e.stopPropagation(); handleCopy(clause); }}
                            className="mt-4 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition-all"
                          >
                            {copiedId === clause.id ? "✓ Copied!" : "📋 Copy Talking Points"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}