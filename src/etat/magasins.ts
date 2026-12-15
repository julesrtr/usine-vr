import { config, enMetres } from '../config'
import type { Convoyeur } from '../domaine/convoyeur'
import type { ReglagesAimantation } from '../domaine/placement'
import { etatInitial, indicateurs, type EtatFlux, type ParametresFlux } from '../simulation/flux'
import { create } from 'zustand'
import { creerMagasinPlan, exporterPlan, importerPlan, planExemple } from './plan'
import type { Lot } from './interface'

const CLE_SAUVEGARDE = 'usine-vr:plan'

/** Plan enregistré dans ce navigateur, s'il existe et s'il est valide. */
function chargerSauvegarde(): Convoyeur[] | null {
  try {
    const texte = localStorage.getItem(CLE_SAUVEGARDE)
    return texte ? importerPlan(texte) : null
  } catch {
    return null
  }
}

/** Plan unique de l'application. ?exemple force le plan d'exemple (tests, démo). */
const forcerExemple =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('exemple')
export const magasinPlan = creerMagasinPlan(
  (!forcerExemple && chargerSauvegarde()) || planExemple(),
)

// Sauvegarde automatique dans le navigateur (silencieuse si indisponible).
magasinPlan.subscribe((etat, precedent) => {
  if (etat.convoyeurs === precedent.convoyeurs) return
  try {
    localStorage.setItem(CLE_SAUVEGARDE, exporterPlan(etat.convoyeurs))
  } catch {
    /* navigation privée ou quota : on ignore */
  }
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
