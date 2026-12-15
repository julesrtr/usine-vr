import { config, enMetres } from '../config'
import type { ModeleCatalogue } from '../domaine/catalogue'
import type { Convoyeur } from '../domaine/convoyeur'
import { useInterface } from './interface'
import {
  bibliotheque,
  magasinPlan,
  rafraichirPlans,
  reinitialiserSimulation,
  usePlans,
} from './magasins'
import { codeDansAdresse, decoderPlan, encoderPlan, lienDePartage } from './partage'
import { ErreurFichierPlan, exporterPlan, importerPlan, planExemple } from './plan'

/**
 * Actions de l'éditeur, partagées par les boutons, les raccourcis clavier et le menu du
 * casque : un seul endroit pour chaque comportement.
 */

const degres = (cle: string) => (config.interface.p(cle).valeur * Math.PI) / 180
export const PIVOT_RAPIDE = () => degres('pasRotationRapide')
export const PIVOT_FIN = () => degres('pasRotationFine')

const plan = () => magasinPlan.getState()
const ui = () => useInterface.getState()

export function commencerPlacement(modele: ModeleCatalogue) {
  plan().selectionner(null)
  ui().choisirOutil({ type: 'placement', modele, cap: 0, pose: null })
}

/** Échap : annule la pose en cours, sinon désélectionne. */
export function echapper() {
  if (ui().outil.type === 'placement') ui().choisirOutil({ type: 'selection' })
  else plan().selectionner(null)
}

/** Pivote la sélection, ou l'aperçu en cours de pose. Angle positif = sens antihoraire vu de dessus. */
export function pivoter(angle: number) {
  if (ui().outil.type === 'placement') return ui().pivoterApercu(angle)
  const id = plan().selection
  if (id) plan().pivoter(id, angle)
}

export function dupliquerSelection() {
  const id = plan().selection
  if (id && plan().dupliquer(id)) ui().afficherMessage('Convoyeur dupliqué.')
}

export function supprimerSelection() {
  const id = plan().selection
  if (!id) return
  plan().supprimer(id)
  ui().afficherMessage('Convoyeur supprimé. Ctrl+Z pour annuler.')
}

/** Déplace la sélection d'un nombre de pas de grille. */
export function decalerSelection(dx: number, dz: number) {
  const id = plan().selection
  const c = plan().convoyeurs.find((x) => x.id === id)
  if (!c || !id) return
  const pas = enMetres(config.interface.p('pasGrille'))
  plan().modifier(id, { x: c.x + dx * pas, z: c.z + dz * pas }, 'clavier')
}

/** Ouvre un plan de la bibliothèque (le plan actuel reste enregistré). */
export function ouvrirPlan(id: string) {
  const p = bibliotheque.ouvrir(id)
  if (!p) return
  plan().charger(p.convoyeurs)
  reinitialiserSimulation()
  rafraichirPlans()
  ui().fermerFenetre()
  ui().afficherMessage(`Plan « ${p.nom} » ouvert.`)
}

/** Crée un plan dans la bibliothèque et l'ouvre. */
function creerEtOuvrir(nom: string, convoyeurs: Convoyeur[], message: (nom: string) => string) {
  const id = bibliotheque.creer(nom, convoyeurs)
  plan().charger(convoyeurs)
  reinitialiserSimulation()
  rafraichirPlans()
  ui().fermerFenetre()
  ui().afficherMessage(message(bibliotheque.lirePlan(id)?.nom ?? nom))
}

export function nouveauPlan() {
  creerEtOuvrir(
    'Nouveau plan',
    [],
    (n) => `« ${n} » créé. Ajoutez des convoyeurs depuis le catalogue.`,
  )
}

export function chargerExemple() {
  creerEtOuvrir('Ligne d’exemple', planExemple(), (n) => `« ${n} » ouvert.`)
}

export function renommerPlan(nom: string) {
  const id = bibliotheque.courant
  if (!id) return
  bibliotheque.renommer(id, nom)
  rafraichirPlans()
}

export function supprimerPlan(id: string) {
  const nom = bibliotheque.lirePlan(id)?.nom
  const etaitOuvert = bibliotheque.courant === id
  bibliotheque.supprimer(id)
  if (etaitOuvert) {
    const suivant = bibliotheque.lister()[0]
    if (suivant) ouvrirPlan(suivant.id)
    else creerEtOuvrir('Nouveau plan', [], (n) => `« ${n} » créé.`)
  }
  rafraichirPlans()
  ui().afficherMessage(`Plan « ${nom ?? ''} » supprimé.`)
}

const nomDuFichier = (f: File) => f.name.replace(/\.usinevr\.json$|\.json$/i, '') || 'Plan importé'

export function enregistrerFichier() {
  const { nom } = usePlans.getState()
  const blob = new Blob([exporterPlan(plan().convoyeurs)], { type: 'application/json' })
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(blob)
  const propre = nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w-]+/g, '-')
  lien.download = `${propre || 'plan'}.usinevr.json`
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000)
  ui().afficherMessage('Plan enregistré dans vos téléchargements.')
}

export async function ouvrirFichier(fichier: File) {
  try {
    const convoyeurs = importerPlan(await fichier.text())
    creerEtOuvrir(
      nomDuFichier(fichier),
      convoyeurs,
      (n) => `Plan « ${n} » importé (${convoyeurs.length} convoyeurs).`,
    )
  } catch (e) {
    const texte = e instanceof ErreurFichierPlan ? e.message : 'Impossible de lire ce fichier.'
    ui().afficherMessage(texte, 'erreur')
  }
}

/** Prépare le lien de partage du plan ouvert et affiche la fenêtre de partage. */
export async function partagerPlan() {
  const { nom } = usePlans.getState()
  const code = await encoderPlan(nom, plan().convoyeurs)
  ui().ouvrirPartage(lienDePartage(window.location.href, code))
}

/**
 * Ouvre un plan reçu par lien. Si le même plan (même nom, même contenu) est déjà dans la
 * bibliothèque, on l'ouvre au lieu d'en créer une copie.
 */
export async function ouvrirLienDePartage(texte: string): Promise<boolean> {
  const code = codeDansAdresse(texte.includes('#') ? texte.slice(texte.indexOf('#')) : texte)
  if (!code) {
    ui().afficherMessage(
      'Ce n’est pas un lien de partage Usine VR (il doit contenir « #plan= »).',
      'erreur',
    )
    return false
  }
  try {
    const { nom, convoyeurs } = await decoderPlan(code)
    const identique = bibliotheque
      .lister()
      .find(
        (p) =>
          p.nom === nom &&
          exporterPlan(bibliotheque.lirePlan(p.id)?.convoyeurs ?? []) === exporterPlan(convoyeurs),
      )
    if (identique) ouvrirPlan(identique.id)
    else
      creerEtOuvrir(
        nom,
        convoyeurs,
        (n) => `Plan partagé « ${n} » ouvert (${convoyeurs.length} convoyeurs).`,
      )
    return true
  } catch (e) {
    const message = e instanceof ErreurFichierPlan ? e.message : 'Impossible d’ouvrir ce lien.'
    ui().afficherMessage(message, 'erreur')
    return false
  }
}

export function basculerSimulation() {
  const { simulation, majSimulation } = ui()
  majSimulation({ enMarche: !simulation.enMarche })
}
