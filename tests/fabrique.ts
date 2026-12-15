import type { Convoyeur } from '../src/domaine/convoyeur'

/** Convoyeur de test : droit de 3 m à l'origine, orienté vers +x. */
export function convoyeurTest(partiel: Partial<Convoyeur> = {}): Convoyeur {
  return {
    id: 'c1',
    nom: 'Convoyeur test',
    transport: 'rouleaux',
    forme: 'droit',
    longueur: 3,
    largeur: 0.6,
    hauteur: 0.9596,
    vitesse: 0.2,
    rayon: 0.8,
    angle: Math.PI / 2,
    sens: 'gauche',
    x: 0,
    z: 0,
    rotation: 0,
    ...partiel,
  }
}
