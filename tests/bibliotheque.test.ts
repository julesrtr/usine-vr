import { describe, expect, it } from 'vitest'
import { Bibliotheque, type Stockage } from '../src/etat/bibliotheque'
import { codeDansAdresse, decoderPlan, encoderPlan, lienDePartage } from '../src/etat/partage'
import { exporterPlan, planExemple } from '../src/etat/plan'

function stockageMemoire(
  initial: Record<string, string> = {},
): Stockage & { table: Map<string, string> } {
  const table = new Map(Object.entries(initial))
  return {
    table,
    getItem: (k) => table.get(k) ?? null,
    setItem: (k, v) => void table.set(k, v),
    removeItem: (k) => void table.delete(k),
  }
}

let tic = 0
const horloge = () => new Date(Date.UTC(2026, 11, 15, 12, 0, tic++))

describe('bibliothèque de plans', () => {
  it('garde des plans séparés par équipe et retient le plan courant', () => {
    const s = stockageMemoire()
    const b = new Bibliotheque(s, horloge)
    const a = b.creer('Équipe 3', planExemple())
    const c = b.creer('Équipe 7', [])
    expect(b.courant).toBe(c)
    b.ouvrir(a)
    // Relecture depuis le stockage, comme au rechargement de la page.
    const relue = new Bibliotheque(s, horloge)
    expect(relue.courant).toBe(a)
    expect(relue.lirePlan(a)?.convoyeurs).toHaveLength(5)
    expect(relue.lirePlan(c)?.convoyeurs).toHaveLength(0)
    expect(relue.lister().map((p) => p.nom)).toEqual(['Équipe 7', 'Équipe 3'])
  })

  it('l’enregistrement d’une équipe ne touche pas le plan d’une autre', () => {
    const b = new Bibliotheque(stockageMemoire(), horloge)
    const a = b.creer('A', planExemple())
    const c = b.creer('C', planExemple())
    b.enregistrer(c, [])
    expect(b.lirePlan(a)?.convoyeurs).toHaveLength(5)
    expect(b.lister()[0]?.id).toBe(c) // le plus récent en premier
  })

  it('évite les noms en double et nettoie les noms', () => {
    const b = new Bibliotheque(stockageMemoire(), horloge)
    b.creer('  Ligne   A ', [])
    const id = b.creer('Ligne A', [])
    expect(b.lirePlan(id)?.nom).toBe('Ligne A 2')
    b.renommer(id, '   ')
    expect(b.lirePlan(id)?.nom).toBe('Plan sans nom')
  })

  it('reprend l’ancienne sauvegarde unique', () => {
    const s = stockageMemoire({ 'usine-vr:plan': exporterPlan(planExemple()) })
    const b = new Bibliotheque(s, horloge)
    expect(b.lister()).toHaveLength(1)
    expect(b.lirePlan(b.courant!)?.nom).toBe('Mon plan')
  })

  it('reste utilisable sans stockage ou avec un stockage abîmé', () => {
    expect(new Bibliotheque(null).lister()).toEqual([])
    const b = new Bibliotheque(stockageMemoire({ 'usine-vr:plans': '{pas du json' }))
    expect(b.lister()).toEqual([])
    b.supprimer('inconnu')
  })
})

describe('lien de partage', () => {
  it('encode puis décode le plan sans perte (au dixième de millimètre près)', async () => {
    const plan = planExemple()
    const code = await encoderPlan('Équipe 3 — ligne A', plan)
    const r = await decoderPlan(code)
    expect(r.nom).toBe('Équipe 3 — ligne A')
    expect(r.convoyeurs).toHaveLength(plan.length)
    r.convoyeurs.forEach((c, i) => {
      expect(c.x).toBeCloseTo(plan[i]!.x, 3)
      expect(c.rotation).toBeCloseTo(plan[i]!.rotation, 5)
      expect(c.nom).toBe(plan[i]!.nom)
    })
  })

  it('produit un lien court et sans caractère spécial', async () => {
    const code = await encoderPlan('Exemple', planExemple())
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(code.length).toBeLessThan(1500)
  })

  it('refuse un lien abîmé avec un message clair', async () => {
    const code = await encoderPlan('Exemple', planExemple())
    await expect(decoderPlan(code.slice(0, 40))).rejects.toThrow(/incomplet ou abîmé/)
  })

  it('construit et relit l’adresse de partage', async () => {
    const code = await encoderPlan('X', [])
    const lien = lienDePartage('https://julesrtr.github.io/usine-vr/?exemple#ancien', code)
    expect(lien).toBe(`https://julesrtr.github.io/usine-vr/#plan=${code}`)
    expect(codeDansAdresse(new URL(lien).hash)).toBe(code)
    expect(codeDansAdresse('#autre')).toBeNull()
  })
})
