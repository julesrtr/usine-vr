import { createStore } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { z } from 'zod'
import { Convoyeur, boiteEnglobante, sortie, type Pose } from '../domaine/convoyeur'
import {
  CATALOGUE,
  borner,
  valeursParDefaut,
  type ChampReglable,
  type ModeleCatalogue,
} from '../domaine/catalogue'
import { normaliserAngle, suivants } from '../domaine/placement'

/** Nombre maximal d'étapes d'annulation conservées. */
const HISTORIQUE_MAX = 100

export type EtatPlan = {
  convoyeurs: Convoyeur[]
  selection: string | null
  passe: Convoyeur[][]
  futur: Convoyeur[][]
  /** Clé de la dernière modification regroupable (ex. curseur) pour ne pas noyer l'historique. */
  derniereCle: string | null

  ajouter: (modele: ModeleCatalogue, pose: Pose) => string
  modifier: (id: string, champs: Partial<Convoyeur>, cleRegroupement?: string) => void
  /** Début d'un glisser : une seule étape d'annulation pour tout le geste. */
  debutGeste: () => void
  /** Déplacement en cours de geste (sans historique). */
  placer: (id: string, pose: Pose) => void
  pivoter: (id: string, angle: number) => void
  dupliquer: (id: string) => string | null
  supprimer: (id: string) => void
  selectionner: (id: string | null) => void
  annuler: () => void
  retablir: () => void
  remplacer: (convoyeurs: Convoyeur[]) => void
  /** Ouvre un autre plan : l'historique d'annulation repart de zéro. */
  charger: (convoyeurs: Convoyeur[]) => void
}

function nomLibre(convoyeurs: readonly Convoyeur[], base: string): string {
  let n = 1
  while (convoyeurs.some((c) => c.nom === `${base} ${n}`)) n++
  return `${base} ${n}`
}

function idLibre(convoyeurs: readonly Convoyeur[]): string {
  let n = convoyeurs.length + 1
  while (convoyeurs.some((c) => c.id === `c${n}`)) n++
  return `c${n}`
}

/** Champs qui déplacent la sortie d'un convoyeur (et donc tout ce qui est en aval). */
const CHAMPS_DE_FORME = ['longueur', 'rayon', 'angle', 'sens', 'largeur', 'forme'] as const

/**
 * Quand la forme d'un convoyeur change, les convoyeurs reliés en aval suivent sa sortie
 * (déplacement rigide : translation + rotation) pour rester raccordés.
 */
export function propagerAval(
  liste: readonly Convoyeur[],
  ancien: Convoyeur,
  nouveau: Convoyeur,
): Convoyeur[] {
  const graphe = suivants(liste.map((c) => (c.id === nouveau.id ? ancien : c)))
  const aval = new Set<string>()
  for (
    let id = graphe.get(ancien.id);
    id && id !== ancien.id && !aval.has(id);
    id = graphe.get(id)
  ) {
    aval.add(id)
  }
  if (aval.size === 0) return [...liste]
  const s0 = sortie(ancien)
  const s1 = sortie(nouveau)
  const d = normaliserAngle(s1.cap - s0.cap)
  const cos = Math.cos(d)
  const sin = Math.sin(d)
  return liste.map((c) => {
    if (!aval.has(c.id)) return c
    const x = c.x - s0.x
    const z = c.z - s0.z
    return {
      ...c,
      x: s1.x + x * cos + z * sin,
      z: s1.z - x * sin + z * cos,
      rotation: normaliserAngle(c.rotation + d),
    }
  })
}

/** Applique les bornes de config/convoyeurs.yaml aux champs réglables. */
function bornerChamps(champs: Partial<Convoyeur>): Partial<Convoyeur> {
  const resultat: Partial<Convoyeur> = { ...champs }
  for (const champ of ['longueur', 'largeur', 'hauteur', 'vitesse', 'rayon', 'angle'] as const) {
    const v = champs[champ]
    if (v !== undefined) resultat[champ] = borner(champ satisfies ChampReglable, v)
  }
  if (champs.rotation !== undefined) resultat.rotation = normaliserAngle(champs.rotation)
  if (champs.nom !== undefined) resultat.nom = champs.nom.trim().slice(0, 60) || 'Sans nom'
  return resultat
}

