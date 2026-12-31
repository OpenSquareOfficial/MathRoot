# MathRoot — Diagnostic Mathematics Learning Platform

**By Open Square** · *Build. Innovate. Simplify.*

MathRoot is a structured, rule-based mathematics diagnostic and learning platform built for **Bangladesh National Curriculum (NCTB) Classes 6–10**. Instead of simply marking answers right or wrong, MathRoot investigates prerequisite skill dependencies to pinpoint the **lowest unsupported prerequisite** behind a student's mistake, provides targeted practice with worked examples and hints, and then returns the student to re-attempt the original problem.

> **Zero AI API requirement:** All diagnostic reasoning, prerequisite traversal, mastery scoring, and mathematical answer validation execute deterministically in TypeScript/JavaScript inside the browser.

---

## Core Architecture

```
mathroot/
├── public/
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── AppContext.tsx          # Centralized state, persistence, theme & lifecycle actions
│   │   └── router.ts               # Hash-based router (GitHub Pages compatible)
│   ├── components/
│   │   ├── AppShell.tsx            # Open Square dark sidebar, topbar, mobile drawer & bottom nav
│   │   ├── OnboardingModal.tsx     # First-run student name & Class 6–10 setup
│   │   ├── QuestionCard.tsx        # Safe math input, keypad, MCQ, hints, error hints & feedback
│   │   └── StatusBadge.tsx         # Accessible skill mastery status pill
│   ├── data/
│   │   ├── curriculum/index.ts     # 30 NCTB Classes 6–10 chapters (review-required flags)
│   │   ├── skills/
│   │   │   ├── foundations.ts      # Class 6–7 skills (16 skills)
│   │   │   ├── secondary.ts        # Class 8–10 skills (20 skills)
│   │   │   └── index.ts            # Unified 36-skill dependency graph
│   │   └── questions/
│   │       ├── class6.ts           # 54 verified questions
│   │       ├── class7.ts           # 42 verified questions
│   │       ├── class8.ts           # 55 verified questions (includes 3x − 4 = 11 flagship)
│   │       ├── class9_10.ts        # 55 verified questions
│   │       └── index.ts            # Unified 206-question bank
│   ├── engine/
│   │   ├── answer-validator/       # Recursive-descent parser, BigInt rationals, algebra checker (NO eval)
│   │   ├── prerequisite-resolver/  # DAG cycle detection, missing prereqs, topological layers
│   │   ├── mastery-engine/         # Multi-signal mastery scoring & adaptive difficulty
│   │   ├── diagnostic-engine/      # Root-cause state machine with careless-mistake safeguards
│   │   ├── index.ts
│   │   └── __tests__/              # 22 Vitest unit, integration & database self-audit tests
│   ├── pages/
│   │   ├── DashboardPage.tsx
│   │   ├── CurriculumPage.tsx
│   │   ├── DiagnosticPage.tsx
│   │   ├── SkillMapPage.tsx        # Signature interactive SVG DAG Skill Dependency Map
│   │   ├── PracticePage.tsx
│   │   ├── AnalyticsPage.tsx
│   │   └── ProfilePage.tsx
│   ├── services/
│   │   └── storage/index.ts        # Versioned StorageAdapter (LocalStorage + Supabase-ready interface)
│   ├── styles/
│   │   ├── tokens.css              # Open Square Black/White/Red tokens (Light & Dark themes)
│   │   ├── base.css
│   │   ├── layout.css
│   │   └── components.css
│   ├── types/index.ts
│   ├── utils/
│   │   ├── analytics.ts
│   │   ├── format.ts
│   │   └── sound.ts
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

---

## Key Features

1. **Deterministic Root-Cause Diagnostic Engine**
   - Distinguishes possible careless slips from conceptual gaps via follow-up verification questions before tracing prerequisites.
   - Recursively investigates prerequisite skills with cycle guards, depth limits (`maxDepth = 5`), question budget caps (`maxQuestions = 12`), and graceful missing-prerequisite handling.
   - Displays a transparent, auditable **Investigation Trace** alongside confidence level and evidence.
   - Connects directly to targeted remediation in the Practice Arena and returns students to re-attempt the **exact original question** (e.g., `3x − 4 = 11`).
2. **Safe Mathematical Answer Validator (Zero `eval()`)**
   - Exact `BigInt` rational arithmetic handles integers, decimals, negative numbers, Unicode minus (`−`), fractions, and mixed numbers (`0.5 = 1/2`, `2 = 2.0`, `3 3/4 = 15/4`).
   - Safe multi-point AST equivalence checker validates algebraic expressions (`3x + 7 = 7 + 3x`, `(x+2)(x+3) = x^2 + 5x + 6`), equations (`x = 5`), sets (`{1, 2}`), and ordered pairs (`(6, 3)`).
   - Clear error messages for empty, unbalanced parentheses, division by zero, and unsupported input characters.
3. **Interactive Skill Dependency Map**
   - Deterministic topological SVG DAG of **36 skills** across Classes 6–10 with **0 circular dependencies**.
   - Highlights complete prerequisite chains and dependent downstream skills on hover/selection.
   - Supports class/category filtering, zoom controls, keyboard navigation, and a full skill inspector panel.
4. **Curriculum Explorer, Practice Arena, Analytics & Profile**
   - NCTB Classes 6–10 chapter catalog (honestly tagged `nctb-aligned-review-required` for syllabus edition verification).
   - Practice Arena with concept summaries, key rules, collapsible worked examples, progressive hints, error-specific hints, adaptive difficulty, and a 5-streak / multi-difficulty mastery challenge.
   - Progress & Analytics backed strictly by real attempt history (SVG accuracy trend, strand mastery bars, strong/weak/improved areas, diagnostic history table).
   - Versioned `localStorage` persistence with JSON backup export/import, corruption recovery, light/dark/system themes, optional Web Audio feedback tones, and reduced motion preference.

---

## Local Development

```bash
npm install
npm run dev
```

## Running Tests & Verification

```bash
# Run all automated engine, persistence & database self-audit tests
npm test

# Type-check and build production bundle
npm run build

# Lint codebase
npm run lint
```

## Static Deployment (GitHub Pages / Netlify / Vercel)

MathRoot uses `base: './'` in [vite.config.ts](./vite.config.ts) and hash-based routing (`#/...`), so the production build inside `dist/` deploys directly to GitHub Pages or any static file host without server rewrite rules.

```bash
npm run build
# Upload or publish the contents of dist/
```

---

## Known Limitations & Roadmap

- **Local-only storage:** Progress is saved in browser `localStorage` and is **not synchronized across devices** yet. The `StorageAdapter` interface in `src/services/storage/index.ts` is structured for drop-in Supabase/backend integration in a future release.
- **Syllabus edition verification:** Exact chapter numbering across NCTB Class 6–10 revisions (2012 vs revised textbooks) should be reviewed by curriculum editors; all chapters are marked `nctb-aligned-review-required`.
- **Symbolic CAS scope:** Algebraic equivalence uses deterministic multi-point sampling over single-letter variables plus `sqrt`, `abs`, and `pi` (exact rational arithmetic for constants). Trigonometric or logarithmic symbolic identities are evaluated via MCQ or numeric prompts.
- **Bangla language localization:** Current UI copy is in English; curriculum data structures are decoupled so Bangla (bn) localization and international curricula (IGCSE, CBSE, Common Core) can be added without modifying the engine.
