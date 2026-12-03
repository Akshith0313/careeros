# NEXTWARD quality report

Verified locally on 3 December 2026 using Node.js 24.21.0, npm 11.19.0, and Playwright with Microsoft Edge on Windows.

## Product delivered

The React and TypeScript application includes an account-free demo, optional Career DNA onboarding, all eight connected career modules, Future Lab, Career Digital Twin, Proof of Work, targeted opportunity preparation and Career Replay. The production browser test follows the student journey from career selection through an assessment, prerequisite unlocking, project evidence, opportunity preparation, profile editing and confirmed NEXT action. The refreshed workspace retains progress.

The visual system uses warm ivory, cobalt, tangerine and a custom directional mark. The landing Journey Map exposes real career choices. Browser review led to a cleaner desktop header, more legible mobile map labels, a fitted Digital Twin graph and stable focus after navigation. The quiz now keeps the student on their current lesson so they can read assessment feedback.

## Verification results

| Check                                        | Observed outcome                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Clean dependency install                     | `npm ci --no-fund --no-audit` succeeded from the lockfile                                                                |
| Vitest unit, integration and component tests | 47 passed, 0 failed. 21 engine and validation, 8 domain regression, 7 service, 8 store integration and 3 component tests |
| TypeScript, ESLint and Prettier              | Passed in `npm run validate`                                                                                             |
| Design scan                                  | 30 authored source and asset files checked with zero gradient declarations                                               |
| Production build                             | Passed with Vite 7.3.8. Rollup reported third-party Zod comment-annotation warnings                                      |
| Playwright end to end                        | 5 passed, 0 failed, including the complete demo journey and model fallback                                               |
| Automated accessibility                      | 15 routes passed, 0 axe violations in the configured WCAG rule sets                                                      |
| Public API and AI smoke tests                | 5 passed, 0 failed. GitHub, ESCO, Codeforces, Jobicy and real MiniLM inference                                           |
| Dependency security                          | `npm audit` reported 0 known vulnerabilities                                                                             |

Rendered screens were reviewed at desktop and mobile sizes. The automated layout checks use 1920, 1440, 1280, 1024, 768, 390 and 360 px viewport widths. The browser tests cover keyboard navigation, search, mobile menus, refresh, direct routes, demo reset, theme switching and the no-network model fallback. Axe scans cover the main light-theme pages. A full manual WCAG audit is outside the verified evidence.

## Coverage

| Scope                   | Statements | Branches | Functions |  Lines |
| ----------------------- | ---------: | -------: | --------: | -----: |
| Full application source |     46.48% |   44.71% |    33.68% | 46.94% |
| Domain logic            |     96.69% |   89.67% |    99.15% | 96.39% |
| Student store           |     88.23% |   83.33% |    90.90% | 89.65% |

Coverage includes application code outside the Vitest suites. Browser runs are reported separately. The domain branches and the store lines are slightly below the 90% target. Enforced thresholds for application, domain and store coverage passed. Generated reports are available in `coverage/`.

## Performance and security

The first production build measured 128.25 kB gzip for its entry JavaScript. Moving the store and validation into a lazy workspace chunk reduced the release entry to 90.56 kB gzip. The release entry CSS is 4.39 kB gzip. The optional worker and its WASM runtime load only during semantic matching. Vite measured the WASM file at 26.86 MB before compression and 6.69 MB gzip. These are built asset sizes. A Lighthouse score was not measured.

The first audit found ten advisories in the initial dependency tree. Targeted upgrades to the AI runtime and test tooling cleared the audit. The app also validates persisted records and inputs, restricts evidence URLs to HTTPS, caps and validates external responses, respects rate limits, and requires confirmation for state-changing NEXT actions. Production and local preview use the same security headers, and the ONNX runtime is served from the application origin.

## AI and deployment

The optional MiniLM model performs real browser inference. It ranks career and guidance text and suggests relevant skills. A separate browser test blocked the model host and verified that NEXT still provided usable rule-based guidance. See [API integrations](API_INTEGRATIONS.md) for sources, usage limits and fallbacks.

`dist/` is the Vite build output. `vercel.json` configures SPA deep links and security headers. Browser checks exercised direct links against the local production preview. A hosted Vercel deployment remains unverified.

The application tracker uses fictional roles. Live Jobicy listings link to their provider and can prefill role preparation. Learning estimates, student-provided evidence and the local replay log are scoped to the prototype.

## Reproduce

```powershell
npm ci --no-fund --no-audit
npm test
npm run validate
$env:NEXTWARD_EDGE = '1'
npm run test:e2e -- --output test-results/release-e2e --workers 1 --timeout 120000
npm run test:a11y -- --output test-results/accessibility-final --reporter list --workers 1
npm run test:live -- --output test-results/live-release --reporter list --workers 1
npm audit
```

With Playwright Chromium installed, run the same browser commands without the Edge environment variable. The GitHub Actions workflow runs the deterministic checks and uploads reports.
