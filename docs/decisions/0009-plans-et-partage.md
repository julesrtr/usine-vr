# 0009 — Plans par équipe et lien de partage (ordinateur → casque)

Date : 2026-12-15 · Statut : acceptée

**Contexte.** Les étudiants conçoivent sur ordinateur puis valident dans le casque. Deux
problèmes : (1) sur un casque partagé, la sauvegarde unique faisait que les équipes
s'écrasaient ; (2) ouvrir un fichier dans le navigateur du Quest n'est pas fiable (cas
signalés de fichiers .json illisibles depuis Téléchargements).

**Options.**

1. Code d'équipe + petit serveur (Supabase…) : le plus simple pour les étudiants, mais un
   compte, un service à maintenir et des questions de données.
2. Lien de partage (plan compressé dans l'adresse, après `#`) : aucun serveur ; le lien
   passe par Moodle, Teams ou courriel.
3. Fichiers par Google Drive : fragile, beaucoup d'étapes.

**Choix.** Option 2 maintenant, plus une **bibliothèque de plans** locale (un plan nommé
par équipe, sauvegarde automatique, migration de l'ancienne sauvegarde). L'option 1 reste
possible plus tard sans rien jeter (même format de plan).

**Détails.** Deflate + base64url via `CompressionStream` (Chrome, navigateur du Quest,
Safari récents). Plan de 5 convoyeurs ≈ 500 caractères. Le `#` n'est jamais envoyé au
serveur. À l'ouverture, le plan s'ajoute à « Mes plans » (ou rouvre le plan identique) et
le lien est retiré de l'adresse. Le débit n'est affiché qu'après 5 min simulées
(`config/interface.yaml`).
