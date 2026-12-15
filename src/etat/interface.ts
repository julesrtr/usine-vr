import { create } from 'zustand'
import { config, plageSI } from '../config'
import type { ModeleCatalogue } from '../domaine/catalogue'
import type { Pose } from '../domaine/convoyeur'
import type { Raccord } from '../domaine/placement'

export type Outil =
  | { type: 'selection' }
  /** Pose d'un nouveau convoyeur : l'aperçu suit le pointeur jusqu'au clic. */
  | { type: 'placement'; modele: ModeleCatalogue; cap: number; pose: Pose | null }

export type Vue = '3d' | 'plan'
export type Lot = 'A' | 'B'

type EtatInterface = {
  outil: Outil
  vue: Vue
  grille: boolean
  /** Un convoyeur est en train d'être glissé (les contrôles de caméra sont suspendus). */
  glisse: boolean
  /** Raccord trouvé pendant le geste en cours (affiché en vert). */
  raccordEnCours: Raccord | null
  aideOuverte: boolean
  /** Panneau d'accueil dans le casque (affiché à l'entrée en VR). */
  aideCasque: boolean
  /** Fenêtre ouverte par-dessus l'atelier. */
  fenetre: null | 'plans' | 'partage'
  lienPartage: string | null
  message: { texte: string; type: 'info' | 'erreur' } | null

  simulation: {
    enMarche: boolean
    acceleration: 1 | 10 | 60
    lot: Lot
    /** Temps entre deux arrivées de boîtes en début de ligne (s). */
    intervalle: number
  }

  choisirOutil: (outil: Outil) => void
  majApercu: (pose: Pose | null, raccord: Raccord | null) => void
  pivoterApercu: (angle: number) => void
  choisirVue: (vue: Vue) => void
  basculerGrille: () => void
  setGlisse: (glisse: boolean, raccord?: Raccord | null) => void
  setRaccord: (raccord: Raccord | null) => void
  basculerAide: () => void
  basculerAideCasque: () => void
  /** Ouvre ou ferme le panneau d'accueil du casque (idempotent : sûr même si l'appui arrive deux fois). */
  majAideCasque: (visible: boolean) => void
  ouvrirFenetre: (fenetre: 'plans') => void
  ouvrirPartage: (lien: string) => void
  fermerFenetre: () => void
  afficherMessage: (texte: string, type?: 'info' | 'erreur') => void
  majSimulation: (partiel: Partial<EtatInterface['simulation']>) => void
}

let minuterieMessage: ReturnType<typeof setTimeout> | undefined

export const useInterface = create<EtatInterface>()((set, get) => ({
  outil: { type: 'selection' },
  vue: '3d',
  grille: true,
  glisse: false,
  raccordEnCours: null,
  aideOuverte: false,
  aideCasque: true,
  fenetre: null,
  lienPartage: null,
  message: null,
  simulation: {
    enMarche: true,
    acceleration: 10,
    lot: 'A',
    intervalle: plageSI(config.simulation.plage('intervalleArrivee')).defaut,
  },

  choisirOutil: (outil) => set({ outil, raccordEnCours: null }),
  majApercu: (pose, raccord) => {
    const { outil } = get()
    if (outil.type === 'placement') set({ outil: { ...outil, pose }, raccordEnCours: raccord })
  },
  pivoterApercu: (angle) => {
    const { outil } = get()
    if (outil.type === 'placement') {
      set({
        outil: {
          ...outil,
          cap: outil.cap + angle,
          pose: outil.pose ? { ...outil.pose, cap: outil.pose.cap + angle } : null,
        },
      })
    }
  },
  choisirVue: (vue) => set({ vue }),
  basculerGrille: () => set({ grille: !get().grille }),
  setGlisse: (glisse, raccord = null) => set({ glisse, raccordEnCours: raccord }),
  setRaccord: (raccord) => set({ raccordEnCours: raccord }),
  basculerAide: () => set({ aideOuverte: !get().aideOuverte }),
  basculerAideCasque: () => set({ aideCasque: !get().aideCasque }),
  majAideCasque: (aideCasque) => set({ aideCasque }),
  ouvrirFenetre: (fenetre) => set({ fenetre }),
  ouvrirPartage: (lien) => set({ fenetre: 'partage', lienPartage: lien }),
  fermerFenetre: () => set({ fenetre: null }),
  afficherMessage: (texte, type = 'info') => {
    clearTimeout(minuterieMessage)
    set({ message: { texte, type } })
    minuterieMessage = setTimeout(() => set({ message: null }), 4000)
  },
  majSimulation: (partiel) => set({ simulation: { ...get().simulation, ...partiel } }),
}))

// Accès pour les tests de bout en bout (développement seulement).
if (import.meta.env.DEV && typeof window !== 'undefined')
  (window as unknown as { __ui?: unknown }).__ui = useInterface