export function creerMagasinPlan(initial: Convoyeur[] = []) {
  return createStore<EtatPlan>()((set, get) => {
    const memoriser = (cle: string | null = null) => {
      const { convoyeurs, passe, derniereCle } = get()
      if (cle !== null && cle === derniereCle) return
      set({
        passe: [...passe, convoyeurs].slice(-HISTORIQUE_MAX),
        futur: [],
        derniereCle: cle,
      })
    }
    const changer = (id: string, f: (c: Convoyeur) => Convoyeur) =>
      set({ convoyeurs: get().convoyeurs.map((c) => (c.id === id ? f(c) : c)) })

    return {
      convoyeurs: initial,
      selection: null,
      passe: [],
      futur: [],
      derniereCle: null,

      ajouter: (modele, pose) => {
        memoriser()
        const { convoyeurs } = get()
        const base = modele.forme === 'courbe' ? 'Courbe' : modele.titre
        const nouveau: Convoyeur = {
          id: idLibre(convoyeurs),
          nom: nomLibre(convoyeurs, base),
          transport: modele.transport,
          forme: modele.forme,
          ...valeursParDefaut(),
          sens: 'gauche',
          x: pose.x,
          z: pose.z,
          rotation: normaliserAngle(pose.cap),
        }
        set({ convoyeurs: [...convoyeurs, nouveau], selection: nouveau.id })
        return nouveau.id
      },

      modifier: (id, champs, cle) => {
        const ancien = get().convoyeurs.find((c) => c.id === id)
        if (!ancien) return
        memoriser(cle ? `${id}:${cle}` : null)
        const nouveau = Convoyeur.parse({ ...ancien, ...bornerChamps(champs) })
        let liste = get().convoyeurs.map((c) => (c.id === id ? nouveau : c))
        if (CHAMPS_DE_FORME.some((k) => k in champs)) liste = propagerAval(liste, ancien, nouveau)
        set({ convoyeurs: liste })
      },

      debutGeste: () => memoriser(),

      placer: (id, pose) =>
        changer(id, (c) => ({ ...c, x: pose.x, z: pose.z, rotation: normaliserAngle(pose.cap) })),

      pivoter: (id, angle) => {
        memoriser()
        changer(id, (c) => ({ ...c, rotation: normaliserAngle(c.rotation + angle) }))
      },

      dupliquer: (id) => {
        const source = get().convoyeurs.find((c) => c.id === id)
        if (!source) return null
        memoriser()
        const { convoyeurs } = get()
        // La copie est placée à côté, décalée de sa largeur plus 1 m.
        const decalage = source.largeur + 1
        const copie: Convoyeur = {
          ...source,
          id: idLibre(convoyeurs),
          nom: nomLibre(convoyeurs, source.nom.replace(/\s\d+$/, '')),
          x: source.x - Math.sin(source.rotation) * decalage,
          z: source.z - Math.cos(source.rotation) * decalage,
        }
        set({ convoyeurs: [...convoyeurs, copie], selection: copie.id })
        return copie.id
      },

      supprimer: (id) => {
        memoriser()
        set({
          convoyeurs: get().convoyeurs.filter((c) => c.id !== id),
          selection: get().selection === id ? null : get().selection,
        })
      },

      selectionner: (id) => set({ selection: id, derniereCle: null }),

      annuler: () => {
        const { passe, futur, convoyeurs, selection } = get()
        const precedent = passe.at(-1)
        if (!precedent) return
        set({
          convoyeurs: precedent,
          passe: passe.slice(0, -1),
          futur: [convoyeurs, ...futur],
          derniereCle: null,
          selection: precedent.some((c) => c.id === selection) ? selection : null,
        })
      },

      retablir: () => {
        const { passe, futur, convoyeurs, selection } = get()
        const suivant = futur[0]
        if (!suivant) return
        set({
          convoyeurs: suivant,
          passe: [...passe, convoyeurs],
          futur: futur.slice(1),
          derniereCle: null,
          selection: suivant.some((c) => c.id === selection) ? selection : null,
        })
      },

      remplacer: (convoyeurs) => {
        memoriser()
        set({ convoyeurs, selection: null })
      },

      charger: (convoyeurs) =>
        set({ convoyeurs, selection: null, passe: [], futur: [], derniereCle: null }),
    }
  })
}

