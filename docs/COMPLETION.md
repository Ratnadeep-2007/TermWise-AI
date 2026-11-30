# TermWise AI: local MVP handoff

Verified October 23, 2026. The agreed local application workflow is implemented and tested. This does not claim production readiness, live-model accuracy, or hackathon submission completion.

## Verified scope

| Area | Implemented and exercised |
| --- | --- |
| Intake | Pasted text, manual input, PDF, DOCX, TXT/Markdown parsing, source excerpts, real parser fixtures, browser PDF upload |
| Confirmation | Editable suggestions; required fields, amounts and dates checked before requests; invalid field focused; independent backend validation |
| Overview | Start screen before calculation; current minimum, reserve gap/status, explanation and next actions afterward |
| Timeline | Decimal ledger, opening balance included, same-date costs before receipts, reserve/zero-cash gaps, exact table and chart |
| Stress | Three defaults and five custom controls; disclosed assumptions; successful new analysis clears old report/draft |
| Counteroffer | Bounded advance search, optional milestone and dates, preserved milestones/retention, stress protection, verified candidates and explicit opening-reserve no-match diagnosis |
| Report | Fresh calculations, evidence, ledger, assumptions, protection settings even on no-match, editable draft, copy, literal edited-draft Markdown download |
| Healthy deals | Draft confirms the current schedule instead of requesting unnecessary funding |
| Usability | Concise copy, fictional example labels, expandable details, six visible mobile navigation choices, keyboard support and stale-result invalidation |
| Startup | Windows launcher rebuilds current source, supports Python/port overrides, and can skip browser launch |

## Final checks

- **64 backend tests passed**, including all 15 fixed evaluation cases, the original INR 300,000 brief example, independent solver arithmetic, PDF/DOCX/text parsing, provider mocks and report consistency.
- **10 Playwright tests passed**, across desktop and mobile. Coverage includes missing inputs/date checks before requests, genuine zero opening cash, Overview results, invalid totals, extraction, no-match bounds, 67% stress protection, edited downloads and stale-report clearing.
- TypeScript/Vite production build, Ruff lint/format checks, and Git whitespace checks passed.
- Selected-view axe-core WCAG 2 A/AA and 2.1 AA checks passed. This is not full accessibility certification.
- Fourteen screenshots were regenerated. Capture checks found no page errors or horizontal page overflow on either viewport; selected desktop/mobile screens were visually inspected.
- The Windows launcher was executed with a working Python override and custom port. Frontend, JavaScript asset and health requests returned HTTP 200.
- One non-failing Starlette HTTPX test-client deprecation warning remains.

## Current local instance

Use **http://127.0.0.1:8010** for the handoff instance. The default launcher port is still 8000. Another process on 8000 may contain older code.

Repository: `E:\webstack\hackathons\Build_with_ai\termwise`.

The isolated verification environment is `E:\webstack\hackathons\Build_with_ai\.venv-termwise` (Python 3.11). Pinned backend/dev dependencies were installed there, resolving the earlier missing `pdfplumber` test failure without modifying shared Python packages. On another machine, create your own `.venv` using README setup.

For the existing verification environment, from repository root in PowerShell:

```powershell
$env:TERMWISE_PYTHON='E:/webstack/hackathons/Build_with_ai/.venv-termwise/Scripts/python.exe'
$env:TERMWISE_PORT='8010'
cmd /c start.bat --no-browser
```

Playwright owns a fresh server on 8011, separate from your app. Set `TERMWISE_TEST_PYTHON` to an absolute executable or `TERMWISE_TEST_PORT` when needed. The restricted Windows sandbox needed elevated process permissions to clean up the test API child; final runs exited normally with those permissions.

## Supporting material

- `TESTING-WALKTHROUGH.md`: every field, expected output and manual failure checks.
- `DEMO-SCRIPT.md`: roughly two-minute demo narration.
- `../sample_data/testing-walkthrough.txt`: uploadable fictional cash/payment/cost inputs.
- `../evaluation/results.md`: observed checks and limits.
- `screenshots/`: current desktop/mobile screens.
- `../frontend/scripts/capture-screenshots.mjs`: repeatable capture against a running instance.

## External and intentionally deferred work

- **Live AI:** no provider is configured in the verified instance. The semantic extraction adapter has mocked success/failure tests; live operation and real-contract accuracy are unverified. Configure credentials only server-side.
- **Hosting:** Docker packaging exists, but the local Docker daemon was unavailable. Container execution, public hosting and remote CI completion are not claimed.
- **Submission:** final user review, actual demo recording/publication, personal learning responses and Devpost submission remain external activities. A script is not a recorded video.
- **Product boundary:** OCR, accounts, persistent case storage, bank connections, lending, credit prediction, automatic messaging and production multi-user security are outside this MVP.

Passing these checks establishes the tested local behavior, not correctness for every contract or financial decision.
