import { z } from 'zod'

/**
 * Modèle d'un convoyeur, indépendant du rendu. Unités SI (m, m/s, rad).
 *
 * Repère : vue du dessus, plan (x, z), y vers le haut. Un cap (heading) θ donne la
 * direction (cos θ, −sin θ) : θ = 0 vers +x ; θ croissant = virage à gauche.
 * La pose (x, z, rotation) d'un convoyeur est celle de son **entrée** : point d'entrée
 * sur l'axe central et sens du transport.
 */

export const TypeTransport = z.enum(['rouleaux', 'bande'])
export type TypeTransport = z.infer<typeof TypeTransport>

export const Forme = z.enum(['droit', 'courbe'])
export type Forme = z.infer<typeof Forme>

export const SensCourbe = z.enum(['gauche', 'droite'])
export type SensCourbe = z.infer<typeof SensCourbe>

const positif = z.number().finite().positive()

export const Convoyeur = z
  .object({
    id: z.string().min(1),
    nom: z.string().min(1).max(60),
    transport: TypeTransport,
    forme: Forme,
    /** Longueur d'un convoyeur droit (m). */
    longueur: positif,
    /** Largeur utile entre les rives (m). */
    largeur: positif,
    /** Hauteur du plan de transport au-dessus du sol (m). */
    hauteur: positif,
    /** Vitesse de transport (m/s). */
    vitesse: positif,
    /** Rayon intérieur d'une courbe (m). */
    rayon: positif,
    /** Angle d'une courbe (rad). */
    angle: positif,
    sens: SensCourbe,
    x: z.number().finite(),
    z: z.number().finite(),
    rotation: z.number().finite(),
  })
  .strict()
export type Convoyeur = z.infer<typeof Convoyeur>

/** Point de l'axe central, avec le cap du transport à cet endroit. */
export type Pose = { x: number; z: number; cap: number }

export const direction = (cap: number) => ({ x: Math.cos(cap), z: -Math.sin(cap) })
/** Vecteur unitaire vers la gauche du sens de transport. */
export const gauche = (cap: number) => ({ x: -Math.sin(cap), z: -Math.cos(cap) })

/** Rayon de l'axe central d'une courbe. */
export const rayonAxe = (c: Convoyeur) => c.rayon + c.largeur / 2

const signe = (c: Convoyeur) => (c.sens === 'gauche' ? 1 : -1)

/** Longueur parcourue par une boîte du début à la fin du convoyeur (m). */
export function longueurTrajet(c: Convoyeur): number {
  return c.forme === 'droit' ? c.longueur : rayonAxe(c) * c.angle
}

/** Changement de cap entre l'entrée et la sortie (rad, positif = à gauche). */
export function virage(c: Convoyeur): number {
  return c.forme === 'droit' ? 0 : signe(c) * c.angle
}

/**
 * Pose sur l'axe central à la distance `s` de l'entrée, pour une entrée donnée.
 * Fonction de base : tout le reste (rendu, simulation, magnétisme) s'appuie dessus.
 */
export function poseSurTrajetDepuis(c: Convoyeur, entree: Pose, s: number): Pose {
  if (c.forme === 'droit') {
    const d = direction(entree.cap)
    return { x: entree.x + d.x * s, z: entree.z + d.z * s, cap: entree.cap }
  }
  const r = rayonAxe(c)
  const sg = signe(c)
  const lat0 = gauche(entree.cap)
  const centre = { x: entree.x + sg * r * lat0.x, z: entree.z + sg * r * lat0.z }
  const cap = entree.cap + (sg * s) / r
  const lat = gauche(cap)
  return { x: centre.x - sg * r * lat.x, z: centre.z - sg * r * lat.z, cap }
}

export const entree = (c: Convoyeur): Pose => ({ x: c.x, z: c.z, cap: c.rotation })

export const poseSurTrajet = (c: Convoyeur, s: number): Pose => poseSurTrajetDepuis(c, entree(c), s)

export const sortie = (c: Convoyeur): Pose => poseSurTrajet(c, longueurTrajet(c))

/** Pose d'entrée à donner au convoyeur pour que sa sortie tombe sur `cible`. */
export function entreePourSortie(c: Convoyeur, cible: Pose): Pose {
  const cap = cible.cap - virage(c)
  const fin = poseSurTrajetDepuis(c, { x: 0, z: 0, cap }, longueurTrajet(c))
  return { x: cible.x - fin.x, z: cible.z - fin.z, cap }
}

/** Centre géométrique approximatif (milieu du trajet), pour placer étiquettes et menus. */
export const milieu = (c: Convoyeur): Pose => poseSurTrajet(c, longueurTrajet(c) / 2)

export type Point = { x: number; z: number }

/**
 * Empreinte au sol : liste de quadrilatères convexes (un seul pour un droit, un par
 * tronçon de 15° pour une courbe). `marge` agrandit (ou réduit si négative) la largeur.
 */
export function empreinte(c: Convoyeur, marge = 0): Point[][] {
  const demi = c.largeur / 2 + marge
  const L = longueurTrajet(c)
  const troncons = c.forme === 'droit' ? 1 : Math.max(2, Math.ceil(c.angle / (Math.PI / 12)))
  const bords = Array.from({ length: troncons + 1 }, (_, i) => {
    const p = poseSurTrajet(c, (L * i) / troncons)
    const g = gauche(p.cap)
    return {
      g: { x: p.x + g.x * demi, z: p.z + g.z * demi },
      d: { x: p.x - g.x * demi, z: p.z - g.z * demi },
    }
  })
  const quads: Point[][] = []
  for (let i = 0; i < troncons; i++) {
    const a = bords[i]
    const b = bords[i + 1]
    if (a && b) quads.push([a.g, b.g, b.d, a.d])
  }
  return quads
}

/** Boîte englobante (pour les vues et le cadrage). */
export function boiteEnglobante(c: Convoyeur): { min: Point; max: Point } {
  const pts = empreinte(c).flat()
  return {
    min: { x: Math.min(...pts.map((p) => p.x)), z: Math.min(...pts.map((p) => p.z)) },
    max: { x: Math.max(...pts.map((p) => p.x)), z: Math.max(...pts.map((p) => p.z)) },
  }
}
