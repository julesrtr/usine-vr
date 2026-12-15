import { config, enMetres } from '../config'
import type { ModeleCatalogue } from '../domaine/catalogue'
import { useInterface } from './interface'
import { magasinPlan, reinitialiserSimulation } from './magasins'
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

export function nouveauPlan() {
  plan().remplacer([])
  reinitialiserSimulation()
  ui().afficherMessage('Nouveau plan vide. Ctrl+Z pour revenir en arrière.')
}

export function chargerExemple() {
  plan().remplacer(planExemple())
  reinitialiserSimulation()
  ui().afficherMessage('Plan d’exemple chargé.')
}

export function enregistrerFichier() {
  const blob = new Blob([exporterPlan(plan().convoyeurs)], { type: 'application/json' })
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(blob)
  const date = new Date().toISOString().slice(0, 10)
  lien.download = `plan-usine-${date}.usinevr.json`
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000)
  ui().afficherMessage('Plan enregistré dans vos téléchargements.')
}

export async function ouvrirFichier(fichier: File) {
  try {
    const convoyeurs = importerPlan(await fichier.text())
    plan().remplacer(convoyeurs)
    reinitialiserSimulation()
    ui().afficherMessage(`Plan « ${fichier.name} » ouvert (${convoyeurs.length} convoyeurs).`)
  } catch (e) {
    const texte = e instanceof ErreurFichierPlan ? e.message : 'Impossible de lire ce fichier.'
    ui().afficherMessage(texte, 'erreur')
  }
}

export function basculerSimulation() {
  const { simulation, majSimulation } = ui()
  majSimulation({ enMarche: !simulation.enMarche })
}
