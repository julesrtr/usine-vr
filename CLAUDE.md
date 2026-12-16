# CLAUDE.md — mémoire du projet Usine VR

**Usine VR** : concevoir et simuler des lignes de convoyage à l'échelle réelle, sur
ordinateur et en réalité virtuelle (Meta Quest). Projet né du cours IND1901
(Polytechnique Montréal, prof. Abdelhak Oulmane) ; **l'interface ne mentionne plus le
cours** (demande de l'étudiant, décision 0008). Valeurs par défaut : scénario Tri-Cycle
(rapport final IND1901, équipe A3, avril 2026), cité dans les sources des YAML.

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
config/          YAML éditables (paramètres : valeur, unité, source, statut ; plages : min, max, défaut, pas)
src/config/      schéma Zod, lecture, conversions d'unités → SI (m, s, kg, rad)
src/domaine/     convoyeur (géométrie, ports), placement (magnétisme, raccords, conflits), catalogue
src/simulation/  flux de boîtes (pur, testé)
src/etat/        magasins Zustand : plan (annuler/rétablir, fichier), interface, actions partagées
src/scene/       rendu 3D : modèles paramétriques, éditeur (glisser, poser), boîtes, éclairage
src/xr/          session WebXR, émulateur, déplacements, menu attaché à la manette gauche
src/ui/          interface ordinateur (barre, catalogue, propriétés, simulation, raccourcis)
tests/           tests unitaires Vitest (logique pure)
e2e/             tests Playwright (émulateur IWER) + captures
outils/          scripts de capture et d'inspection pour Claude (Playwright + Chrome)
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
  Git) par `npm run ressources`, lancé avant dev/build/e2e. Sans eux, le joystick ne répond
  pas (décision 0007).
- Casque de l'étudiant : **Meta Quest 3S** (même puce que le Quest 3, écran moins net).
  L'étudiant est sur Mac : pas de Quest Link, on teste toujours dans le navigateur du casque.
- Décor (murs, plafond) : faces visibles seulement de l'intérieur, pour que la caméra de bureau
  au-dessus du toit voie l'atelier en coupe. Plafond en `meshBasicMaterial` (sinon noir).
- Texte 3D (troika) : police Inter locale (`public/polices`, copiée par `npm run ressources`).
  Un caractère absent de la police (ex. ⟲, ⟷) déclenche un téléchargement depuis un CDN :
  n'utiliser que du latin dans les textes 3D.
- Ombres : PCF, recalculées seulement quand le plan change (`Eclairage`). VSM donne des
  résultats incohérents en rendu logiciel (tests) : écarté.
- Règle de lint `react-hooks/immutability` désactivée pour `src/scene` et `src/xr` (on modifie
  directement les objets Three.js, c'est voulu).
- Plans : bibliothèque dans `localStorage` (`usine-vr:plans`), un plan courant ; l'ancienne
  clé `usine-vr:plan` est migrée. Lien de partage = `#plan=` + deflate/base64url.
- e2e : le rendu logiciel est lent avec deux pages 3D ouvertes ; prévoir des délais
  généreux (`toHaveValue(..., { timeout: 20_000 })`).
- **XR : la caméra de la scène doit être dans `XROrigin` pendant la session** (sinon vue,
  manettes et rayons restent au centre). Tout ce qui suit le joueur (menu, repère du rayon,
  accueil casque) se rend **dans** l'origine (`Deplacement.tsx`). Décision 0010.
- XR : pas de `teleportPointer` ni `grabPointer` (ils masquaient le rayon) ; téléportation
  maison au joystick droit. Objets décoratifs : `raycast={() => null}`.
- XR : un clic pmndrs = appui et relâchement rapides (< ~300 ms) ; les tests le respectent.
- e2e : `?sans-devui` désactive l'interface de l'émulateur (sinon elle réimpose la pose des
  manettes) ; `e2e/etat-initial.json` marque l'accueil comme vu.
- `offerSession: 'immersive-vr'` est voulu : `true` proposerait le passthrough (AR) sur Quest.

## Incohérences du rapport repérées (à clarifier avec l'équipe)

- Hauteur des boîtes : section 2.3 (A 23 cm, B 21 cm) contre section 4.1.5 (A 21,0, B 22,86).
- Hauteur du coude F5 déduite : 95,88 cm (section 4.1.1) contre 85,91 cm (section 4.1.5).
- Journée : 8 h nettes selon l'horaire (section 2.2), 7 h dans le calcul de production (5.4.1).
- 343 000 boîtes/an = 250 jours ; on utilise 252 jours (décision de l'étudiant).

## État d'avancement

- [x] Jalon 0 — squelette, configuration sourcée, CI, émulation
- [x] Jalon 1 (partiel) — marche, téléportation, manettes hors ligne
- [x] Jalon 2 — atelier de convoyeurs (décision 0008) : édition, magnétisme, courbes,
      simulation de flux, menu dans le casque, fichiers de plan
- [x] Jalon 3 — plans par équipe (bibliothèque locale) et lien de partage ordinateur → casque
      (décision 0009), guide de l'étudiant (`docs/guide-etudiant.md`)
- [x] Jalon 4 — casque réparé (origine du joueur, rayon, téléportation) et interface simple
      (boutons sur le convoyeur, accueil, menu de main réduit), décision 0010
- [x] Jalon 5 — apparence professionnelle : titres en Barlow Semi Condensed (local, @fontsource),
      panneaux plus nets, barre de simulation sur deux étages, murs et plafond du bâtiment,
      joints de dalle (valeurs de décor dans `config/batiment.yaml`, statut provisoire)
- [ ] Prochaines priorités proposées : version stable par session, paramètres du prof
      (éditeur + import/export Excel), remise (fichier complet), guide du prof ;
      plus tard : code d'équipe avec serveur (décision 0009, option 1)
