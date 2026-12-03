# NEXTWARD final submission quality report

Local verification ran on 3–4 December 2026 IST with Node.js 24.21.0, npm 11.19.0, Vite 7.3.8 and Playwright using Microsoft Edge. The comparison starts from the animated violet landing page and its existing connected workspace.

## Before and after

| Metric                                      | Baseline |  Final | Enforced final minimum |
| ------------------------------------------- | -------: | -----: | ---------------------: |
| Statements                                  |   58.35% | 76.02% |                    74% |
| Branches                                    |   56.39% | 70.57% |                    69% |
| Functions                                   |   47.48% | 68.70% |                    67% |
| Lines                                       |   59.68% | 77.95% |                    76% |
| Domain lines                                |   97.13% | 96.88% |                    94% |
| Student store lines                         |   89.65% | 89.65% |                    88% |
| Unit and domain tests                       |       32 |     33 |                        |
| Service, worker and store integration tests |       15 |     30 |                        |
| Component tests                             |       10 |     25 |                        |
| Desktop and mobile browser scenarios        |        7 |      8 |                        |
| Automated accessibility tests               |       18 |     33 |                        |
| Live provider checks                        |        5 |      5 |                        |

The final Vitest run passed **88 tests across eight files**. The production Playwright run passed **46 tests across desktop, mobile, accessibility and live projects**. All configured application, domain and store coverage gates passed, and the existing domain and store gates were retained. The 90–95% application coverage targets remain open. Browser scenarios exercise the app entry, shell and palette separately from Vitest. Vitest includes those source files in the overall denominator. The HTML, LCOV and JSON reports contain every covered source file. The largest remaining gaps include branch paths in the shell, Project Studio, settings and live provider failure states.

## What changed

- Evidence URLs use a canonical HTTPS representation before persistence and comparison. Equivalent URLs now resolve to one project evidence link. The progress reconciliation used by assessment undo and evidence removal now uses the same dependency traversal.
- Public lookups handle invalid lookup addresses and both numeric and date-based rate-limit retry headers. Regression tests cover streamed response limits, expiry, transient failures and retry recovery.
- A canceled AI request can no longer apply a result that arrived before cancellation was processed. Worker tests cover invalid messages, timeouts, cancellation, retry and embedding-cache reuse. Mocked worker tests exercise the interface and recovery flows. The independent live test loaded and ran quantized MiniLM in the real browser.
- Component coverage now exercises selection, milestones, evidence, onboarding, saved opportunities, interview preparation, activity, graph inspection and integration panels against observable behavior. The connected browser journey verifies a skill unlock, the Digital Twin, project evidence, an opportunity plan with duplicate protection, a profile update, confirmed NEXT action and persistence after reload.
- Lesson code examples now have a named, keyboard-focusable region. Axe passed 17 light-theme routes, 15 dark workspace routes on mobile and a test covering mobile navigation and both dialogs. Rendered pages were checked at 1920, 1440, 1280, 1024, 768, 390 and 360 px. Automated checks are narrower than a manual WCAG audit.

All eight modules, evidence locations and limitations are in the [requirements traceability matrix](REQUIREMENTS_TRACEABILITY.md).

## Build, security and performance

- Clean `npm ci` completed from the committed lockfile. TypeScript, ESLint, Prettier, coverage gates, the 34-file authored gradient scan and the Vite production build passed. The browser layout check also scanned rendered backgrounds and pseudo-elements for gradients. Rollup reported third-party Zod annotation warnings. npm also reported the installed ESLint line’s deprecation and listed existing dependency install scripts for review.
- `npm audit --json` reported zero known advisories at baseline and final validation. The source scan found only the documented placeholder environment file and no private-key or common credential patterns. The demo and optional integrations use public endpoints or local inference. Important agent actions still require confirmation and validated payloads.
- Vite measured the entry at **96.17 kB gzip** before and after. Entry CSS remained **5.46 kB gzip**. The public integration chunk grew from 3.65 to 3.71 kB gzip and the semantic transport grew from 1.25 to 1.26 kB gzip. No new dependency was added. The optional ONNX runtime remains about 6.69 MB gzip and stays deferred. The production startup test recorded zero worker, model or third-party requests during startup and direct-route navigation.
- GitHub metadata, ESCO, Codeforces, Jobicy and real MiniLM inference all passed the live browser smoke tests. These services can still have outages or rate limits. The browser fallback test blocks the model host and verifies rule-based guidance.
- Vercel explicitly uses `npm ci`, `npm run build` and `dist`. Production-preview tests returned HTTP 200 for a direct workspace link, verified the expected CSP and exercised asset loading and refresh. The deployment was authorized after local readiness. The release response records the hosted URL and remote verification.

The remaining quality limitations include unmeasured field performance, browser coverage reported separately from Vitest, optional providers’ availability, and the scope of automated accessibility checks. The external evaluator’s result is unknown.

## Reproduce

```powershell
npm ci
npm run validate
npm test
npm run test:coverage
$env:NEXTWARD_EDGE = '1'
npm run test:e2e -- --workers 1 --timeout 120000
npm run test:a11y -- --workers 1 --timeout 120000
npm run test:live -- --workers 1
npm audit
```

The combined browser command used during validation was `npm exec -- playwright test --workers 2 --timeout 120000 --output test-results/submission-validation --reporter list`. Use Playwright Chromium or an installed Edge browser. Coverage is under `coverage/` and production browser captures are under `test-results/submission-validation/`. CI installs locked dependencies, runs the deterministic checks and uploads coverage and browser artifacts. The network-dependent smoke tests run separately.
