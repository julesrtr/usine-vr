import type { Parametre, Unite } from './schema'

/**
 * Le code travaille en unités SI (m, s, kg). Les fichiers YAML gardent
 * l'unité de la source (souvent des cm dans le rapport) pour rester
 * faciles à vérifier ; on convertit ici, au seul endroit prévu pour ça.
 */

const VERS_METRES: Partial<Record<Unite, number>> = {
  m: 1,
  cm: 0.01,
  mm: 0.001,
  po: 0.0254,
}

const VERS_SECONDES: Partial<Record<Unite, number>> = {
  s: 1,
  min: 60,
  h: 3600,
  // 1 TMU = 0,00001 h = 0,036 s (définition MOST / MTM)
  TMU: 0.036,
}

export class ErreurUnite extends Error {}

function convertir(p: Parametre, table: Partial<Record<Unite, number>>, cible: string): number {
  const facteur = table[p.unite]
  if (facteur === undefined) {
    throw new ErreurUnite(`Impossible de convertir « ${p.unite} » en ${cible}.`)
  }
  return p.valeur * facteur
}

export const enMetres = (p: Parametre): number => convertir(p, VERS_METRES, 'mètres')
export const enSecondes = (p: Parametre): number => convertir(p, VERS_SECONDES, 'secondes')

export function enMetresParSeconde(p: Parametre): number {
  if (p.unite !== 'm/s') throw new ErreurUnite(`« ${p.unite} » n'est pas une vitesse en m/s.`)
  return p.valeur
}

/** Pour les grandeurs sans conversion (kg, jours, personnes…). */
export function brut(p: Parametre, unite: Unite): number {
  if (p.unite !== unite) throw new ErreurUnite(`Unité attendue « ${unite} », reçue « ${p.unite} ».`)
  return p.valeur
}
