# 0007 — Modèles de manettes servis par le site (hors ligne)

Date : 2026-12-14 · Statut : acceptée

**Contexte.** @react-three/xr télécharge les modèles 3D et les descriptions des boutons des
manettes depuis cdn.jsdelivr.net. Sans ces fichiers, les manettes sont invisibles **et le
joystick ne répond pas** (la correspondance des axes vient de ces descriptions). Risque
direct pour une démo sans Wi-Fi.

**Options.** 1) Garder le CDN (rien à faire, mais dépend d'internet). 2) Copier tout le paquet
`@webxr-input-profiles/assets` (≈ 100 Mo). 3) Copier seulement les profils utiles (≈ 6 Mo).

**Choix.** Option 3 : `scripts/copier-profils-manettes.mjs` copie `meta-quest-touch-plus`
(Quest 3 et 3S), `meta-quest-touch-pro`, `oculus-touch-v3`, `generic-trigger` (défaut) et
`generic-hand` dans `public/profils-manettes/` avec une liste réduite. Lancé automatiquement
avant `dev`, `build` et `test:e2e`. `baseAssetPath` du magasin XR pointe vers ce dossier.

**Conséquences.** Un test de bout en bout vérifie que le joystick fait avancer, sans accès à
internet. Ajouter un profil ici si un autre casque est utilisé.
