# JargonBreaker — Problem Statement

**Theme:** Sustainability & Social Impact — Education & Financial Inclusion / Consumer Protection

## The Problem

Every year, millions of first-time renters, job seekers, and loan applicants in India sign
legally binding agreements they don't fully understand. Rental agreements bury unfair
security deposit terms and vague eviction clauses in dense legal language. Job offer
letters hide restrictive non-compete clauses or unclear bonus conditions. Loan agreements
obscure compounding interest, hidden processing fees, and prepayment penalties. Most
people either sign blindly or, at best, skim for a "gist" — they don't have the legal
literacy or the money for a lawyer to catch what's actually risky.

## Who It Affects

Students entering their first rental lease, first-time job seekers negotiating an offer,
and first-time borrowers — essentially anyone signing a major life document without prior
experience or legal support. This is a near-universal problem, not a niche one, and it
disproportionately affects young people and those without access to legal counsel.

## Why Existing Solutions Fail

Generic AI chatbots can "summarize" a document, but summarization isn't the same as risk
detection — a summary tells you what a clause says, not whether it's unfair compared to
standard, reasonable terms. Legal consultation is accurate but slow, expensive, and
inaccessible to most. There's no fast, free, structured tool that tells someone: "this
specific clause is a red flag, here's why, and here's what to negotiate."

## Our Approach

JargonBreaker analyzes rental agreements, job offers, and loan agreements against a
structured set of real, researched red-flag patterns for each document type — not
generic AI judgment. It:

1. Detects the document type (rental / job offer / loan)
2. Extracts individual clauses and categorizes them
3. Checks each clause against a hardcoded rule set of real red-flag patterns
   (researched from Indian tenant rights guides, the Indian Contract Act Section 27
   on non-compete enforceability, and RBI lending guidelines)
4. Returns a clear, color-coded risk breakdown with plain-language explanations and
   negotiation suggestions

This turns a legal document into an actionable checklist in under a minute — and because
the AI reasons over real, inspectable rules rather than an open-ended prompt, the risk
assessment is consistent, explainable, and defensible.

## AI Methods Used and Why

- **Structured extraction pipeline** (Claude API): breaks documents into individual
  clauses with categories, rather than treating the document as one undifferentiated block
- **Rule-based reference matching**: each extracted clause is checked against a
  hardcoded `rulesConfig.js` of real red-flag patterns per document type — this is the
  functional AI core, not a decorative wrapper
- **Plain-language generation**: once a clause is flagged, AI generates an accessible
  explanation and negotiation suggestion, grounded in the matched rule rather than
  free-form guessing
