import { facteurSI, type Plage, type Statut } from '../config'

export const nombre = (v: number, decimales = 2) =>
  v.toLocaleString('fr-CA', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })

export const entier = (v: number) => Math.round(v).toLocaleString('fr-CA')

export const UNITES_AFFICHEES: Record<string, string> = {
  m: 'm',
  cm: 'cm',
  mm: 'mm',
  'm/s': 'm/s',
  deg: '°',
}

/** Valeur SI → valeur dans l'unité d'affichage de la plage (ex. 0,6 m → 60 cm). */
export const versAffichage = (si: number, p: Plage) => si / facteurSI(p.unite)
export const depuisAffichage = (v: number, p: Plage) => v * facteurSI(p.unite)

/** Nombre de décimales cohérent avec le pas du curseur. */
export const decimalesPour = (pas: number) =>
  pas >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(pas) - 1e-9))

export const LIBELLES_STATUT: Record<Statut, string> = {
  rapport: 'Tiré du rapport',
  norme: 'Norme',
  deduite: 'Déduite',
  a_valider: 'À valider',
  provisoire: 'Provisoire',
}

export function duree(secondes: number): string {
  const h = Math.floor(secondes / 3600)
  const m = Math.floor((secondes % 3600) / 60)
  const s = Math.floor(secondes % 60)
  return `${h} h ${String(m).padStart(2, '0')} min ${String(s).padStart(2, '0')} s`
}
