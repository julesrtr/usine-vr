# 0006 — Émulateur IWER installé par l'application

Date : 2026-12-14 · Statut : acceptée

**Contexte.** `@react-three/xr` 6.6.32 appelle `installRuntime()` sans option. IWER 2.9
refuse alors de s'installer quand `navigator.xr` existe déjà, ce qui est le cas de Chrome
sur ordinateur : la VR n'était jamais proposée en développement.

**Choix.** `emulate: false` dans le magasin XR, et `src/xr/emulateur.ts` installe IWER
(Meta Quest 3, `forceInstall: true`) + son interface DevUI, seulement en développement, sur
localhost, sans vrai casque. Désactivable avec `?sans-emulateur`.

**Conséquences.** Rien dans le build de production. À revoir quand @react-three/xr
corrigera le problème.
