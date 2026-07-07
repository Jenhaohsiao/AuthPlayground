# Development Progress

## Status Summary

Date: 2026-07-07

The project has a working MVP prototype for an interactive authentication learning app (frontend + backend run locally, all core auth scenarios implemented). The current focus is a UX redesign of the scenario detail page from an "everything shown at once" dashboard into a guided, step-by-step wizard that is friendlier to beginners.

## Latest Update — Guided Wizard UX Redesign (2026-07-07)

### Motivation
The original scenario detail page exposed all information at once (all action buttons, storage board, JWT decoder, packet animation, full timeline, and long explanatory text stacked on one page). This overwhelmed beginners and gave no clear "what do I click, and what should I look at" guidance. Following progressive / staged disclosure (wizard) principles, the detail page was reworked into a one-step-at-a-time flow.

### New experience (strict wizard)
- Top progress rail (step 1 → n → finish); upcoming steps are locked until the current step's action is completed.
- One active step card at a time: a short "what/why" sentence plus a single primary action button (account selection only appears on the login step).
- Clear visual zoning of two columns that read as different tools:
  - Left = action zone ("🎮 你的操作") with a warm teal header.
  - Right = observation zone ("🖥️ 觀察畫面") with a cool indigo header and cooler background.
- The observation column is split into two persistent parts so the learning thread is never interrupted:
  - "🗂️ 目前的儲存狀態" — persistent state (Cookie jar + backend session store) shown on every step so learners watch it evolve.
  - "📨 這一步發生的事" — the current step's request/response and a plain-language callout.
- A green success note appears after each completed action; a completion screen summarizes the scenario.
- Advanced content (full API log, backend debug JSON, reset) is collapsed into an opt-in "🔬 進階檢視" section.
- Visual refresh: larger typography, refined color zoning, rounded cards, cookie-jar visual, and pop animations.

### New frontend structure (reusable, config-driven)
- `frontend/src/lab/useAuthLab.ts` — reusable hook that encapsulates all auth API logic and state (login, /me, /admin, refresh, expire, tamper, logout, reset, server debug).
- `frontend/src/lab/panels.tsx` — spotlight panel components (Cookie jar, backend session store, mini request/response, callout).
- `frontend/src/lab/scenarios.tsx` — per-scenario step configuration (title / goal / action / completion predicate / persistent state view / per-step observe).
- `frontend/src/lab/WizardScenario.tsx` — generic wizard renderer driven by the step config.
- `frontend/src/pages/ScenarioDetailPage.tsx` — thin wrapper: routes scenarios that have a wizard config to `WizardScenario`, otherwise falls back to the retained legacy page (`LegacyScenarioDetail`).

### Status of the redesign
- Session Cookie scenario is fully converted to the new wizard and validated in-browser (login → /me → /admin → logout, with persistent state continuity).
- The other three scenarios (Bearer + localStorage, Access + Refresh, JWT in Cookie) still use the legacy detail page and are pending conversion using the same step-config pattern.
- Scenario selector page and Compare page simplification are pending.

## Earlier State

### Completed
- Initialized and verified both frontend and backend projects.
- Implemented a home page with an interactive concept map.
- Added a scenario selector page for the main learning flows.
- Built a scenario detail page with:
  - login/logout actions
  - protected API calls
  - timeline-based request/response visualization
  - storage inspection guidance
  - teaching hints and learning progress cards
- Implemented backend endpoints for:
  - session cookie flow
  - bearer token flow
  - refresh token flow
  - JWT-in-cookie flow
- Verified the frontend build successfully with `npm run build`.

### Local Run Targets
- Frontend: http://localhost:5173/ (also seen on 5174/5175)
- Backend: http://localhost:3000/

## Current Implementation Scope

### Included in the current prototype
- Session Cookie learning flow (new guided wizard)
- Bearer Token + localStorage flow (legacy UI)
- Access Token + Refresh Token flow (legacy UI)
- JWT in Cookie flow (legacy UI)
- Compare page for authentication approaches
- Visual teaching content for cookies, tokens, headers, and storage

### Still Open for Future Polish
- Convert the remaining three scenarios to the guided wizard.
- Simplify the scenario selector cards and the Compare page.
- Automated tests.
- Deployment and hosting setup.

## Verification Evidence

The following build verification was run successfully:

```bash
Push-Location 'c:\Projects\AuthPlayground\frontend'
npm run build
Pop-Location
```

Result: build completed successfully with Vite (tsc -b && vite build, no type errors). The Session Cookie wizard was also exercised end-to-end in the browser.

## Recommended Next Steps
1. Apply the wizard step-config pattern to the Bearer, Access + Refresh, and JWT-in-Cookie scenarios.
2. Simplify the scenario selector cards (title + one-line summary + difficulty) and refresh the Compare page.
3. Add automated tests for frontend and backend behavior.
4. Prepare a user-facing README and deployment instructions.
