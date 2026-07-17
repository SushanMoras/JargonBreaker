const PORT = 5001;
const BASE_URL = `http://localhost:${PORT}`;

const samples = [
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

async function runTest() {
  console.log("🚦 Launching Backend E2E Claude API Pipeline Integration Test...\n");

  for (const sample of samples) {
    console.log(`======================================================================`);
    console.log(`📄 TESTING: ${sample.name}`);
    console.log(`======================================================================`);

    try {
      console.log("📡 POSTing to /api/detect-type...");
      const detectResponse = await fetch(`${BASE_URL}/api/detect-type`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sample.text })
      });

      if (!detectResponse.ok) {
        throw new Error(`Type detection route broken. Server status: ${detectResponse.status}`);
      }

      const detectData = await detectResponse.json();
      console.log("✨ Claude Classification Data Received:", JSON.stringify(detectData, null, 2));

      const typeFound = detectData.documentType;

      console.log(`📡 POSTing to /api/extract-clauses with target classification: "${typeFound}"...`);
      const extractResponse = await fetch(`${BASE_URL}/api/extract-clauses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sample.text, documentType: typeFound })
      });

      if (!extractResponse.ok) {
        throw new Error(`Clause extraction route broken. Server status: ${extractResponse.status}`);
      }

      const extractData = await extractResponse.json();
      console.log("🚩 Claude Red-Flag Rules Extracted:");
      console.log(JSON.stringify(extractData, null, 2));

    } catch (err) {
      console.error(`❌ Test pipeline error encountered on target:`, err.message);
    }
    console.log("\n");
  }

  console.log("🏁 All integration pipeline validations completed!");
}

runTest();