# CLAUDE.md — mémoire du projet Usine VR

Simulateur d'aménagement d'usine en réalité virtuelle pour le cours IND1901
(Polytechnique Montréal, prof. Abdelhak Oulmane). Scénario par défaut : centre
de tri humanitaire **Tri-Cycle** (rapport final IND1901, équipe A3, avril 2026).

## Règles de travail (demandées par l'étudiant)

- Répondre en **français simple et concis**. Code et commentaires techniques : anglais ou
  français acceptés ; **tout texte visible par l'utilisateur est en français (Québec)**.
- Qualité d'abord : code typé, testé, documenté ; rendu visuel soigné.
- Avant chaque grosse décision technique : proposer 2 ou 3 options, recommander, puis
  écrire une note dans `docs/decisions/`.
- **Aucune valeur numérique inventée** : toute valeur va dans `config/*.yaml` avec
  `source` et `statut` (`rapport`, `norme`, `deduite`, `a_valider`, `provisoire`).
- Une branche par jalon (`jalon-N-nom`), commits clairs **en français**. L'étudiant
  fusionne dans `main` après vérification dans le casque.
- Après chaque jalon : capture d'écran + liste de vérifications dans le casque
  (`docs/verifications-casque/`).

## Commandes

| Commande             | Rôle                                                                   |
| -------------------- | ---------------------------------------------------------------------- |
| `npm run dev`        | Serveur local (émulateur Quest 3 automatique sur localhost)            |
| `npm run dev:casque` | Serveur HTTPS sur le réseau local, pour ouvrir depuis le Quest         |
| `npm run verifier`   | Types + lint + format + tests unitaires (à lancer avant chaque commit) |
| `npm run test:e2e`   | Tests Playwright + captures dans `captures/`                           |
| `npm run build`      | Build de production dans `dist/` (chemins relatifs, marche hors ligne) |

Dans l'espace de travail de Claude : `CHROME_PATH=/usr/bin/google-chrome npm run test:e2e`.
Mode développeur dans l'application : ajouter `?dev` à l'adresse (compteur d'images/s).

## Architecture

```
config/          YAML éditables par le prof (valeur + unité + source + statut)
src/config/      schéma Zod, lecture, conversions d'unités → SI (m, s, kg)
src/scene/       rendu 3D (bâtiment, équipements paramétriques, éclairage)
src/xr/          session WebXR, émulateur, interactions casque
src/ui/          interface ordinateur (DOM)
tests/           tests unitaires Vitest (logique pure)
e2e/             tests Playwright (émulateur IWER) + captures
docs/decisions/  une note courte par décision importante
```

Principes : la logique (config, simulation, règles) est **pure et indépendante du
rendu**, testable sans navigateur. Unités internes SI ; conversion uniquement dans
`src/config/unites.ts`. Repère 3D : origine au centre du bâtiment, y vers le haut, mètres.

## Pile (versions figées dans package.json)

React 19.3, Three.js r187, React Three Fiber 9.8, drei 10.7, @react-three/xr 6.6,
Zustand 5, Zod 4, Vite 8, TypeScript 6.0 (pas 7 : typescript-eslint ne le supporte pas
encore), Vitest 5, Playwright 1.66. Les `overrides` npm forcent une seule copie de three.

## Pièges connus

- L'émulateur intégré de @react-three/xr ne s'installe pas dans Chrome avec IWER 2.9 :
  on utilise `src/xr/emulateur.ts` (décision 0006).
- Les profils de manettes sont copiés dans `public/profils-manettes/` (généré, ignoré par
  Git) par `npm run manettes`, lancé avant dev/build/e2e. Sans eux, le joystick ne répond
  pas (décision 0007).
- Casque de l'étudiant : **Meta Quest 3S** (même puce que le Quest 3, écran moins net).
  L'étudiant est sur Mac : pas de Quest Link, on teste toujours dans le navigateur du casque.
- `offerSession: 'immersive-vr'` est voulu : `true` proposerait le passthrough (AR) sur Quest.

## Incohérences du rapport repérées (à clarifier avec l'équipe)

- Hauteur des boîtes : section 2.3 (A 23 cm, B 21 cm) contre section 4.1.5 (A 21,0, B 22,86).
- Hauteur du coude F5 déduite : 95,88 cm (section 4.1.1) contre 85,91 cm (section 4.1.5).
- Journée : 8 h nettes selon l'horaire (section 2.2), 7 h dans le calcul de production (5.4.1).
- 343 000 boîtes/an = 250 jours ; on utilise 252 jours (décision de l'étudiant).

## État d'avancement

- [x] Jalon 0 — squelette, configuration sourcée, CI, émulation
- [ ] Jalon 1 — bâtiment, zones, éclairage, déplacement
- [ ] Jalons 2 à 9 — voir `docs/plan-demo.md`
