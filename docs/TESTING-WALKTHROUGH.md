# TermWise AI: explanation and hands-on testing notes

All businesses, amounts, and dates below are fictional test data. Expected financial results were checked against the current Python calculation engine.

## What the app does

TermWise checks whether the cash you have, plus money arriving, can cover costs on their due dates while keeping your chosen cash reserve.

A positive ending balance can hide a shortage earlier in the contract. A negative projection means a funding shortfall under your inputs; the app does not arrange an overdraft or funding.

AI, when configured, helps extract contract terms. The calculation engine handles the numbers. Local extraction is rule-based when no provider is configured. Review every extracted value.

```text
Overview       Start a deal or load the fictional example
    |
Deal & inputs  Enter/review payments, cash, costs, and assumptions
    |          Confirm the inputs, then calculate
Cash timeline  See when cash falls below zero or your reserve
    |
Stress tests   Try delayed payment and higher costs
    |
Counteroffer   Search for an advance/milestone schedule within your limits
    |
Report         Review/edit a draft and download the analysis
```

Overview starts a deal before calculation. After calculation it also shows the numerical summary and explains the lowest balance; Cash timeline contains the full ledger and chart.

## One deal to use throughout

Northline will pay INR 200,000 on January 15, 2027. You start November with INR 80,000. Materials cost INR 70,000, production costs INR 50,000, and a separate operating bill of INR 50,000 is due January 20. You want INR 20,000 available throughout.

Use amounts without commas or currency symbols in numeric input fields. Dates below use YYYY-MM-DD; your browser may display DD-MM-YYYY.

## 1. Overview

Click **Try the supplier example** to prefill this deal, or **Analyze a new deal** to enter it yourself.

## 2. Deal & inputs

### Contract

For an extraction test, paste the following into **Payment clauses**, then click **Extract & review terms**. Alternatively upload `sample_data/testing-walkthrough.txt`. These are alternative input methods; a file is not required for pasted or manual entry.

```text
Contract value: INR 200000
Opening cash: INR 80000 on 2026-11-01
Minimum reserve: INR 20000
Final: INR 200000 on 2027-01-15
Expense: Materials purchase INR 70000 on 2026-11-05
Expense: Production and delivery INR 50000 on 2026-11-20
Other outflow: Operating commitment INR 50000 on 2027-01-20
```

Review the source excerpts and extracted values. Extraction labels may differ from manually typed descriptions; the amounts, dates, and event types below must match. Set the deal name manually.

### Cash available

| Field | Input |
| --- | --- |
| Deal name | Northline retail order |
| Currency | INR |
| Contract value (INR) | 200000 |
| Opening cash available on | 2026-11-01 |
| Opening cash (INR) | 80000 |
| Minimum cash reserve (INR) | 20000 |

### Customer payments

One row only. If you extracted or loaded the example, edit the existing row rather than adding a duplicate.

| Description | Type | Amount (INR) | Calendar date |
| --- | --- | ---: | --- |
| Customer final payment | final | 200000 | 2027-01-15 |

There is no advance, milestone, or retention in the original deal. Contract payments must add up to 200000; costs are separate.

### Costs & other cash

| Description | Type | Amount (INR) | Calendar date |
| --- | --- | ---: | --- |
| Materials purchase | expense | 70000 | 2026-11-05 |
| Production and delivery | expense | 50000 | 2026-11-20 |
| Operating commitment | other_outflow | 50000 | 2027-01-20 |

Use `other_outflow` for the operating commitment: the project-expense stress increases `expense` rows, not this separate operating bill.

**Notes & assumptions:** `Fictional test. Customer pays on the stated date. Materials and production are paid upfront. The operating bill is separate from project costs.`

Check **I reviewed the source and confirm the amounts, dates, and assumptions.** Then click **Calculate cash flow**.

## 3. Cash timeline

No new inputs are needed. Inspect the chart and Payments & costs table.

| Date | Event | Movement | Balance |
| --- | --- | ---: | ---: |
| 2026-11-01 | Starting cash | — | INR 80,000 |
| 2026-11-05 | Materials | -INR 70,000 | INR 10,000 |
| 2026-11-20 | Production | -INR 50,000 | -INR 40,000 |
| 2027-01-15 | Customer pays | +INR 200,000 | INR 160,000 |
| 2027-01-20 | Operating bill | -INR 50,000 | INR 110,000 |

Expected summary: **Lowest balance -INR 40,000 on November 20; reserve gap INR 60,000; cash reserve Below reserve.**

```text
INR 80,000 -> INR 10,000 -> -INR 40,000 -> INR 160,000 -> INR 110,000
               |              |
         Below reserve    Below zero
```

INR 40,000 would bring the lowest balance to zero. INR 60,000 is needed to preserve the INR 20,000 reserve. These are different thresholds.

