# TermWise AI: demo script

Use fictional data only. This script targets a two-minute demonstration; the official video limit is under three minutes. It is a recording script, not a claim that a video has been recorded or submitted.

| Time | Show | Suggested narration |
| --- | --- | --- |
| 0:00–0:15 | Overview, then Try the supplier example | A profitable contract can still run a small supplier out of cash. TermWise checks whether the business can fund delivery before the customer pays. These figures are fictional. |
| 0:15–0:35 | Extract & review terms, source excerpt, cash and expenses | The document supplies the payment terms. I review the extracted values and add available cash, a reserve, and dated costs. This session uses labeled rule-based extraction; a compatible AI extraction provider is optional. |
| 0:35–0:55 | Confirm, calculate, Cash timeline | We start with 80,000 rupees and pay 120,000 before the customer pays. The lowest balance is minus 40,000. Maintaining our 20,000 reserve needs 60,000 in additional funding. |
| 0:55–1:15 | Stress tests | If payment arrives fifteen days late, a separate operating bill falls before the receipt. The minimum drops to minus 90,000. With twenty percent higher production costs as well, it falls to minus 114,000. These are scenarios, not predictions. |
| 1:15–1:40 | Counteroffer, max 60%, advance Nov 1, baseline protection | Within these limits, the smallest tested advance is thirty percent: 60,000 rupees upfront, with 140,000 paid in January. The total contract value stays the same, and the modeled reserve is maintained. |
| 1:40–1:55 | Generate report, edit draft, download | The report preserves the inputs, evidence, ledger, scenarios, and proposed schedule. I can edit the draft before using it. Nothing is sent automatically. |
| 1:55–2:10 | Edit opening cash, show cleared confirmation/results | Editing a financial input clears the confirmation and previous results. Financial arithmetic uses the calculation engine throughout. |

Before recording, build the current frontend and follow `TESTING-WALKTHROUGH.md`. Keep the example's operating bill on **2027-01-20**. Use actual entered amounts, not placeholder text.

Optional short failure demonstration: reduce the maximum advance to 29%; the search should state that no option was found within those bounds. Restore 60% before generating the report.

Avoid claims about live AI accuracy, guaranteed payment, optimality across all schedules, production multi-user readiness, or deployment verification. This demo establishes the local workflow, not those broader claims.
