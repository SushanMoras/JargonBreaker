// rulesConfig.js
// Real, researched red-flag patterns for JargonBreaker.
// Sources: Indian tenant rights guides, Indian Contract Act Section 27 (non-compete),
// RBI lending guidelines, consumer/legal-aid articles on rental, employment, and loan agreements.
// This is the reference rule set the AI checks each extracted clause against —
// this is what makes the AI "functional core" rather than a generic wrapper.

const rulesConfig = {
  rental: {
    documentType: "rental",
    redFlagRules: [
      {
        id: "deposit_too_high",
        category: "fees",
        description: "Security deposit exceeds 2-3 months' rent (standard range; some cities like Bangalore allow up to 10 months, so context matters)",
        severity: "medium",
        whatToNegotiate: "Ask for deposit to be reduced to 2-3 months' rent, or clarify local norms for the city."
      },
      {
        id: "unclear_deposit_refund",
        category: "fees",
        description: "No clear timeline or conditions specified for security deposit refund after vacating",
        severity: "high",
        whatToNegotiate: "Request a specific refund timeline (typically 30-60 days) and clear deduction criteria in writing."
      },
      {
        id: "unconditional_landlord_access",
        category: "termination",
        description: "Landlord reserves right to enter the property at any time without prior notice",
        severity: "high",
        whatToNegotiate: "Require at least 24 hours' written notice before any landlord visit, except emergencies."
      },
      {
        id: "illegal_eviction_clause",
        category: "termination",
        description: "Clause allows landlord to evict without following due legal process or court order, or without valid notice period",
        severity: "high",
        whatToNegotiate: "This may be legally unenforceable — insist on a clause requiring proper legal notice (30-90 days) and due process."
      },
      {
        id: "automatic_full_deposit_forfeiture",
        category: "fees",
        description: "Entire deposit forfeited automatically upon any breach, regardless of severity",
        severity: "high",
        whatToNegotiate: "Push for deductions to be proportional to actual damage/breach, documented with evidence."
      },
      {
        id: "vague_repair_language",
        category: "maintenance",
        description: "Repair/maintenance responsibility uses vague terms like 'reasonable repairs' or 'minor damage' without specifics",
        severity: "medium",
        whatToNegotiate: "Ask for specific thresholds (e.g., 'repairs costing less than ₹2,000 are tenant's responsibility')."
      },
      {
        id: "waiver_of_legal_recourse",
        category: "liability",
        description: "Tenant waives right to approach courts or consumer forums for dispute resolution",
        severity: "high",
        whatToNegotiate: "This type of waiver is generally not enforceable — flag it and seek its removal."
      },
      {
        id: "excessive_late_fee",
        category: "fees",
        description: "Late payment penalty is disproportionately high (e.g., 50%+ of monthly rent) or vaguely defined",
        severity: "medium",
        whatToNegotiate: "Negotiate a fixed, reasonable late fee (e.g., ₹50-100/day) rather than a percentage-based penalty."
      },
      {
        id: "unfair_essential_services_clause",
        category: "maintenance",
        description: "Clause allows landlord to cut off water, electricity, or other essential services under any circumstances",
        severity: "high",
        whatToNegotiate: "This is generally illegal — essential services cannot be denied even in a payment dispute."
      },
      {
        id: "no_written_notice_period",
        category: "termination",
        description: "No clear notice period defined for either party to terminate the tenancy",
        severity: "medium",
        whatToNegotiate: "Request a defined mutual notice period (typically 30-90 days) be added explicitly."
      }
    ]
  },

  job_offer: {
    documentType: "job_offer",
    redFlagRules: [
      {
        id: "broad_noncompete_post_employment",
        category: "non-compete",
        description: "Non-compete clause restricts employee from working in the field/industry after employment ends (largely unenforceable in India under Section 27 of the Indian Contract Act, 1872)",
        severity: "high",
        whatToNegotiate: "Post-employment non-competes are generally void in India — flag this and note it may not hold up legally."
      },
      {
        id: "asymmetric_notice_period",
        category: "termination",
        description: "Employer can terminate with shorter notice than what's required from the employee (e.g., employer gives 1 month, employee must serve 3)",
        severity: "medium",
        whatToNegotiate: "Ask for equal notice periods for both parties, or a buyout option for notice period."
      },
      {
        id: "vague_job_description",
        category: "role scope",
        description: "Job role/responsibilities described vaguely (e.g., 'other duties as assigned') without clear scope",
        severity: "low",
        whatToNegotiate: "Request specific role scope and responsibilities be clarified in writing."
      },
      {
        id: "overbroad_confidentiality",
        category: "confidentiality",
        description: "Confidentiality clause is so broad it could restrict ability to work in the same field elsewhere, not just protect genuine trade secrets",
        severity: "medium",
        whatToNegotiate: "Ask for the definition of 'confidential information' to be narrowed to genuine trade secrets."
      },
      {
        id: "arbitration_waiver",
        category: "liability",
        description: "Clause waives right to trial/legal action, forcing arbitration only for any workplace dispute",
        severity: "high",
        whatToNegotiate: "Understand this limits your legal options for issues like discrimination — clarify scope before signing."
      },
      {
        id: "unclear_variable_pay",
        category: "compensation",
        description: "Bonus/variable pay conditions are not clearly defined (unclear targets, unclear payout timing/criteria)",
        severity: "medium",
        whatToNegotiate: "Request specific, measurable criteria and payout timelines for any variable compensation."
      },
      {
        id: "ip_overreach",
        category: "intellectual property",
        description: "IP assignment clause claims ownership over work created outside work hours/unrelated to the job (e.g., personal projects)",
        severity: "medium",
        whatToNegotiate: "Ask for personal/unrelated work to be explicitly excluded from IP assignment."
      },
      {
        id: "unilateral_relocation_clause",
        category: "role scope",
        description: "Employer can relocate employee to any location without consent or reasonable notice",
        severity: "medium",
        whatToNegotiate: "Request defined relocation terms including notice period and reasonable geographic limits."
      }
    ]
  },

  loan: {
    documentType: "loan",
    redFlagRules: [
      {
        id: "excessive_penalty_interest",
        category: "penalties",
        description: "Late fee or penal interest is disproportionately high (e.g., beyond 2-4% monthly on overdue amount) compared to standard market rates",
        severity: "high",
        whatToNegotiate: "Compare against RBI-registered lender rates; this may indicate a predatory or unregistered lender."
      },
      {
        id: "forced_insurance",
        category: "fees",
        description: "Loan protection insurance is mandatory rather than optional, tied to loan approval",
        severity: "high",
        whatToNegotiate: "RBI does not permit forced insurance bundling — this should be optional. Flag and question it."
      },
      {
        id: "unclear_interest_calculation",
        category: "interest",
        description: "Interest calculation method (flat rate vs APR, compounding frequency) is not clearly explained or example-illustrated",
        severity: "medium",
        whatToNegotiate: "Request the lender provide the RBI-mandated Key Fact Statement with a clear worked example."
      },
      {
        id: "unilateral_term_change",
        category: "liability",
        description: "Lender reserves right to change interest rate, fees, or major terms during the loan tenure without borrower consent",
        severity: "high",
        whatToNegotiate: "Any modification should require mutual consent and documented agreement — flag unilateral change clauses."
      },
      {
        id: "hidden_prepayment_penalty",
        category: "penalties",
        description: "Prepayment/foreclosure charges are present or unclear, especially on floating-rate loans (where RBI prohibits such charges)",
        severity: "medium",
        whatToNegotiate: "Check if this is a floating-rate loan — RBI regulations may make this charge non-compliant."
      },
      {
        id: "undisclosed_processing_fees",
        category: "fees",
        description: "Processing fee, documentation fee, or other charges are not clearly itemized upfront",
        severity: "medium",
        whatToNegotiate: "Request full itemized fee breakdown before signing — compare against the disbursed vs sanctioned amount."
      },
      {
        id: "excessive_postdated_cheques",
        category: "fees",
        description: "Lender requires an unusually high number of post-dated cheques (e.g., 36+ for a short-tenure loan), an outdated and often less-reputable practice",
        severity: "low",
        whatToNegotiate: "Ask about digital mandate/auto-debit alternatives, which are now standard practice."
      },
      {
        id: "vague_default_trigger",
        category: "penalties",
        description: "Conditions that trigger 'default' status are not clearly defined (grace period, exact missed-payment threshold)",
        severity: "medium",
        whatToNegotiate: "Request explicit grace period terms (typically 3-7 days) and clear default definition in writing."
      }
    ]
  }
};

export default rulesConfig;
