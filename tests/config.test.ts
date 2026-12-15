import { describe, expect, it } from 'vitest'
import {
  ErreurConfig,
  ErreurUnite,
  brut,
  config,
  enMetres,
  enMetresParSeconde,
  enSecondes,
  lireConfig,
  plageSI,
} from '../src/config'

describe('lecture des fichiers de configuration', () => {
  it('charge tous les fichiers par défaut sans erreur', () => {
    for (const fichier of Object.values(config)) {
      expect(fichier.cles.length).toBeGreaterThan(0)
    }
  })

  it('refuse une valeur sans source', () => {
    const yaml = `
description: test
parametres:
  largeur: { valeur: 2, unite: m, source: '', statut: rapport }
`
    expect(() => lireConfig('test.yaml', yaml)).toThrow(ErreurConfig)
  })

  it('refuse un statut inconnu', () => {
    const yaml = `
description: test
parametres:
  largeur: { valeur: 2, unite: m, source: Rapport, statut: invente }
`
    expect(() => lireConfig('test.yaml', yaml)).toThrow(/statut/)
  })

  it('refuse un champ inattendu (faute de frappe)', () => {
    const yaml = `
description: test
parametres:
  largeur: { valeur: 2, unite: m, source: Rapport, statut: rapport, sourse: x }
`
    expect(() => lireConfig('test.yaml', yaml)).toThrow(ErreurConfig)
  })

  it('donne un message clair pour un paramètre absent', () => {
    expect(() => config.batiment.p('inexistant')).toThrow(/« inexistant » introuvable/)
  })
})

describe('conversions d’unités', () => {
  it('convertit cm, mm et pouces en mètres', () => {
    expect(enMetres(config.postes.p('largeurParPosteAjout'))).toBeCloseTo(2.29)
    expect(enMetres(config.normes.p('degagementPosteMachine'))).toBeCloseTo(0.6)
    expect(enMetres(config.produits.p('paletteLongueur'))).toBeCloseTo(1.2192)
  })

  it('convertit les TMU en secondes (1 TMU = 0,036 s)', () => {
    expect(enSecondes(config.production.p('basicMostTotal'))).toBeCloseTo(119.52)
  })

  it('refuse une conversion impossible', () => {
    expect(() => enMetres(config.produits.p('boiteAMasse'))).toThrow(ErreurUnite)
    expect(() => enMetresParSeconde(config.batiment.p('longueur'))).toThrow(ErreurUnite)
  })
})

describe('cohérence avec le rapport Tri-Cycle', () => {
  it('retrouve les 1 372 boîtes par jour du rapport (28 lignes, 7 h, 514,3 s)', () => {
    const p = config.production
    const secondesParJour = enSecondes(p.p('heuresTravailParJour'))
    const boites =
      (brut(p.p('convoyeursEnParallele'), 'unites') * secondesParJour) /
      enSecondes(p.p('tempsPassageBoite'))
    expect(Math.round(boites)).toBe(brut(p.p('boitesParJourReference'), 'boites/jour'))
  })

  it('retrouve 8 h nettes à partir de l’horaire 8 h – 17 h et des pauses', () => {
    const p = config.production
    const pauses = 2 * enSecondes(p.p('pauseCourte')) + enSecondes(p.p('diner'))
    expect(9 * 3600 - pauses).toBe(enSecondes(p.p('heuresPresenceNettesParJour')))
  })

  it('le temps de production (7 h) ne dépasse pas la présence nette (8 h)', () => {
    const p = config.production
    expect(enSecondes(p.p('heuresTravailParJour'))).toBeLessThanOrEqual(
      enSecondes(p.p('heuresPresenceNettesParJour')),
    )
  })

  it('longueur des postes d’ajout ≈ 12 m (lot A) et ≈ 14 m (lot B)', () => {
    const largeur = enMetres(config.postes.p('largeurParPosteAjout'))
    expect(largeur * brut(config.postes.p('nombrePostesAjoutA'), 'unites')).toBeCloseTo(11.45)
    expect(largeur * brut(config.postes.p('nombrePostesAjoutB'), 'unites')).toBeCloseTo(13.74)
  })

  it('la répartition provisoire des temps fait bien 514,3 s', () => {
    const s = config.simulation
    const nbPostesA = brut(config.postes.p('nombrePostesAjoutA'), 'unites')
    const total =
      enSecondes(s.p('tempsInspectionTri')) +
      enSecondes(s.p('tempsDesassemblageIntrants')) +
      enSecondes(s.p('tempsPliage')) +
      enSecondes(s.p('tempsStockageEtTransport')) +
      enSecondes(s.p('tempsConstructionBoite')) +
      nbPostesA * enSecondes(s.p('tempsAjoutArticle')) +
      enSecondes(s.p('tempsFermeturePlastification')) +
      enSecondes(s.p('tempsTransportFinalPalettisation'))
    expect(total).toBeCloseTo(enSecondes(config.production.p('tempsPassageBoite')))
  })
})

describe('plages réglables', () => {
  it('refuse une valeur par défaut hors des bornes', () => {
    const yaml = `
description: test
plages:
  longueur: { min: 1, max: 2, defaut: 3, pas: 0.1, unite: m, source: Test, statut: a_valider }
`
    expect(() => lireConfig('test.yaml', yaml)).toThrow(/entre min et max/)
  })

  it('convertit une plage en unités SI', () => {
    const largeur = plageSI(config.convoyeurs.plage('largeur'))
    expect(largeur.defaut).toBeCloseTo(0.6)
    expect(largeur.pas).toBeCloseTo(0.05)
    expect(plageSI(config.convoyeurs.plage('angleCourbe')).defaut).toBeCloseTo(Math.PI / 2)
  })

  it('la largeur par défaut laisse passer les boîtes A et B', () => {
    const largeur = plageSI(config.convoyeurs.plage('largeur')).defaut
    for (const lot of ['A', 'B']) {
      expect(enMetres(config.produits.p(`boite${lot}Longueur`))).toBeLessThan(largeur)
    }
  })

  it('le pas des rouleaux met au moins 3 rouleaux sous la plus petite boîte', () => {
    const pas = enMetres(config.convoyeurs.p('pasRouleaux'))
    expect(enMetres(config.produits.p('boiteALargeur')) / pas).toBeGreaterThanOrEqual(3)
  })
})
