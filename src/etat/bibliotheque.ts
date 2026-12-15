import { z } from 'zod'
import { Convoyeur } from '../domaine/convoyeur'

/**
 * Bibliothèque de plans du navigateur : plusieurs plans nommés (un par équipe, par
 * exemple), dont un est le plan courant. Sur un casque partagé, chaque équipe ouvre le
 * sien et n'écrase plus celui des autres.
 *
 * Le stockage est injecté (localStorage dans l'application, une table en mémoire dans
 * les tests). Toute erreur de stockage est absorbée : l'éditeur continue de marcher.
 */

export type Stockage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const CLE = 'usine-vr:plans'
const CLE_ANCIENNE = 'usine-vr:plan' // sauvegarde unique des versions précédentes

const EntreePlan = z.object({
  nom: z.string().min(1).max(80),
  modifie: z.string(),
  convoyeurs: z.array(Convoyeur),
})
export type EntreePlan = z.infer<typeof EntreePlan>

const Contenu = z.object({
  version: z.literal(1),
  courant: z.string().nullable(),
  plans: z.record(z.string(), EntreePlan),
})
type Contenu = z.infer<typeof Contenu>

export type ResumePlan = { id: string; nom: string; modifie: string; nombre: number }

export const nomPropre = (nom: string) =>
  nom.trim().replace(/\s+/g, ' ').slice(0, 80) || 'Plan sans nom'

export class Bibliotheque {
  private contenu: Contenu

  constructor(
    private readonly stockage: Stockage | null,
    private readonly maintenant: () => Date = () => new Date(),
  ) {
    this.contenu = this.lire()
  }

  private lire(): Contenu {
    const vide: Contenu = { version: 1, courant: null, plans: {} }
    try {
      const texte = this.stockage?.getItem(CLE)
      if (texte) {
        const r = Contenu.safeParse(JSON.parse(texte))
        if (r.success) return r.data
      }
      // Migration : ancienne sauvegarde unique → premier plan de la bibliothèque.
      const ancien = this.stockage?.getItem(CLE_ANCIENNE)
      if (ancien) {
        const convoyeurs = z
          .object({ convoyeurs: z.array(Convoyeur) })
          .safeParse(JSON.parse(ancien))
        if (convoyeurs.success) {
          const id = 'p1'
          return {
            version: 1,
            courant: id,
            plans: {
              [id]: {
                nom: 'Mon plan',
                modifie: this.maintenant().toISOString(),
                convoyeurs: convoyeurs.data.convoyeurs,
              },
            },
          }
        }
      }
    } catch {
      /* stockage illisible : on repart d'une bibliothèque vide */
    }
    return vide
  }

  private ecrire() {
    try {
      this.stockage?.setItem(CLE, JSON.stringify(this.contenu))
      this.stockage?.removeItem(CLE_ANCIENNE)
    } catch {
      /* navigation privée ou quota plein : on ignore */
    }
  }

  private idLibre(): string {
    let n = Object.keys(this.contenu.plans).length + 1
    while (this.contenu.plans[`p${n}`]) n++
    return `p${n}`
  }

  /** Plans du plus récent au plus ancien. */
  lister(): ResumePlan[] {
    return Object.entries(this.contenu.plans)
      .map(([id, p]) => ({ id, nom: p.nom, modifie: p.modifie, nombre: p.convoyeurs.length }))
      .sort((a, b) => b.modifie.localeCompare(a.modifie))
  }

  get courant(): string | null {
    return this.contenu.courant
  }

  lirePlan(id: string): EntreePlan | null {
    return this.contenu.plans[id] ?? null
  }

  /** Nom libre : « Plan 2 » si « Plan » existe déjà. */
  nomLibre(base: string): string {
    const noms = new Set(Object.values(this.contenu.plans).map((p) => p.nom))
    const propre = nomPropre(base)
    if (!noms.has(propre)) return propre
    let n = 2
    while (noms.has(`${propre} ${n}`)) n++
    return `${propre} ${n}`
  }

  /** Crée un plan, le rend courant, et renvoie son identifiant. */
  creer(nom: string, convoyeurs: Convoyeur[]): string {
    const id = this.idLibre()
    this.contenu.plans[id] = {
      nom: this.nomLibre(nom),
      modifie: this.maintenant().toISOString(),
      convoyeurs,
    }
    this.contenu.courant = id
    this.ecrire()
    return id
  }

  /** Enregistre le contenu du plan (sauvegarde automatique). */
  enregistrer(id: string, convoyeurs: Convoyeur[]) {
    const p = this.contenu.plans[id]
    if (!p) return
    this.contenu.plans[id] = { ...p, convoyeurs, modifie: this.maintenant().toISOString() }
    this.ecrire()
  }

  renommer(id: string, nom: string) {
    const p = this.contenu.plans[id]
    if (!p) return
    this.contenu.plans[id] = { ...p, nom: nomPropre(nom) }
    this.ecrire()
  }

  ouvrir(id: string): EntreePlan | null {
    const p = this.contenu.plans[id]
    if (!p) return null
    this.contenu.courant = id
    this.ecrire()
    return p
  }

  supprimer(id: string) {
    this.contenu.plans = Object.fromEntries(
      Object.entries(this.contenu.plans).filter(([cle]) => cle !== id),
    )
    if (this.contenu.courant === id) this.contenu.courant = null
    this.ecrire()
  }
}
