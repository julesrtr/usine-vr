import { describe, expect, it } from 'vitest'
import {
  entree,
  entreePourSortie,
  longueurTrajet,
  poseSurTrajet,
  sortie,
} from '../src/domaine/convoyeur'
import {
  aimanter,
  chevauchements,
  debutsDeLigne,
  normaliserAngle,
  suivants,
  type ReglagesAimantation,
} from '../src/domaine/placement'
import { convoyeurTest } from './fabrique'

const REGLAGES: ReglagesAimantation = { distance: 0.4, angle: Math.PI / 6, grille: 0.1 }
const proche = (a: number, b: number) => expect(a).toBeCloseTo(b, 6)

describe('géométrie d’un convoyeur droit', () => {
  it('sort à la longueur voulue dans le sens du transport', () => {
    const s = sortie(convoyeurTest({ longueur: 3 }))
    proche(s.x, 3)
    proche(s.z, 0)
    proche(s.cap, 0)
  })

  it('cap de 90° : le transport part vers −z (à gauche de +x)', () => {
    const s = sortie(convoyeurTest({ rotation: Math.PI / 2, longueur: 2 }))
    proche(s.x, 0)
    proche(s.z, -2)
  })
})

describe('géométrie d’une courbe', () => {
  const courbe = convoyeurTest({ forme: 'courbe', rayon: 0.7, largeur: 0.6, angle: Math.PI / 2 })

  it('longueur du trajet = rayon de l’axe × angle', () => {
    proche(longueurTrajet(courbe), 1.0 * (Math.PI / 2))
  })

  it('une courbe à gauche de 90° tourne le cap de +90°', () => {
    const s = sortie(courbe)
    proche(s.cap, Math.PI / 2)
    proche(s.x, 1) // rayon de l’axe
    proche(s.z, -1)
  })

  it('une courbe à droite est symétrique', () => {
    const s = sortie({ ...courbe, sens: 'droite' })
    proche(s.cap, -Math.PI / 2)
    proche(s.x, 1)
    proche(s.z, 1)
  })

  it('le trajet reste à distance constante du centre', () => {
    for (let i = 0; i <= 10; i++) {
      const p = poseSurTrajet(courbe, (longueurTrajet(courbe) * i) / 10)
      proche(Math.hypot(p.x - 0, p.z + 1), 1)
    }
  })

  it('entreePourSortie est l’inverse de sortie', () => {
    const cible = { x: 4, z: 2, cap: 0.3 }
    const e = entreePourSortie(courbe, cible)
    const s = sortie({ ...courbe, x: e.x, z: e.z, rotation: e.cap })
    proche(s.x, cible.x)
    proche(s.z, cible.z)
    proche(normaliserAngle(s.cap - cible.cap), 0)
  })
})

describe('magnétisme', () => {
  const a = convoyeurTest({ id: 'a', longueur: 3 })

  it('aligne sur la grille quand rien n’est proche', () => {
    const b = convoyeurTest({ id: 'b' })
    const r = aimanter(b, { x: 10.04, z: 5.06, cap: 0 }, [a], REGLAGES)
    expect(r.raccord).toBeNull()
    proche(r.pose.x, 10)
    proche(r.pose.z, 5.1)
  })

  it('emboîte l’entrée sur la sortie d’un autre', () => {
    const b = convoyeurTest({ id: 'b' })
    const r = aimanter(b, { x: 3.2, z: 0.15, cap: 0.1 }, [a], REGLAGES)
    expect(r.raccord).toEqual({ avec: 'a', extremite: 'entree' })
    proche(r.pose.x, 3)
    proche(r.pose.z, 0)
    proche(r.pose.cap, 0)
  })

  it('emboîte la sortie sur l’entrée d’un autre', () => {
    const b = convoyeurTest({ id: 'b', longueur: 2 })
    const r = aimanter(b, { x: -2.2, z: 0.1, cap: 0 }, [a], REGLAGES)
    expect(r.raccord).toEqual({ avec: 'a', extremite: 'sortie' })
    proche(r.pose.x, -2)
    proche(r.pose.z, 0)
  })

  it('n’emboîte pas si les sens sont opposés', () => {
    const b = convoyeurTest({ id: 'b' })
    const r = aimanter(b, { x: 3.1, z: 0, cap: Math.PI }, [a], REGLAGES)
    expect(r.raccord).toBeNull()
  })

  it('emboîte une courbe à la suite d’un droit', () => {
    const courbe = convoyeurTest({ id: 'k', forme: 'courbe' })
    const r = aimanter(courbe, { x: 3.1, z: 0.1, cap: 0 }, [a], REGLAGES)
    expect(r.raccord?.avec).toBe('a')
    proche(r.pose.x, 3)
  })
})

describe('flux et conflits', () => {
  const a = convoyeurTest({ id: 'a', longueur: 3 })
  const b = convoyeurTest({ id: 'b', longueur: 2, x: 3 })
  const isole = convoyeurTest({ id: 'c', x: 0, z: 5 })

  it('relie la sortie de a à l’entrée de b', () => {
    const s = suivants([a, b, isole])
    expect(s.get('a')).toBe('b')
    expect(s.get('b')).toBeNull()
    expect(debutsDeLigne([a, b, isole]).map((c) => c.id)).toEqual(['a', 'c'])
  })

  it('deux convoyeurs reliés bout à bout ne sont pas en conflit', () => {
    expect(chevauchements([a, b])).toEqual([])
  })

  it('détecte deux convoyeurs qui se croisent', () => {
    const croise = convoyeurTest({ id: 'x', x: 1.5, z: 1, rotation: Math.PI / 2 }) // vers −z
    expect(chevauchements([a, croise])).toEqual([['a', 'x']])
  })

  it('deux convoyeurs côte à côte sans contact ne sont pas en conflit', () => {
    const voisin = convoyeurTest({ id: 'v', z: 0.61 })
    expect(chevauchements([a, voisin])).toEqual([])
  })

  it('entrée = pose du convoyeur', () => {
    expect(entree(a)).toEqual({ x: 0, z: 0, cap: 0 })
  })
})
