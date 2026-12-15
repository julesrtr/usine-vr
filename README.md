# Usine VR

Simulateur d'aménagement d'usine en réalité virtuelle pour le cours **IND1901 — Projet
intégrateur 1 : conception ergonomique du travail** (Polytechnique Montréal).

Les étudiants mettent un casque Meta Quest, se promènent dans leur usine à l'échelle réelle,
placent des convoyeurs, des postes et des palettiers, vérifient les normes et simulent les flux.
Le même site sert à éditer le plan sur ordinateur.

Scénario par défaut : le centre de tri humanitaire **Tri-Cycle** (rapport final IND1901).

> Projet en cours : jalon 0 (squelette). Voir [le plan de la démo](docs/plan-demo.md).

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
  source: Rapport final IND1901, section 7.2 (choix de l'équipe)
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
