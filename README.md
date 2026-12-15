# Usine VR

**Concevez vos lignes de convoyage à l’échelle réelle**, sur ordinateur et en réalité
virtuelle (Meta Quest), directement dans le navigateur : rien à installer.

- Convoyeurs à rouleaux ou à bande, droits ou courbes, entièrement paramétrables
  (longueur, largeur, hauteur de travail, vitesse, rayon, angle).
- Placement guidé : les extrémités s’emboîtent toutes seules, la grille aligne le reste,
  les chevauchements s’affichent en rouge.
- Simulation des boîtes : débit, accumulation, goulot, accélération ×1, ×10, ×60.
- Dans le casque : se promener dans l’atelier, viser et déplacer les convoyeurs, menu
  attaché à la main.
- Un plan par équipe, enregistré automatiquement ; lien de partage pour passer de
  l’ordinateur au casque ; fichiers à remettre.

Comment travailler : voir le [guide de l’étudiant](docs/guide-etudiant.md).

Essayer : <https://julesrtr.github.io/usine-vr/>

## Démarrer

Prérequis : Node.js 22 ou plus.

```bash
npm ci
npm run dev          # http://localhost:5173 — un Quest 3 est émulé automatiquement
```

Pour tester dans le casque sur le réseau local :

```bash
npm run dev:casque   # https://<IP-de-l-ordinateur>:5173, à ouvrir dans le navigateur du Quest
```

## Modifier les paramètres sans coder

Tous les chiffres (bâtiment, normes, postes, temps, vitesses) sont dans le dossier
[`config/`](config/). Chaque valeur indique son unité, sa **source** et son statut :

```yaml
alleePietonneMin:
  valeur: 2
  unite: m
  source: Rapport Tri-Cycle, section 7.2 (choix de l'équipe)
  statut: rapport # rapport | norme | deduite | a_valider | provisoire
```

Une erreur dans un fichier (source manquante, faute de frappe) est signalée en français au
démarrage.

## Commandes utiles

| Commande           | Rôle                                                         |
| ------------------ | ------------------------------------------------------------ |
| `npm run verifier` | Types, lint, format et tests unitaires                       |
| `npm run test:e2e` | Tests de bout en bout et captures d'écran (`captures/`)      |
| `npm run build`    | Version de production dans `dist/` (marche aussi hors ligne) |

## Documentation

- [Décisions techniques](docs/decisions/)
- [Vérifications dans le casque](docs/verifications-casque/)
- [Notes pour les contributeurs et l'assistant](CLAUDE.md)

## Licence

MIT (provisoire, en attente de l'avis du cours sur la licence et la propriété du code).
