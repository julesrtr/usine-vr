import { config, enMetres } from '../config'
import type { Convoyeur } from '../domaine/convoyeur'
import type { ReglagesAimantation } from '../domaine/placement'
import { etatInitial, indicateurs, type EtatFlux, type ParametresFlux } from '../simulation/flux'
import { create } from 'zustand'
import { Bibliotheque, type ResumePlan, type Stockage } from './bibliotheque'
import { creerMagasinPlan, planExemple } from './plan'
import type { Lot } from './interface'

function stockageNavigateur(): Stockage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null // navigation privée stricte : l'éditeur marche, sans sauvegarde
  }
}

/** Plans enregistrés dans ce navigateur (un par équipe, par exemple). */
export const bibliotheque = new Bibliotheque(stockageNavigateur())

/** Plan ouvert au démarrage : le plan courant, sinon la ligne d'exemple. ?exemple force l'exemple. */
function planDeDepart(): Convoyeur[] {
  const forcerExemple =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('exemple')
  const id = bibliotheque.courant
  const courant = id ? bibliotheque.lirePlan(id) : null
  if (courant && !forcerExemple) return courant.convoyeurs
  const exemple = planExemple()
  bibliotheque.creer('Ligne d’exemple', exemple)
  return exemple
}

export const magasinPlan = creerMagasinPlan(planDeDepart())

// Accès pour les tests de bout en bout (développement seulement).
if (import.meta.env.DEV && typeof window !== 'undefined')
  (window as unknown as { __plan?: unknown }).__plan = magasinPlan.getState

type EtatPlans = { courant: string | null; nom: string; liste: ResumePlan[] }

/** Vue de la bibliothèque pour l'interface (nom du plan ouvert, liste des plans). */
export const usePlans = create<EtatPlans>()(() => lirePlans())

function lirePlans(): EtatPlans {
  const courant = bibliotheque.courant
  return {
    courant,
    nom: (courant && bibliotheque.lirePlan(courant)?.nom) || 'Plan sans nom',
    liste: bibliotheque.lister(),
  }
}

export const rafraichirPlans = () => usePlans.setState(lirePlans())

// Sauvegarde automatique du plan ouvert dans la bibliothèque.
magasinPlan.subscribe((etat, precedent) => {
  if (etat.convoyeurs === precedent.convoyeurs) return
  const id = bibliotheque.courant
  if (id) bibliotheque.enregistrer(id, etat.convoyeurs)
  else bibliotheque.creer('Mon plan', etat.convoyeurs)
  rafraichirPlans()
})

export function reglagesAimantation(): ReglagesAimantation {
  const i = config.interface
  const deg = (cle: string) => (i.p(cle).valeur * Math.PI) / 180
  return {
    distance: enMetres(i.p('distanceAimantation')),
    angle: deg('angleAimantation'),
    grille: enMetres(i.p('pasGrille')),
  }
}

export function parametresFlux(lot: Lot, intervalleArrivee: number): ParametresFlux {
  return {
    intervalleArrivee,
    longueurBoite: enMetres(config.produits.p(`boite${lot}Longueur`)),
    ecart: enMetres(config.convoyeurs.p('ecartMinBoites')),
  }
}

/**
 * État courant de la simulation. Il change à chaque image : on le garde hors de React
 * (pas de re-rendu), et on publie les indicateurs quelques fois par seconde.
 */
export const simulationCourante: { etat: EtatFlux } = { etat: etatInitial() }

type Indicateurs = ReturnType<typeof indicateurs> & { temps: number }
export const useIndicateurs = create<Indicateurs>()(() => ({
  ...indicateurs(etatInitial()),
  temps: 0,
}))

export function publierIndicateurs() {
  const e = simulationCourante.etat
  useIndicateurs.setState({ ...indicateurs(e), temps: e.temps })
}

export function reinitialiserSimulation() {
  simulationCourante.etat = etatInitial()
  publierIndicateurs()
}