Open **Reserve breach periods**: expect November 5, 2026 through January 15, 2027. Same-day outflows are applied before receipts.

## 4. Stress tests

The three initial cards are calculated automatically.

| Scenario | Lowest balance | Reserve gap |
| --- | ---: | ---: |
| 15-day payment delay | -INR 90,000 | INR 110,000 |
| 20% higher project costs | -INR 64,000 | INR 84,000 |
| Delay + cost overrun | -INR 114,000 | INR 134,000 |

The delay moves the final receipt from January 15 to January 30. The January 20 operating bill now falls before payment, making the shortage worse.

To reproduce the combined card, enter:

| Field | Input |
| --- | ---: |
| Final/retention payment delay (days) | 15 |
| Project expense increase (%) | 20 |
| More scenarios → Advance reduction (%) | 0 |
| More scenarios → Milestone delay (days) | 0 |
| More scenarios → Project expenses earlier (days) | 0 |

Click **Run custom stress test**. A successful new stress analysis clears any earlier report. Expect a **Custom scenario** card with minimum **-INR 114,000** and reserve gap **INR 134,000**. These are conditional scenarios, not predictions.

Advance reduction has no effect in this original deal because it has no advance; milestone delay likewise has no milestone to move. Those controls apply to deals containing those event types.

## 5. Counteroffer

| Field | Input |
| --- | --- |
| Maximum advance | 60% |
| Advance received on | 2026-11-01 |
| Final payment date (optional) | 2027-01-15 |
| Also protect against | Baseline assumptions only |
| More payment options → Search increment (%) | 1% · finer search |
| More payment options → Added milestone (%) | 0 |
| More payment options → Added milestone date | Leave blank |

Click **Find workable terms**. Expect 61 schedules tested and the first option:

- **30% advance: INR 60,000 on November 1, 2026.**
- **Remaining final payment: INR 140,000 on January 15, 2027.**
- **Lowest projected balance: INR 20,000.**
- Additional displayed options: 31% and 32% advance.

The advance is part of the original INR 200,000 total, not extra income. Open **Payment schedule** to inspect it. Searching displays alternatives; it does not automatically replace your original deal inputs.

Extra tests, changing only the listed settings:

| Settings | Expected result |
| --- | --- |
| Maximum advance 29%; baseline only | No option within these limits |
| Maximum advance 60%; protect against 15-day delay + 20% higher costs | No option within these limits |
| Maximum advance 67%; same combined protection; step 1% | 67% advance: INR 134,000; final INR 66,000; protected minimum INR 20,000 |

A no-match result applies only to the tested search limits. The custom stress card does not automatically change Counteroffer protection; choose protection explicitly.

For the report example below, restore **Maximum advance 60%** and **Baseline assumptions only**, then search again so the first option is 30%.

## 6. Report

Click **Prepare decision report**, then **Generate report**.

- The negotiation draft should propose INR 60,000 on November 1 and INR 140,000 on January 15.
- The original deal's INR 60,000 reserve gap should remain documented separately from the proposed schedule.
- Edit the draft textarea to: `Could we agree to INR 60,000 upfront on 1 November 2026 and INR 140,000 on 15 January 2027?`
- Open **Preview report** and check that the edited wording appears.
- Click **Download report**. Expect `TermWise-Decision-Report.md` containing the edited draft.
- **Copy draft** copies the wording; nothing is sent automatically.

If you generate a report without searching first, the draft discusses the funding gap rather than claiming an alternative schedule has been verified.

## Final checks

Run these after completing the main example:

1. **Confirmation required:** Uncheck confirmation. Calculate should be disabled.
2. **Stale results cleared:** Change opening cash from 80000 to 90000. Confirmation should clear, and previous analysis/counteroffer/report should be removed. Confirm and calculate: minimum -INR 30,000 and reserve gap INR 50,000. Restore 80000 and recalculate for the original example.
3. **Invalid total rejected:** Change the only customer payment to 199999 while keeping contract value 200000. Confirm and calculate: expect the error that contract payments must add up exactly. Restore 200000.
4. **Same-date ordering:** Change the customer payment date to 2026-11-20, confirm and calculate. Expect the lowest balance to remain -INR 40,000 because production is paid before that day's customer receipt. Restore 2027-01-15.
5. **Mobile and keyboard:** Navigate all tabs, expand optional settings, edit a row, and open Preview report using the keyboard. All six navigation items should be reachable on mobile.
6. **Refresh:** Only do this after saving a report. Refreshing clears the current in-tab deal.

## Known limits

This is an in-memory demo without accounts or persistent deal storage. There is no OCR, payment guarantee, funding arrangement, or automatic message sending. Current live-provider behavior is not established by mocked provider tests. PDF, DOCX, and text parsing passed in the isolated verification environment with all pinned dependencies installed. A missing parser dependency in a different environment still requires installing `backend/requirements-dev.txt` or the production requirements.
