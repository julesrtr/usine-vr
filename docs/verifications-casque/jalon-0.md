# Jalon 0 — vérifications dans le casque

But : confirmer que le lien s'ouvre dans le navigateur du Quest et que la VR démarre.
Durée : environ 5 minutes.

## Ouvrir l'application

- **En ligne :** dans le navigateur du Quest, ouvrir `https://<utilisateur>.github.io/usine-vr/`
  (après la fusion dans `main` et l'activation de GitHub Pages).
- **En local :** sur l'ordinateur, `npm run dev:casque`, puis ouvrir dans le Quest l'adresse
  `https://<IP-de-l-ordinateur>:5173` (même Wi-Fi). Accepter l'avertissement de certificat
  (« Avancé » puis « Continuer »).

## À vérifier

1. [ ] La page s'affiche avec le bandeau « Usine VR — Tri-Cycle » et la version en haut à droite.
2. [ ] Le bouton « Entrer en réalité virtuelle » est actif (jaune, pas grisé).
3. [ ] En cliquant, on entre en VR sans message d'erreur.
4. [ ] Le sol gris est à la bonne hauteur (sous les pieds, ni au-dessus ni loin en dessous).
5. [ ] Le cube jaune devant soi paraît faire **1 m de côté** (environ la hauteur de la hanche).
6. [ ] Les lignes foncées de la grille sont espacées de 5 m, les fines de 1 m.
7. [ ] Les deux manettes sont visibles et suivent les mains.
8. [ ] L'image est fluide quand on tourne la tête (pas de saccades).
9. [ ] Joystick gauche : on marche. Joystick droit à gauche/droite : on tourne par crans.
10. [ ] Joystick droit vers l'avant : un arc apparaît ; en relâchant, on se téléporte au point visé.
11. [ ] Le bouton Meta permet de quitter la VR et de revenir à la page.

## À me renvoyer

- Les numéros qui ont échoué, avec une phrase de description.
- Le modèle exact du casque (Quest 3 ou 3S) : Paramètres > Système > À propos.
