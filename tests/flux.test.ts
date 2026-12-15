import { describe, expect, it } from 'vitest'
import {
  avancer,
  capacite,
  etatInitial,
  indicateurs,
  type ParametresFlux,
} from '../src/simulation/flux'
import { convoyeurTest } from './fabrique'

const P: ParametresFlux = { intervalleArrivee: 40, longueurBoite: 0.4675, ecart: 0.05 }

describe('simulation du flux', () => {
  it('une boîte parcourt 3 m à 0,2 m/s en 15 s, puis sort', () => {
    const c = convoyeurTest({ longueur: 3, vitesse: 0.2 })
    let e = avancer(etatInitial(), [c], 14.9, P)
    expect(e.sorties).toBe(0)
    expect(e.boites[0]?.s).toBeCloseTo(2.98, 1)
    e = avancer(e, [c], 0.2, P)
    expect(e.sorties).toBe(1)
  })

  it('arrivées toutes les 40 s : 3 sorties après 100 s (à 15, 55 et 95 s)', () => {
    const c = convoyeurTest({ longueur: 3, vitesse: 0.2 })
    const e = avancer(etatInitial(), [c], 100, P)
    expect(e.creees).toBe(3)
    expect(e.sorties).toBe(3)
  })

  it('passe d’un convoyeur à l’autre quand ils sont reliés', () => {
    const a = convoyeurTest({ id: 'a', longueur: 2, vitesse: 0.2 })
    const b = convoyeurTest({ id: 'b', longueur: 2, vitesse: 0.4, x: 2 })
    let e = avancer(etatInitial(), [a, b], 11, P)
    expect(e.boites[0]?.convoyeur).toBe('b')
    // 10 s sur a, puis 5 s sur b (2 m à 0,4 m/s) : sortie à 15 s.
    e = avancer(e, [a, b], 4.1, P)
    expect(e.sorties).toBe(1)
  })

  it('accumule et refuse des arrivées quand le convoyeur est trop lent', () => {
    const lent = convoyeurTest({ longueur: 3, vitesse: 0.05 })
    const rapide: ParametresFlux = { ...P, intervalleArrivee: 5 }
    const e = avancer(etatInitial(), [lent], 200, rapide)
    // Capacité : 0,05 / 0,5175 ≈ 0,097 boîte/s, soit une boîte toutes les ≈ 10,35 s.
    expect(e.refusees).toBeGreaterThan(15)
    const i = indicateurs(e)
    expect(i.debitParHeure).toBeLessThanOrEqual(capacite(lent, P) * 3600 + 1)
  })

  it('les boîtes gardent toujours l’écart minimal', () => {
    const lent = convoyeurTest({ id: 'a', longueur: 3, vitesse: 0.3 })
    const bouchon = convoyeurTest({ id: 'b', longueur: 2, vitesse: 0.02, x: 3 })
    const e = avancer(etatInitial(), [lent, bouchon], 300, { ...P, intervalleArrivee: 3 })
    for (const id of ['a', 'b']) {
      const s = e.boites
        .filter((b) => b.convoyeur === id)
        .map((b) => b.s)
        .sort((x, y) => x - y)
      for (let i = 1; i < s.length; i++) {
        expect((s[i] ?? 0) - (s[i - 1] ?? 0)).toBeGreaterThanOrEqual(0.5175 - 1e-6)
      }
    }
    expect(indicateurs(e).bloquees).toBeGreaterThan(0)
  })

  it('oublie les boîtes d’un convoyeur supprimé', () => {
    const c = convoyeurTest({ id: 'a' })
    const e = avancer(etatInitial(), [c], 1, P)
    expect(e.boites).toHaveLength(1)
    expect(avancer(e, [], 0.1, P).boites).toHaveLength(0)
  })
})
