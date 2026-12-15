import { config, enMetres, plageSI, type Plage } from '../config'
import type { Convoyeur, Forme, TypeTransport } from './convoyeur'

/** Champs numériques réglables d'un convoyeur, reliés à leur plage dans config/convoyeurs.yaml. */
export const CHAMPS_REGLABLES = {
  longueur: 'longueur',
  largeur: 'largeur',
  hauteur: 'hauteurTravail',
  vitesse: 'vitesse',
  rayon: 'rayonCourbe',
  angle: 'angleCourbe',
} as const satisfies Partial<Record<keyof Convoyeur, string>>

export type ChampReglable = keyof typeof CHAMPS_REGLABLES

export const plageDe = (champ: ChampReglable): Plage =>
  config.convoyeurs.plage(CHAMPS_REGLABLES[champ])

/**
 * Ramène une valeur (SI) dans sa plage. Le pas ne sert qu'aux curseurs : une valeur
 * précise (ex. 95,96 cm du rapport) est conservée telle quelle.
 */
export function borner(champ: ChampReglable, valeur: number): number {
  const { min, max } = plageSI(plageDe(champ))
  return Math.min(max, Math.max(min, valeur))
}

export type ModeleCatalogue = {
  cle: string
  titre: string
  description: string
  transport: TypeTransport
  forme: Forme
}

export const CATALOGUE: readonly ModeleCatalogue[] = [
  {
    cle: 'droit-rouleaux',
    titre: 'Convoyeur à rouleaux',
    description: 'Rouleaux motorisés, idéal pour les boîtes en carton.',
    transport: 'rouleaux',
    forme: 'droit',
  },
  {
    cle: 'droit-bande',
    titre: 'Convoyeur à bande',
    description: 'Bande continue, pour les postes d’assemblage.',
    transport: 'bande',
    forme: 'droit',
  },
  {
    cle: 'courbe-rouleaux',
    titre: 'Courbe à rouleaux',
    description: 'Rouleaux coniques, changement de direction.',
    transport: 'rouleaux',
    forme: 'courbe',
  },
  {
    cle: 'courbe-bande',
    titre: 'Courbe à bande',
    description: 'Bande courbe, transfert en douceur.',
    transport: 'bande',
    forme: 'courbe',
  },
]

/** Valeurs par défaut (SI) issues de la configuration. */
export function valeursParDefaut(): Pick<Convoyeur, ChampReglable> {
  const d = (champ: ChampReglable) => plageSI(plageDe(champ)).defaut
  return {
    longueur: d('longueur'),
    largeur: d('largeur'),
    hauteur: d('hauteur'),
    vitesse: d('vitesse'),
    rayon: d('rayon'),
    angle: d('angle'),
  }
}

/** Dimensions de construction (m) utilisées par les modèles 3D. */
export function dimensionsConstruction() {
  const p = (cle: string) => enMetres(config.convoyeurs.p(cle))
  return {
    pasRouleaux: p('pasRouleaux'),
    diametreRouleau: p('diametreRouleau'),
    espacementPiedsMax: p('espacementPiedsMax'),
    hauteurRives: p('hauteurRives'),
    hauteurProfile: p('hauteurProfile'),
    epaisseurProfile: p('epaisseurProfile'),
  }
}
