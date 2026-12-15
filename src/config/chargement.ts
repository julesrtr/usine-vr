import { parse } from 'yaml'
import { FichierConfig, type Parametre, type Plage } from './schema'

export class ErreurConfig extends Error {}

/** Lit et valide le contenu d'un fichier YAML de configuration. */
export function lireConfig(nomFichier: string, texteYaml: string): Config {
  let brut: unknown
  try {
    brut = parse(texteYaml)
  } catch (e) {
    throw new ErreurConfig(`${nomFichier} : YAML invalide (${(e as Error).message}).`)
  }
  const resultat = FichierConfig.safeParse(brut)
  if (!resultat.success) {
    const details = resultat.error.issues
      .map((i) => `  - ${i.path.join('.') || '(racine)'} : ${i.message}`)
      .join('\n')
    throw new ErreurConfig(`${nomFichier} : configuration invalide.\n${details}`)
  }
  return new Config(nomFichier, resultat.data)
}

export class Config {
  constructor(
    readonly nomFichier: string,
    readonly contenu: FichierConfig,
  ) {}

  /** Renvoie un paramètre, ou lève une erreur claire s'il manque. */
  p(cle: string): Parametre {
    const parametre = this.contenu.parametres[cle]
    if (!parametre) {
      throw new ErreurConfig(`${this.nomFichier} : paramètre « ${cle} » introuvable.`)
    }
    return parametre
  }

  /** Renvoie une plage réglable, ou lève une erreur claire si elle manque. */
  plage(cle: string): Plage {
    const plage = this.contenu.plages[cle]
    if (!plage) {
      throw new ErreurConfig(`${this.nomFichier} : plage « ${cle} » introuvable.`)
    }
    return plage
  }

  get cles(): string[] {
    return [...Object.keys(this.contenu.parametres), ...Object.keys(this.contenu.plages)]
  }
}
