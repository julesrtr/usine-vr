# 0008 — Recentrage sur un atelier de convoyeurs

Date : 2026-12-15 · Statut : acceptée

**Contexte.** L'étudiant demande une partie plus petite, mais parfaite et « vendeuse » :
placer et paramétrer des convoyeurs, sans référence au cours. Le reste de la feuille de
route (bâtiment complet, palettiers, mannequins…) est reporté.

**Choix.**

- Produit « Usine VR — concevez vos lignes de convoyage à l'échelle réelle ». Le scénario
  Tri-Cycle reste la source des valeurs par défaut (cité dans les sources).
- Modèle pur et testé (`src/domaine/`) : droits et courbes, pose = entrée + cap ; ports
  d'entrée et de sortie ; magnétisme bout à bout puis grille ; conflits par axes séparateurs.
- Quand la forme d'un convoyeur change, les convoyeurs reliés en aval suivent (la ligne
  reste raccordée). Un déplacement, lui, ne touche que le convoyeur déplacé.
- Simulation à événements discrets simplifiée (`src/simulation/flux.ts`) : arrivées
  réglables, transfert, accumulation, débit, goulot (arrivées comprises).
- Toutes les plages des curseurs (min, max, défaut, pas) sont dans `config/*.yaml`, avec
  source et statut affichés dans l'interface.
- Ombres PCF calculées seulement quand le plan change. Les ombres VSM ont donné des
  résultats incohérents avec le rendu logiciel des tests : écartées pour l'instant.

**Conséquences.** Les jalons 4 à 7 du plan de démo sont reportés. Le moteur de flux sera
remplacé par le moteur complet (postes, opérateurs) au moment de la simulation des zones.
