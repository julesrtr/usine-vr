# 0005 — Versions figées, TypeScript 6.0

Date : 2026-12-14 · Statut : acceptée

**Choix.** Versions exactes dans `package.json` (pas de `^`), mises à jour volontaires et
testées. TypeScript 6.0.3 plutôt que 7.0 : typescript-eslint 8.76 n'accepte que
TypeScript < 6.1. `overrides` npm pour n'avoir qu'une copie de three.js (stats-gl et les
outils IWER en apportaient d'autres).
