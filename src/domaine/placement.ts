import {
  entree,
  entreePourSortie,
  empreinte,
  sortie,
  type Convoyeur,
  type Point,
  type Pose,
} from './convoyeur'

/** Ramène un angle dans ]−π, π]. */
export function normaliserAngle(a: number): number {
  const t = (a + Math.PI) % (2 * Math.PI)
  return (t < 0 ? t + 2 * Math.PI : t) - Math.PI
}

export const arrondirAuPas = (v: number, pas: number): number =>
  pas > 0 ? Math.round(v / pas) * pas : v

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

export type ReglagesAimantation = {
  /** Distance (m) sous laquelle deux extrémités s'emboîtent. */
  distance: number
  /** Écart de cap toléré (rad) pour emboîter. */
  angle: number
  /** Pas de la grille (m) quand rien ne s'emboîte. */
  grille: number
}

export type Raccord = { avec: string; extremite: 'entree' | 'sortie' }

export type ResultatAimantation = { pose: Pose; raccord: Raccord | null }

/**
 * Propose la pose d'entrée finale d'un convoyeur qu'on déplace :
 * 1. si son entrée arrive près de la sortie d'un autre (ou sa sortie près de l'entrée
 *    d'un autre), avec un cap proche, on l'emboîte exactement ;
 * 2. sinon, on aligne l'entrée sur la grille.
 */
export function aimanter(
  c: Convoyeur,
  voulue: Pose,
  autres: readonly Convoyeur[],
  r: ReglagesAimantation,
): ResultatAimantation {
  const essai = { ...c, x: voulue.x, z: voulue.z, rotation: voulue.cap }
  const monEntree = entree(essai)
  const maSortie = sortie(essai)

  let meilleur: (ResultatAimantation & { d: number }) | null = null
  const proposer = (d: number, pose: Pose, raccord: Raccord) => {
    if (d <= r.distance && (!meilleur || d < meilleur.d)) meilleur = { pose, raccord, d }
  }

  for (const autre of autres) {
    if (autre.id === c.id) continue
    const saSortie = sortie(autre)
    if (Math.abs(normaliserAngle(saSortie.cap - monEntree.cap)) <= r.angle) {
      proposer(distance(monEntree, saSortie), saSortie, { avec: autre.id, extremite: 'entree' })
    }
    const sonEntree = entree(autre)
    if (Math.abs(normaliserAngle(sonEntree.cap - maSortie.cap)) <= r.angle) {
      proposer(distance(maSortie, sonEntree), entreePourSortie(essai, sonEntree), {
        avec: autre.id,
        extremite: 'sortie',
      })
    }
  }

  if (meilleur) {
    const { pose, raccord } = meilleur
    return { pose, raccord }
  }
  return {
    pose: {
      x: arrondirAuPas(voulue.x, r.grille),
      z: arrondirAuPas(voulue.z, r.grille),
      cap: voulue.cap,
    },
    raccord: null,
  }
}

/** Tolérances pour considérer deux extrémités comme reliées. */
const TOLERANCE_RACCORD = { distance: 0.01, angle: (2 * Math.PI) / 180 }

/**
 * Graphe du flux : pour chaque convoyeur, le convoyeur qui reçoit ses boîtes (ou null).
 * Une sortie est reliée à une entrée si elles coïncident (1 cm, 2°).
 */
export function suivants(convoyeurs: readonly Convoyeur[]): Map<string, string | null> {
  const resultat = new Map<string, string | null>()
  for (const c of convoyeurs) {
    const s = sortie(c)
    const suivant = convoyeurs.find((autre) => {
      if (autre.id === c.id) return false
      const e = entree(autre)
      return (
        distance(s, e) <= TOLERANCE_RACCORD.distance &&
        Math.abs(normaliserAngle(e.cap - s.cap)) <= TOLERANCE_RACCORD.angle
      )
    })
    resultat.set(c.id, suivant?.id ?? null)
  }
  return resultat
}

/** Convoyeurs dont l'entrée ne reçoit rien : c'est là que les boîtes arrivent. */
export function debutsDeLigne(convoyeurs: readonly Convoyeur[]): Convoyeur[] {
  const recus = new Set([...suivants(convoyeurs).values()].filter((v): v is string => !!v))
  return convoyeurs.filter((c) => !recus.has(c.id))
}

// --- Chevauchements (test des axes séparateurs sur des polygones convexes) ---

function projeter(poly: Point[], axe: Point): [number, number] {
  let min = Infinity
  let max = -Infinity
  for (const p of poly) {
    const v = p.x * axe.x + p.z * axe.z
    min = Math.min(min, v)
    max = Math.max(max, v)
  }
  return [min, max]
}

export function polygonesSeCoupent(a: Point[], b: Point[]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i]
      const p2 = poly[(i + 1) % poly.length]
      if (!p1 || !p2) continue
      const axe = { x: p1.z - p2.z, z: p2.x - p1.x }
      const [aMin, aMax] = projeter(a, axe)
      const [bMin, bMax] = projeter(b, axe)
      if (aMax <= bMin || bMax <= aMin) return false
    }
  }
  return true
}

/** Marge négative : deux convoyeurs bout à bout ne sont pas comptés comme en conflit. */
const MARGE_CONTACT = -0.005

/** Paires de convoyeurs qui se chevauchent au sol. */
export function chevauchements(convoyeurs: readonly Convoyeur[]): Array<[string, string]> {
  const paires: Array<[string, string]> = []
  const formes = convoyeurs.map((c) => ({ id: c.id, quads: empreinte(c, MARGE_CONTACT) }))
  for (let i = 0; i < formes.length; i++) {
    for (let j = i + 1; j < formes.length; j++) {
      const a = formes[i]
      const b = formes[j]
      if (!a || !b) continue
      // Deux convoyeurs reliés bout à bout partagent un bord : ce n'est pas un conflit.
      const touche = a.quads.some((qa) => b.quads.some((qb) => polygonesSeCoupent(qa, qb)))
      if (touche && !sontRelies(convoyeurs[i], convoyeurs[j])) paires.push([a.id, b.id])
    }
  }
  return paires
}

function sontRelies(a?: Convoyeur, b?: Convoyeur): boolean {
  if (!a || !b) return false
  const proches = (p: Point, q: Point) => distance(p, q) <= TOLERANCE_RACCORD.distance
  return proches(sortie(a), entree(b)) || proches(sortie(b), entree(a))
}
