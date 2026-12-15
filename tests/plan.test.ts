import { describe, expect, it } from 'vitest'
import { CATALOGUE, borner } from '../src/domaine/catalogue'
import { sortie } from '../src/domaine/convoyeur'
import { chevauchements, suivants } from '../src/domaine/placement'
import {
  ErreurFichierPlan,
  creerMagasinPlan,
  exporterPlan,
  importerPlan,
  planExemple,
} from '../src/etat/plan'

const rouleaux = CATALOGUE[0]!
const ORIGINE = { x: 0, z: 0, cap: 0 }

describe('édition du plan', () => {
  it('ajoute un convoyeur avec les valeurs par défaut de la configuration', () => {
    const m = creerMagasinPlan()
    const id = m.getState().ajouter(rouleaux, ORIGINE)
    const c = m.getState().convoyeurs[0]
    expect(c?.id).toBe(id)
    expect(c?.longueur).toBeCloseTo(3)
    expect(c?.largeur).toBeCloseTo(0.6)
    expect(c?.hauteur).toBeCloseTo(0.9596)
    expect(c?.nom).toBe('Convoyeur à rouleaux 1')
    expect(m.getState().selection).toBe(id)
  })

  it('borne les valeurs aux plages de la configuration', () => {
    const m = creerMagasinPlan()
    const id = m.getState().ajouter(rouleaux, ORIGINE)
    m.getState().modifier(id, { longueur: 999, vitesse: -1, hauteur: 0.9596 })
    const c = m.getState().convoyeurs[0]
    expect(c?.longueur).toBe(15)
    expect(c?.vitesse).toBeCloseTo(0.05)
    expect(c?.hauteur).toBe(0.9596) // valeur précise du rapport conservée
    expect(borner('angle', 10)).toBeCloseTo(Math.PI) // 180° au maximum
  })

  it('annule et rétablit', () => {
    const m = creerMagasinPlan()
    const id = m.getState().ajouter(rouleaux, ORIGINE)
    m.getState().modifier(id, { longueur: 5 })
    m.getState().annuler()
    expect(m.getState().convoyeurs[0]?.longueur).toBeCloseTo(3)
    m.getState().annuler()
    expect(m.getState().convoyeurs).toHaveLength(0)
    m.getState().retablir()
    m.getState().retablir()
    expect(m.getState().convoyeurs[0]?.longueur).toBeCloseTo(5)
  })

  it('regroupe les mouvements d’un curseur en une seule étape d’annulation', () => {
    const m = creerMagasinPlan()
    const id = m.getState().ajouter(rouleaux, ORIGINE)
    for (const L of [3.5, 4, 4.5, 5]) m.getState().modifier(id, { longueur: L }, 'longueur')
    m.getState().annuler()
    expect(m.getState().convoyeurs[0]?.longueur).toBeCloseTo(3)
  })

  it('un geste de glisser est annulé en une fois', () => {
    const m = creerMagasinPlan()
    const id = m.getState().ajouter(rouleaux, ORIGINE)
    m.getState().debutGeste()
    for (let i = 1; i <= 10; i++) m.getState().placer(id, { x: i, z: 0, cap: 0 })
    expect(m.getState().convoyeurs[0]?.x).toBe(10)
    m.getState().annuler()
    expect(m.getState().convoyeurs[0]?.x).toBe(0)
  })

  it('duplique à côté sans chevauchement, puis supprime', () => {
    const m = creerMagasinPlan()
    const id = m.getState().ajouter(rouleaux, ORIGINE)
    const copie = m.getState().dupliquer(id)
    expect(copie).not.toBeNull()
    expect(chevauchements(m.getState().convoyeurs)).toEqual([])
    m.getState().supprimer(id)
    expect(m.getState().convoyeurs.map((c) => c.id)).toEqual([copie])
  })
})

describe('fichier de plan', () => {
  it('exporte puis réimporte à l’identique', () => {
    const plan = planExemple()
    expect(importerPlan(exporterPlan(plan))).toEqual(plan)
  })

  it('refuse un fichier qui n’est pas un plan', () => {
    expect(() => importerPlan('pas du json')).toThrow(ErreurFichierPlan)
    expect(() => importerPlan('{"format":"autre"}')).toThrow(/plan Usine VR valide/)
  })

  it('refuse les identifiants en double', () => {
    const plan = planExemple()
    const doublon = [...plan, { ...plan[0]! }]
    expect(() => importerPlan(exporterPlan(doublon))).toThrow(/double/)
  })
})

describe('plan d’exemple', () => {
  const plan = planExemple()

  it('forme une seule ligne continue de 5 convoyeurs sans conflit', () => {
    expect(plan).toHaveLength(5)
    const s = suivants(plan)
    expect([...s.values()].filter((v) => v === null)).toHaveLength(1)
    expect(chevauchements(plan)).toEqual([])
  })

  it('est à peu près centré sur l’origine', () => {
    const fin = sortie(plan.at(-1)!)
    expect(Math.abs(plan[0]!.x + fin.x)).toBeLessThan(1)
  })
})

describe('les convoyeurs en aval suivent', () => {
  it('allonger un convoyeur au milieu de la ligne garde tout raccordé, sans conflit', () => {
    const m = creerMagasinPlan(planExemple())
    const ligne = m.getState().convoyeurs.find((c) => c.nom === 'Ligne d’assemblage')!
    m.getState().modifier(ligne.id, { longueur: 9 })
    const plan = m.getState().convoyeurs
    expect([...suivants(plan).values()].filter((v) => v === null)).toHaveLength(1)
    expect(chevauchements(plan)).toEqual([])
  })

  it('changer le sens d’une courbe fait pivoter la suite de la ligne', () => {
    const m = creerMagasinPlan(planExemple())
    const courbe = m.getState().convoyeurs.find((c) => c.nom === 'Courbe vers la sortie')!
    const dernier = m.getState().convoyeurs.at(-1)!
    m.getState().modifier(courbe.id, { sens: 'droite' })
    const apres = m.getState().convoyeurs.find((c) => c.id === dernier.id)!
    expect(Math.abs(apres.rotation - dernier.rotation)).toBeCloseTo(Math.PI)
    expect(suivants(m.getState().convoyeurs).get(courbe.id)).toBe(dernier.id)
  })

  it('déplacer un convoyeur ne déplace pas les autres', () => {
    const m = creerMagasinPlan(planExemple())
    const [a, b] = m.getState().convoyeurs
    m.getState().modifier(a!.id, { x: a!.x + 2 })
    expect(m.getState().convoyeurs[1]).toEqual(b)
  })
})
