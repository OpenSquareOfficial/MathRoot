# MathRoot — Open Square

**Version:** 1.1.0  
**Tagline:** Learn mathematics from the root.

MathRoot is a lightweight, installable mathematics practice platform. It helps learners explore connected skills, practise prerequisite concepts, receive hints and worked solutions, and review their own learning activity.

## What's included in 1.1.0

- Expanded practice library: 8 questions per topic across 13 topics (104 questions total).
- Foundation, Core, and Challenge question levels, plus an Adaptive setting.
- Adaptive selection that uses the topic's current learning-evidence score to choose a starting level.
- Worked solutions shown after an answer is submitted.
- More flexible answer checking for numbers, fractions, and simple equivalent polynomial forms such as `3x + 4x` and `7x`. This is deliberately not a general-purpose algebra computer algebra system.
- Topic-level attempt counts and accuracy, recent activity, and active-day indicators.
- A 10-question mixed-topic practice assessment. Its score is a practice snapshot, not a formal school grade.
- A review flow for previously incorrect questions.
- Local progress export/import and reset controls.
- PWA installation support and versioned service-worker cache.

## Topics

1. Integers and number operations
2. Fractions and decimals
3. Ratios, rates, and proportion
4. Percentages
5. Algebraic expressions
6. Linear equations
7. Algebraic identities
8. Geometry foundations
9. Measurement
10. Data and statistics
11. Quadratic equations
12. Graphs and functions
13. Trigonometry

## Run locally

Open `index.html` in a modern browser for basic use. For installability and service-worker support, host the folder on HTTPS or use a local development server.

## Files

- `index.html` — application interface, question bank, and application logic.
- `manifest.webmanifest` — PWA metadata.
- `sw.js` — service worker and static asset cache.
- `assets/icon.svg` — application icon.

## Privacy and storage

MathRoot does not require an account. Learning data is stored in the browser's local storage on the current device. It is not automatically synchronized across devices. Learners should export a backup before clearing browser data or changing devices.

## Curriculum note

The topics and question set are a starter learning pathway for Classes 6–10. They are **not** a verified or complete NCTB syllabus. Topic placement and all mathematical content should be checked against the learner's current textbook and reviewed by a qualified mathematics educator before MathRoot is described as curriculum-complete.

## Release notes

### 1.1.0
- Expanded the question library and added difficulty levels.
- Added adaptive practice, worked-solution presentation, and equivalent simple polynomial answer checking.
- Added topic-level learning insights, mixed-topic assessment, and mistake review.
- Updated service-worker cache version.

### 1.0.1
- Stability, progression, saved-answer, import validation, and service-worker cache improvements.
