import { longueurTrajet, type Convoyeur } from '../domaine/convoyeur'
import { debutsDeLigne, suivants } from '../domaine/placement'

/**
 * Simulation du flux de boîtes sur les convoyeurs, indépendante du rendu.
 *
 * - Les boîtes arrivent en début de ligne (convoyeur qui ne reçoit rien) à intervalle fixe.
 * - Elles avancent à la vitesse du convoyeur, passent au suivant s'il y a de la place,
 *   et s'accumulent sinon (écart minimal entre boîtes).
 * - En fin de ligne (sortie reliée à rien), elles quittent le système et sont comptées.
 */

export type Boite = {
  id: number
  convoyeur: string
  /** Position du centre de la boîte le long du trajet (m depuis l'entrée). */
  s: number
  /** Vrai si la boîte n'a pas pu avancer de toute la distance prévue (accumulation). */
  bloquee: boolean
}

export type EtatFlux = {
  temps: number
  boites: Boite[]
  prochainId: number
  prochaineArrivee: number
  creees: number
  sorties: number
  /** Arrivées refusées faute de place en début de ligne (signe d'un goulot). */
  refusees: number
}

export type ParametresFlux = {
  /** Temps entre deux arrivées en début de ligne (s). */
  intervalleArrivee: number
  /** Longueur de la boîte dans le sens du transport (m). */
  longueurBoite: number
  /** Écart minimal entre deux boîtes (m). */
  ecart: number
}

/** Pas de calcul maximal (s) : garde la simulation stable en avance rapide. */
const PAS_MAX = 0.1

export const etatInitial = (): EtatFlux => ({
  temps: 0,
  boites: [],
  prochainId: 1,
  prochaineArrivee: 0,
  creees: 0,
  sorties: 0,
  refusees: 0,
})

/** Débit maximal d'un convoyeur (boîtes/s) : vitesse / (longueur de boîte + écart). */
export const capacite = (c: Convoyeur, p: ParametresFlux): number =>
  c.vitesse / (p.longueurBoite + p.ecart)

/** Avance la simulation de `dt` secondes (simulées). Renvoie un nouvel état. */
export function avancer(
  etatDepart: EtatFlux,
  convoyeurs: readonly Convoyeur[],
  dt: number,
  p: ParametresFlux,
): EtatFlux {
  let etat: EtatFlux = { ...etatDepart, boites: etatDepart.boites.map((b) => ({ ...b })) }
  const parId = new Map(convoyeurs.map((c) => [c.id, c]))
  // On oublie les boîtes de convoyeurs supprimés, et on borne celles des convoyeurs raccourcis.
  etat.boites = etat.boites.filter((b) => parId.has(b.convoyeur))
  for (const b of etat.boites) {
    const c = parId.get(b.convoyeur)
    if (c) b.s = Math.min(b.s, longueurTrajet(c))
  }

  const graphe = suivants(convoyeurs)
  const debuts = debutsDeLigne(convoyeurs)
  let reste = dt
  while (reste > 1e-9) {
    const pas = Math.min(PAS_MAX, reste)
    etat = pasDeCalcul(etat, parId, graphe, debuts, pas, p)
    reste -= pas
  }
  return etat
}

function pasDeCalcul(
  etat: EtatFlux,
  parId: Map<string, Convoyeur>,
  graphe: Map<string, string | null>,
  debuts: Convoyeur[],
  dt: number,
  p: ParametresFlux,
): EtatFlux {
  const pasBoite = p.longueurBoite + p.ecart
  const sortantes = new Set<number>()

  // Position la plus en arrière sur chaque convoyeur (place libre à l'entrée).
  const minS = (id: string) =>
    etat.boites.reduce(
      (m, b) => (b.convoyeur === id && !sortantes.has(b.id) ? Math.min(m, b.s) : m),
      Infinity,
    )

  // On traite les boîtes de l'aval vers l'amont pour libérer la place d'abord.
  const ordre = [...etat.boites].sort((a, b) => b.s - a.s)
  for (const boite of ordre) {
    const c = parId.get(boite.convoyeur)
    if (!c) continue
    const L = longueurTrajet(c)
    const cible = boite.s + c.vitesse * dt
    // Boîte devant sur le même convoyeur ?
    const devant = etat.boites
      .filter((b) => b.convoyeur === c.id && b.s > boite.s && !sortantes.has(b.id))
      .reduce((m, b) => Math.min(m, b.s), Infinity)
    const limite = devant - pasBoite

    if (cible < L || devant !== Infinity) {
      const s = Math.min(cible, limite, L)
      boite.bloquee = s < cible - 1e-9
      boite.s = Math.max(boite.s, s)
      continue
    }
    // La boîte atteint la fin du convoyeur.
    const suivant = graphe.get(c.id) ?? null
    if (suivant === null) {
      sortantes.add(boite.id)
      etat.sorties += 1
      continue
    }
    const surSuivant = cible - L
    if (surSuivant <= minS(suivant) - pasBoite) {
      boite.convoyeur = suivant
      boite.s = surSuivant
      boite.bloquee = false
    } else {
      boite.s = L
      boite.bloquee = true
    }
  }
  etat.boites = etat.boites.filter((b) => !sortantes.has(b.id))

  // Arrivées en début de ligne.
  etat.temps += dt
  while (etat.temps >= etat.prochaineArrivee) {
    for (const c of debuts) {
      if (minS(c.id) >= pasBoite) {
        etat.boites.push({ id: etat.prochainId, convoyeur: c.id, s: 0, bloquee: false })
        etat.prochainId += 1
        etat.creees += 1
      } else {
        etat.refusees += 1
      }
    }
    etat.prochaineArrivee += p.intervalleArrivee
  }
  return etat
}

/** Indicateurs affichés au tableau de bord. */
export function indicateurs(etat: EtatFlux) {
  return {
    debitParHeure: etat.temps > 0 ? (etat.sorties / etat.temps) * 3600 : 0,
    enCours: etat.boites.length,
    bloquees: etat.boites.filter((b) => b.bloquee).length,
    sorties: etat.sorties,
    refusees: etat.refusees,
  }
}
