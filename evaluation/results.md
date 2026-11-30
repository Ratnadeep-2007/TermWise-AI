# Observed verification results

Latest run: **October 23, 2026**. Fictional data and local runtime checks. No live-model benchmark or hosted deployment is claimed.

| Check | Observed result |
| --- | --- |
| Fresh isolated Python environment; pinned backend/dev requirements | Installed successfully with Python 3.11 |
| `python -m pytest -q -p no:cacheprovider` | **64 passed**; one Starlette HTTPX test-client deprecation warning |
| Fixed evaluation manifest `evaluation/cases.json` | All **15 cases passed** as part of pytest |
| `python -m ruff check backend scripts` | Passed |
| `python -m ruff format --check backend scripts` | 12 files already formatted |
| `npm run build` | TypeScript and Vite production build passed |
| `npm run test:e2e` | **10 passed**, desktop/mobile, installed Chromium and a fresh API/static server on 8011 |
| axe-core in full workflow tests | No selected-view violations under WCAG 2 A/AA and 2.1 AA tags |
| `node scripts/capture-screenshots.mjs http://127.0.0.1:8010` from frontend | Seven screens per viewport; no page errors or horizontal page overflow |
| Windows launcher with explicit Python, custom port and no browser | Rebuilt current source, started API; page, JavaScript asset and health returned HTTP 200 |
| `git diff --check` | Passed |
| Docker runtime | Daemon unavailable; container execution unverified |

The verification environment is `../.venv-termwise` relative to the repository root. The earlier shared Python environment lacked `pdfplumber`; installing the declared dependencies into the isolated environment resolved the real PDF test failure. The repository moved into `termwise/` during the session; working paths and launcher verification were updated.

The final browser runs set `TERMWISE_TEST_PYTHON` to `E:/webstack/hackathons/Build_with_ai/.venv-termwise/Scripts/python.exe` and ran `npm.cmd run test:e2e`. An initial sandboxed run could not terminate its API child normally. That owned test server was stopped; final runs used approved process permissions and exited normally. No user application process was stopped. Tests now own a fresh server instead of reusing an unknown process on 8000.

## Financial results verified

- Supplier ledger: 80,000 -> 10,000 -> -40,000 -> 160,000 -> 110,000.
- Baseline minimum: -40,000 on November 20, 2026. Reserve gap: 60,000; cash shortfall below zero: 40,000.
- Reserve breach: November 5, 2026 through January 15, 2027; cash below zero from November 20 until payment.
- First baseline advance: 30% / 60,000 before expenses; minimum balance 20,000.
- Late payment minimum: -90,000; 20% higher project costs: -64,000; combined: -114,000.
- Combined protection requires 67% / 134,000 in this fixture/search model.
- Maximum advance 29% returns no candidate within the tested bounds.
- Opening cash below reserve cannot be rescued under the opening-first rule; the no-match message now explains why.
- Original INR 300,000 school-order brief: opening 120,000; costs 90,000 + 60,000 + 30,000; minimum -60,000 on November 25; reserve gap 80,000; first tested feasible integer advance 27%.
- Candidates reconcile to contract value and are checked against an independently written integer oracle across multiple opening balances.
- Healthy baseline reports avoid unnecessary advance requests. Protection settings appear in both matched and unmatched search reports.

## Repairs and browser coverage

- Removed amount-shaped placeholders. Empty required amounts are caught before calculation and the invalid field receives focus.
- Added native event-date minimums and checks for scenario/solver controls; backend validation remains independent.
- Preserved genuine zero cash without substituting example values.
- Overview now shows results, the lowest-balance event and next actions.
- Financial edits clear confirmation/results. A successful custom stress run clears the old report/draft; search-setting edits clear old solver/report output.
- Opening-reserve failures have an explicit diagnosis.
- Edited draft characters are preserved literally in downloaded reports.
- The custom form is labeled Test a scenario to distinguish it from the resulting Custom scenario card.
- Mobile navigation exposes all six views; optional settings and report previews use native disclosure controls.
- Updated launcher behavior, isolated browser-test server, screenshots, testing notes and demo script.

## Limits

Provider tests use explicit HTTP mocks. Citation existence is checked, but interpretation still requires user review and live-model evaluation. Local extraction recognizes labeled patterns and explicit dates; OCR is absent.

These checks do not establish commercial demand, real-contract extraction accuracy, global solver optimality, full accessibility conformance or production security. Accounts, persistent case storage, public hosting, Docker execution and remote CI completion are not established by local verification. Final user review, actual video publication, personal submission responses and submission remain pending.

The October 22 historical build had 56 backend and four browser tests; the current results above supersede those counts. Earlier dependency-audit and secret-scan observations were not repeated in this pass and are not presented as current verification.
