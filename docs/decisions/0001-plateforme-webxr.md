# 0001 — Plateforme WebXR avec React Three Fiber

Date : 2026-12-14 · Statut : acceptée

**Contexte.** Démo devant le prof avec un Meta Quest, puis outil utilisé un an par des
cohortes qui doivent pouvoir tout modifier, sur casque et sur ordinateur.

**Options.**

1. React Three Fiber + `@react-three/xr` (WebXR) — un lien, rien à installer ; même code
   pour l'édition sur ordinateur ; testable automatiquement (émulateur IWER).
2. Immersive Web SDK de Meta — Three.js + ECS, bon outillage Quest, mais lié à Meta et
   moins naturel pour une interface d'édition sur ordinateur.
3. Unity 6 + XR Interaction Toolkit — meilleur rendu, mais installation, compilation pour
   le casque à chaque essai, pas de tests automatiques possibles par Claude.

**Choix.** Option 1. Les menus 3D (uikit) reposent sur un cœur partagé avec IWSDK : porte
de sortie si besoin.

**Conséquences.** Rendu à soigner par l'éclairage précalculé (ombres calculées une fois)
et l'instanciation ; budget de performance à surveiller sur Quest.
