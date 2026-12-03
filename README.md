# NEXTWARD

**Meet your future. Then build it.**

NEXTWARD is a Career Operating System prototype for students. It takes the original challenge, moving from career confusion to career clarity, and turns it into a connected workflow. A student can explore a direction, learn and assess a skill, build evidence, and prepare for an opportunity using the same workspace.

## Run locally

Use Node.js 24, which is the version used for development and CI.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **Explore interactive demo** for an immediate workspace with a fictional first-year computer science student. **Find my next step** starts optional Career DNA onboarding. Both paths work without credentials. Settings can reset the fictional demo or clear local student information.

## Follow the demo

1. Compare a second career in Discover, then change the weekly study hours in Future Lab and adopt AI Engineering.
2. Open the SQL fundamentals lesson. Pass the quiz and check that Machine Learning becomes available on the roadmap.
3. Create a project, complete its milestones, and attach an artifact you have permission to share. Inspect the updated Career Digital Twin and Proof of Work.
4. Analyze the sample internship description and add a checklist to the roadmap. The résumé and portfolio previews draw from the same evidence.
5. Ask NEXT to change your weekly study hours, then confirm. Career Replay records the change and the workspace survives a refresh.

## Requirement traceability

See the [implementation and test traceability matrix](REQUIREMENTS_TRACEABILITY.md) for source files, state transitions, AI behavior and known limits.

| Challenge module      | Where to use it                                                                       | Verification                                                        |
| --------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Discover              | `/workspace/discover` · seven curated careers, comparison, interest matching and ESCO | Engine ranking, career selection and browser journey                |
| Roadmap               | `/workspace/roadmap` · prerequisites, weekly schedule and targeted milestones         | Engine, store and browser journey                                   |
| Learn & Upskill       | `/workspace/learn` · six lessons, flashcards, practice and quizzes                    | Store, component assessment and browser journey                     |
| Build & Showcase      | `/workspace/build` · projects, steps and artifact links                               | Store, GitHub service and browser journey                           |
| Opportunities         | `/workspace/opportunities` · demo radar, live contests and preparation                | Service tests and route scans                                       |
| Professional Identity | `/workspace/identity` · bio, résumé, portfolio and print/PDF                          | Browser journey and accessibility scan                              |
| Internships & Jobs    | `/workspace/jobs` · Jobicy feed, fictional application tracker and interview prep     | Service and persistence tests, browser tracker                      |
| AI Career Agent       | `/workspace/agent` · contextual guidance, local retrieval and confirmed actions       | Intent and vector tests, component confirmation and browser journey |

## Architecture and privacy

React and React Router render the Vite application. The landing page loads separately from the workspace, and the workspace routes load on demand. The typed catalog, pure domain functions and validated state transitions live in `src/domain`. The central store in `src/app/store.tsx` synchronizes the modules and saves the versioned record to browser storage. Its validation recovers the demo if a saved payload is malformed. Data stays in the browser and is scoped to the current origin. Clearing the workspace removes its saved student data, while optional model files can remain in the browser cache.

Career fit, dependency calculations, evidence classification and confirmed actions use explicit rules. When a student requests semantic matching, Transformers.js runs a quantized MiniLM sentence embedding model in a Web Worker. It ranks career directions and guidance topics and suggests related skills for review. Assistant responses use retrieved topics and the student record. Rule-based guidance remains available if the model cannot load. Provider requests fetch public data or model assets on demand. See [integration details](API_INTEGRATIONS.md).

Project artifacts are student-provided evidence. NEXTWARD does not independently verify authorship or mastery. Role updates do not submit an external application. Future Lab estimates learning effort only. The prototype stores an activity log rather than versioned progress snapshots. The application tracker uses fictional roles. Live roles can prefill local preparation and open the original provider listing.

## Verification

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:coverage
npm run test:design
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:a11y
npm run test:live
npm audit
```

Browser checks use the production output. Playwright can also use an installed Edge browser by setting `NEXTWARD_EDGE=1` for the command. Live tests require network access and run separately from CI's deterministic checks. Coverage produces a terminal summary plus HTML, LCOV, and JSON reports in `coverage/`. Playwright captures traces for failures and screenshots during layout checks. See the [quality report](QUALITY_REPORT.md) for measured results.

## Deploy to Vercel

Choose the Vite preset, Node.js 24, `npm ci` for installation and `npm run build` for the build. The output directory is `dist`. The repository contains SPA rewrites for onboarding and workspace routes and security headers shared with the local production preview. There are no required environment variables. Credentials are absent from the frontend and there is no backend to provision. [Vercel's Vite deployment documentation](https://vercel.com/docs/frameworks/frontend/vite)
