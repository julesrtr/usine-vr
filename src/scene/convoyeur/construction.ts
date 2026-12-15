import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import {
  gauche,
  longueurTrajet,
  poseSurTrajetDepuis,
  type Convoyeur,
  type Pose,
} from '../../domaine/convoyeur'
import { dimensionsConstruction } from '../../domaine/catalogue'

/**
 * Construction des géométries d'un convoyeur dans son repère local (entrée à l'origine,
 * transport vers +x). Fonctions pures : tout dépend des paramètres du convoyeur et de
 * config/convoyeurs.yaml, rien n'est figé dans le code.
 */

const ORIGINE: Pose = { x: 0, z: 0, cap: 0 }

/** Poses régulières le long du trajet (une tous les 3° dans les courbes). */
export function echantillons(c: Convoyeur): Array<Pose & { s: number }> {
  const L = longueurTrajet(c)
  const n = c.forme === 'droit' ? 1 : Math.max(4, Math.ceil(c.angle / ((3 * Math.PI) / 180)))
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = (L * i) / n
    return { ...poseSurTrajetDepuis(c, ORIGINE, s), s }
  })
}

/**
 * Profilé rectangulaire balayé le long du trajet (châssis, rives, bande, empreinte).
 * `decalage` : distance latérale du centre du profilé à l'axe (positif = à gauche).
 * Coordonnées UV : u en travers, v = distance parcourue / `repetition` (pour animer).
 */