// --- Fichier de plan ---

const FORMAT = 'usine-vr/plan'

const FichierPlan = z.object({
  format: z.literal(FORMAT),
  version: z.literal(1),
  convoyeurs: z.array(Convoyeur),
})

export class ErreurFichierPlan extends Error {}

export function exporterPlan(convoyeurs: readonly Convoyeur[]): string {
  return JSON.stringify({ format: FORMAT, version: 1, convoyeurs }, null, 2)
}

export function importerPlan(texte: string): Convoyeur[] {
  let brut: unknown
  try {
    brut = JSON.parse(texte)
  } catch {
    throw new ErreurFichierPlan('Ce fichier n’est pas un plan valide (JSON illisible).')
  }
  const r = FichierPlan.safeParse(brut)
  if (!r.success) {
    throw new ErreurFichierPlan(
      'Ce fichier n’est pas un plan Usine VR valide : ' +
        r.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join('.')} (${i.message})`)
          .join(' ; '),
    )
  }
  const ids = new Set<string>()
  for (const c of r.data.convoyeurs) {
    if (ids.has(c.id)) throw new ErreurFichierPlan(`Identifiant en double dans le plan : ${c.id}`)
    ids.add(c.id)
  }
  // On réapplique les bornes de la configuration actuelle.
  return r.data.convoyeurs.map((c) => Convoyeur.parse({ ...c, ...bornerChamps(c) }))
}

/** Plan d'exemple à l'ouverture : une ligne complète en « S », centrée sur l'origine. */
export function planExemple(): Convoyeur[] {
  const magasin = creerMagasinPlan()
  const etat = magasin.getState
  const modele = (cle: string) => {
    const m = CATALOGUE.find((x) => x.cle === cle)
    if (!m) throw new Error(`Modèle inconnu : ${cle}`)
    return m
  }
  const suite = (cle: string, champs: Partial<Convoyeur>, apres: string | null): string => {
    const precedent = etat().convoyeurs.find((c) => c.id === apres)
    const pose = precedent ? sortie(precedent) : { x: 0, z: 0, cap: 0 }
    const id = etat().ajouter(modele(cle), pose)
    etat().modifier(id, champs)
    return id
  }
  const a = suite('droit-rouleaux', { longueur: 4, nom: 'Arrivée des cartons' }, null)
  const b = suite('courbe-rouleaux', { sens: 'droite', nom: 'Courbe vers l’assemblage' }, a)
  const c = suite('droit-bande', { longueur: 6, nom: 'Ligne d’assemblage' }, b)
  const d = suite('courbe-rouleaux', { sens: 'gauche', nom: 'Courbe vers la sortie' }, c)
  suite('droit-rouleaux', { longueur: 4, nom: 'Vers la palettisation' }, d)
  return recentrer(etat().convoyeurs)
}

/** Déplace tout le plan pour que son centre soit à l'origine (sur la grille de 10 cm). */
export function recentrer(convoyeurs: readonly Convoyeur[]): Convoyeur[] {
  if (convoyeurs.length === 0) return []
  const boites = convoyeurs.map(boiteEnglobante)
  const cx = (Math.min(...boites.map((b) => b.min.x)) + Math.max(...boites.map((b) => b.max.x))) / 2
  const cz = (Math.min(...boites.map((b) => b.min.z)) + Math.max(...boites.map((b) => b.max.z))) / 2
  const dx = Math.round(cx * 10) / 10
  const dz = Math.round(cz * 10) / 10
  return convoyeurs.map((c) => ({ ...c, x: c.x - dx, z: c.z - dz }))
}

export type MagasinPlan = ReturnType<typeof creerMagasinPlan>

export const usePlan = <T>(magasin: MagasinPlan, selecteur: (e: EtatPlan) => T): T =>
  useStore(magasin, selecteur)
