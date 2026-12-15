# 0010 — Interactions dans le casque : causes des pannes et corrections

Date : 2026-12-15 · Statut : acceptée

**Constat de l'étudiant.** Dans le casque, « rien ne marche » : on ne peut ni sélectionner,
ni tourner, ni vraiment se déplacer.

**Causes trouvées (reproduites dans l'émulateur, tests `e2e/casque-edition.spec.ts`).**

1. **Le joueur n'était pas rattaché à son origine.** @react-three/xr place la vue, les
   manettes et les rayons dans le _parent de la caméra de la scène_. Notre caméra n'était
   pas dans `XROrigin` : vue, manettes et rayons restaient au centre du bâtiment. Marcher
   et se téléporter déplaçaient un objet invisible ; les rayons partaient d'ailleurs.
2. **Le pointeur de téléportation intégré était actif en permanence** et passait devant le
   rayon : la gâchette ne sélectionnait rien, le menu ne répondait pas.
3. Le **pointeur de saisie** de la main gauche touchait son propre menu.
4. Un clic sur un convoyeur atteignait aussi le sol, qui désélectionnait aussitôt.

**Corrections.**

- Pendant la session, la caméra de la scène est ajoutée à l'origine du joueur
  (`Deplacement.tsx`) ; menu de la main et repère du rayon sont rendus dans l'origine.
- Manettes : rayon seulement (`teleportPointer: false`, `grabPointer: false`).
- Téléportation refaite : joystick droit vers l'avant → anneau vert au sol, relâcher.
- Objets décoratifs (grille, boîtes, textes) transparents au rayon ; clic arrêté sur le
  convoyeur.

**Simplicité.** Boutons « Tourner, Dupliquer, Supprimer » au-dessus du convoyeur choisi,
partout (3D, plan, casque ; dans le casque, panneau près du joueur). Menu de la main
réduit à : ajouter, simulation, annuler, aide. Accueil en 3 étapes (ordinateur) et panneau
de bienvenue (casque).

**Limite.** L'émulateur n'est pas le casque : la liste `docs/verifications-casque/jalon-4.md`
reste à faire sur le Quest 3S.