export function balayage(
  poses: Array<Pose & { s: number }>,
  decalage: number,
  demiLargeur: number,
  yBas: number,
  yHaut: number,
  repetition = 1,
): BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const ajouterFace = (coin: (p: Pose & { s: number }, k: 0 | 1) => [number, number, number]) => {
    const base = positions.length / 3
    for (const p of poses) {
      for (const k of [0, 1] as const) {
        positions.push(...coin(p, k))
        uvs.push(k, p.s / repetition)
      }
    }
    for (let i = 0; i < poses.length - 1; i++) {
      const a = base + i * 2
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const point = (p: Pose, lat: number, y: number): [number, number, number] => {
    const g = gauche(p.cap)
    return [p.x + g.x * (decalage + lat), y, p.z + g.z * (decalage + lat)]
  }
  const d = demiLargeur
  ajouterFace((p, k) => point(p, k ? d : -d, yHaut)) // dessus
  ajouterFace((p, k) => point(p, k ? -d : d, yBas)) // dessous
  ajouterFace((p, k) => point(p, d, k ? yBas : yHaut)) // côté gauche
  ajouterFace((p, k) => point(p, -d, k ? yHaut : yBas)) // côté droit

  // Bouchons aux deux extrémités.
  const premiere = poses[0]
  const derniere = poses.at(-1)
  for (const [p, sens] of [
    [premiere, 1],
    [derniere, -1],
  ] as const) {
    if (!p) continue
    const base = positions.length / 3
    for (const [lat, y] of [
      [-d, yBas],
      [d, yBas],
      [d, yHaut],
      [-d, yHaut],
    ] as const) {
      positions.push(...point(p, lat, y))
      uvs.push(0, 0)
    }
    if (sens === 1) indices.push(base, base + 2, base + 1, base, base + 3, base + 2)
    else indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/** Matrice pour une pièce posée sur le trajet (repère local du convoyeur). */
function matrice(p: Pose, lat: number, y: number, rotation: Quaternion, echelle: Vector3) {
  const g = gauche(p.cap)
  return new Matrix4().compose(new Vector3(p.x + g.x * lat, y, p.z + g.z * lat), rotation, echelle)
}

const AXE_Y = new Vector3(0, 1, 0)
const AXE_X = new Vector3(1, 0, 0)
const capQ = (cap: number) => new Quaternion().setFromAxisAngle(AXE_Y, cap)
/** Cylindre (axe Y par défaut) couché en travers du trajet. */
const enTravers = (cap: number) =>
  capQ(cap).multiply(new Quaternion().setFromAxisAngle(AXE_X, Math.PI / 2))

export type PiecesConvoyeur = ReturnType<typeof construirePieces>

export function construirePieces(c: Convoyeur) {
  const d = dimensionsConstruction()
  const poses = echantillons(c)
  const L = longueurTrajet(c)
  const h = c.hauteur
  const e = d.epaisseurProfile
  const latProfil = c.largeur / 2 + e / 2
  const rRouleau = d.diametreRouleau / 2

  // Châssis : deux profilés latéraux, dessus un peu au-dessus du plan de transport.
  const hautChassis = h + 0.015
  const basChassis = h - d.hauteurProfile
  const profils = [latProfil, -latProfil].map((lat) =>
    balayage(poses, lat, e / 2, basChassis, hautChassis),
  )

  // Rives de guidage (rail fin au-dessus du plan de transport).
  const yRive = h + d.hauteurRives
  const rives = [c.largeur / 2 + 0.01, -(c.largeur / 2 + 0.01)].map((lat) =>
    balayage(poses, lat, 0.008, yRive - 0.025, yRive),
  )

  // Bande : dalle mince, UV répétées tous les 25 cm (texture animée).
  const bande =
    c.transport === 'bande' ? balayage(poses, 0, c.largeur / 2, h - 0.012, h, 0.25) : null
  // Lit sous la bande (tôle) pour qu'on ne voie pas au travers.
  const lit =
    c.transport === 'bande'
      ? balayage(poses, 0, c.largeur / 2, basChassis + 0.02, basChassis + 0.025)
      : null

  // Rouleaux au pas de la configuration.
  const rouleaux: Matrix4[] = []
  if (c.transport === 'rouleaux') {
    const n = Math.max(1, Math.floor(L / d.pasRouleaux))
    const marge = (L - (n - 1) * d.pasRouleaux) / 2
    for (let i = 0; i < n; i++) {
      const p = poseSurTrajetDepuis(c, ORIGINE, marge + i * d.pasRouleaux)
      rouleaux.push(
        matrice(p, 0, h - rRouleau, enTravers(p.cap), new Vector3(1, c.largeur + 0.02, 1)),
      )
    }
  } else {
    // Tambours aux extrémités de la bande.
    for (const s of [0.04, L - 0.04]) {
      const p = poseSurTrajetDepuis(c, ORIGINE, s)
      rouleaux.push(
        matrice(p, 0, h - 0.05, enTravers(p.cap), new Vector3(1.6, c.largeur + 0.02, 1.6)),
      )
    }
  }

  // Pieds : paires de poteaux, espacés d'au plus `espacementPiedsMax`.
  const hPied = basChassis
  const stations: number[] = []
  if (L < 0.6) stations.push(L / 2)
  else {
    const n = Math.max(2, Math.ceil((L - 0.3) / d.espacementPiedsMax) + 1)
    for (let i = 0; i < n; i++) stations.push(0.15 + ((L - 0.3) * i) / (n - 1))
  }
  const pieds: Matrix4[] = []
  const semelles: Matrix4[] = []
  const traverses: Matrix4[] = []
  const supportsRives: Matrix4[] = []
  for (const s of stations) {
    const p = poseSurTrajetDepuis(c, ORIGINE, s)
    const q = capQ(p.cap)
    for (const lat of [latProfil, -latProfil]) {
      pieds.push(matrice(p, lat, hPied / 2, q, new Vector3(0.05, hPied, 0.05)))
      semelles.push(matrice(p, lat, 0.006, q, new Vector3(0.13, 0.012, 0.13)))
      supportsRives.push(
        matrice(
          p,
          lat * 0.985,
          (hautChassis + yRive) / 2,
          q,
          new Vector3(0.012, yRive - hautChassis, 0.03),
        ),
      )
    }
    traverses.push(
      matrice(p, 0, Math.min(0.25, hPied * 0.35), q, new Vector3(0.04, 0.04, c.largeur + e)),
    )
    traverses.push(matrice(p, 0, basChassis + 0.01, q, new Vector3(0.04, 0.03, c.largeur + e)))
  }

  // Motorisation à la sortie, côté droit ; arrêt d'urgence à l'entrée, côté droit.
  const pMoteur = poseSurTrajetDepuis(c, ORIGINE, Math.max(0, L - 0.25))
  const moteur = {
    corps: matrice(
      pMoteur,
      -(latProfil + 0.12),
      basChassis - 0.02,
      enTravers(pMoteur.cap),
      new Vector3(1, 1, 1),
    ),
    reducteur: matrice(
      pMoteur,
      -(latProfil + 0.05),
      basChassis + 0.02,
      capQ(pMoteur.cap),
      new Vector3(1, 1, 1),
    ),
  }
  const pArret = poseSurTrajetDepuis(c, ORIGINE, Math.min(0.35, L / 2))
  const arretUrgence = matrice(
    pArret,
    -(latProfil + e / 2 + 0.04),
    h - 0.04,
    capQ(pArret.cap),
    new Vector3(1, 1, 1),
  )

  // Flèches de sens peintes sur le profilé droit.
  const fleches = (L > 2.5 ? [0.25, 0.5, 0.75] : [0.5]).map((f) => {
    const p = poseSurTrajetDepuis(c, ORIGINE, L * f)
    return matrice(p, -latProfil, hautChassis + 0.001, capQ(p.cap), new Vector3(1, 1, 1))
  })

  // Empreinte au sol (sélection, conflit, aperçu).
  const empreinteSol = balayage(poses, 0, c.largeur / 2 + e + 0.12, 0.004, 0.006)

  return {
    profils,
    rives,
    bande,
    lit,
    rouleaux,
    rRouleau,
    pieds,
    semelles,
    traverses,
    supportsRives,
    moteur,
    arretUrgence,
    fleches,
    empreinteSol,
    entree: ORIGINE,
    sortie: poseSurTrajetDepuis(c, ORIGINE, L),
  }
}
