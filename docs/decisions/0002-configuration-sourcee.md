# 0002 — Configuration YAML sourcée et validée

Date : 2026-12-14 · Statut : acceptée

**Contexte.** Aucune valeur inventée ; le prof doit pouvoir tout modifier sans coder.

**Options.** JSON (pas de commentaires), YAML (commentaires, lisible), Excel/CSV
(familier mais mal adapté aux métadonnées). L'import/export Excel viendra en plus.

**Choix.** YAML dans `config/`, un paramètre = `valeur`, `unite`, `source`, `statut`
(`rapport`, `norme`, `deduite`, `a_valider`, `provisoire`), `note` facultative.
Validation stricte avec Zod : une source vide, un statut inconnu ou une faute de frappe
dans un champ bloque le démarrage avec un message en français.

**Conséquences.** Les fichiers sont lus au build pour l'instant. L'import d'un fichier de
configuration dans l'application (sans rebuild) est prévu à la phase « Règles et normes ».
Des tests vérifient la cohérence avec le rapport (ex. 28 × 7 h / 514,3 s ≈ 1 372 boîtes).
