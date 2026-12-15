import { useEffect } from 'react'
import {
  PIVOT_FIN,
  PIVOT_RAPIDE,
  basculerSimulation,
  decalerSelection,
  dupliquerSelection,
  echapper,
  pivoter,
  supprimerSelection,
} from '../etat/actions'
import { useInterface } from '../etat/interface'
import { magasinPlan } from '../etat/magasins'

/** Liste affichée dans l'aide : garder en accord avec le code ci-dessous. */
export const RACCOURCIS: Array<[string, string]> = [
  ['Clic sur un convoyeur', 'Sélectionner'],
  ['Glisser un convoyeur', 'Déplacer (s’emboîte tout seul)'],
  ['R / Maj+R', 'Pivoter de 90° (sens antihoraire / horaire)'],
  ['Q / E', 'Pivoter de 15°'],
  ['Flèches (Maj ×10)', 'Décaler de 10 cm'],
  ['Ctrl+D', 'Dupliquer'],
  ['Suppr', 'Supprimer'],
  ['Ctrl+Z / Ctrl+Maj+Z', 'Annuler / Rétablir'],
  ['Espace', 'Lancer / arrêter la simulation'],
  ['P', 'Vue 3D / vue en plan'],
  ['G', 'Afficher / masquer la grille'],
  ['Échap', 'Annuler la pose ou désélectionner'],
  ['?', 'Afficher cette aide'],
]

export function useRaccourcis() {
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement | null
      if (cible && ['INPUT', 'TEXTAREA', 'SELECT'].includes(cible.tagName)) return
      const ui = useInterface.getState()
      if (ui.fenetre) return
      const ctrl = e.ctrlKey || e.metaKey
      const plan = magasinPlan.getState()
      const k = e.key.toLowerCase()

      if (ctrl && k === 'z')
        return (e.preventDefault(), e.shiftKey ? plan.retablir() : plan.annuler())
      if (ctrl && k === 'y') return (e.preventDefault(), plan.retablir())
      if (ctrl && k === 'd') return (e.preventDefault(), dupliquerSelection())
      if (ctrl) return

      switch (k) {
        case 'r':
          return pivoter(e.shiftKey ? -PIVOT_RAPIDE() : PIVOT_RAPIDE())
        case 'q':
          return pivoter(PIVOT_FIN())
        case 'e':
          return pivoter(-PIVOT_FIN())
        case 'delete':
        case 'backspace':
          return (e.preventDefault(), supprimerSelection())
        case 'escape':
          return echapper()
        case ' ':
          return (e.preventDefault(), basculerSimulation())
        case 'p':
          return ui.choisirVue(ui.vue === '3d' ? 'plan' : '3d')
        case 'g':
          return ui.basculerGrille()
        case '?':
          return ui.basculerAide()
      }
      const pas = e.shiftKey ? 10 : 1
      const fleches: Record<string, [number, number]> = {
        arrowleft: [-pas, 0],
        arrowright: [pas, 0],
        arrowup: [0, -pas],
        arrowdown: [0, pas],
      }
      const d = fleches[k]
      if (d && plan.selection) {
        e.preventDefault()
        decalerSelection(d[0], d[1])
      }
    }
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [])
}
