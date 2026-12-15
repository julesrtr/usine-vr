# 0003 — Unités SI et repère 3D

Date : 2026-12-14 · Statut : acceptée

**Choix.** Le code travaille en mètres, secondes, kilogrammes. Les YAML gardent l'unité de
la source (souvent des cm) ; la conversion se fait seulement dans `src/config/unites.ts`
(1 TMU = 0,036 s). Repère 3D : origine au centre du bâtiment, y vers le haut, 1 unité = 1 m
(échelle réelle 1:1 dans le casque).
