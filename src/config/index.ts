import { lireConfig } from './chargement'
import batimentYaml from '../../config/batiment.yaml?raw'
import normesYaml from '../../config/normes.yaml?raw'
import produitsYaml from '../../config/produits.yaml?raw'
import postesYaml from '../../config/postes.yaml?raw'
import productionYaml from '../../config/production.yaml?raw'
import simulationYaml from '../../config/simulation.yaml?raw'
import anthropometrieYaml from '../../config/anthropometrie.yaml?raw'
import convoyeursYaml from '../../config/convoyeurs.yaml?raw'
import interfaceYaml from '../../config/interface.yaml?raw'

/**
 * Configuration par défaut (scénario Tri-Cycle), lue depuis `config/*.yaml`
 * au moment du build. Une erreur dans un fichier bloque le démarrage avec
 * un message clair plutôt que de produire une valeur fausse.
 */
export const config = {
  batiment: lireConfig('batiment.yaml', batimentYaml),
  normes: lireConfig('normes.yaml', normesYaml),
  produits: lireConfig('produits.yaml', produitsYaml),
  postes: lireConfig('postes.yaml', postesYaml),
  production: lireConfig('production.yaml', productionYaml),
  simulation: lireConfig('simulation.yaml', simulationYaml),
  anthropometrie: lireConfig('anthropometrie.yaml', anthropometrieYaml),
  convoyeurs: lireConfig('convoyeurs.yaml', convoyeursYaml),
  interface: lireConfig('interface.yaml', interfaceYaml),
} as const

export type ConfigProjet = typeof config

export { Config, ErreurConfig, lireConfig } from './chargement'
export type { Parametre, Plage, Statut, Unite } from './schema'
export * from './unites'
