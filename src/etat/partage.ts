import type { Convoyeur } from '../domaine/convoyeur'
import { ErreurFichierPlan, exporterPlan, importerPlan } from './plan'

/**
 * Lien de partage : le plan complet, compressé (deflate) puis encodé en base64url, est
 * placé après le `#` de l'adresse. Rien n'est envoyé à un serveur (le `#` ne quitte pas le
 * navigateur) : on peut transmettre le lien par Moodle, Teams ou courriel, puis l'ouvrir
 * dans le navigateur du casque. Décision 0009.
 */

export const PREFIXE = 'plan='

/** Arrondi au dixième de millimètre : raccourcit le lien sans changer le plan. */
function arrondir(convoyeurs: readonly Convoyeur[]): Convoyeur[] {
  const r = (v: number) => Math.round(v * 1e4) / 1e4
  return convoyeurs.map((c) => ({
    ...c,
    longueur: r(c.longueur),
    largeur: r(c.largeur),
    hauteur: r(c.hauteur),
    vitesse: r(c.vitesse),
    rayon: r(c.rayon),
    angle: Math.round(c.angle * 1e6) / 1e6,
    x: r(c.x),
    z: r(c.z),
    rotation: Math.round(c.rotation * 1e6) / 1e6,
  }))
}

async function transformer(octets: Uint8Array, flux: CompressionStream | DecompressionStream) {
  const sortie = new Blob([octets as BlobPart]).stream().pipeThrough(flux)
  return new Uint8Array(await new Response(sortie).arrayBuffer())
}

function versBase64Url(octets: Uint8Array): string {
  let binaire = ''
  for (const o of octets) binaire += String.fromCharCode(o)
  return btoa(binaire).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function depuisBase64Url(texte: string): Uint8Array {
  const b64 = texte.replace(/-/g, '+').replace(/_/g, '/')
  const binaire = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(binaire, (c) => c.charCodeAt(0))
}

/** Encode un plan nommé pour l'adresse (partie après `#plan=`). */
export async function encoderPlan(nom: string, convoyeurs: readonly Convoyeur[]): Promise<string> {
  const json = JSON.stringify({ nom, plan: JSON.parse(exporterPlan(arrondir(convoyeurs))) })
  const compresse = await transformer(
    new TextEncoder().encode(json),
    new CompressionStream('deflate-raw'),
  )
  return versBase64Url(compresse)
}

/** Décode un lien de partage ; lève ErreurFichierPlan si le lien est abîmé. */
export async function decoderPlan(code: string): Promise<{ nom: string; convoyeurs: Convoyeur[] }> {
  let json: unknown
  try {
    const octets = await transformer(
      depuisBase64Url(code.trim()),
      new DecompressionStream('deflate-raw'),
    )
    json = JSON.parse(new TextDecoder().decode(octets))
  } catch {
    throw new ErreurFichierPlan('Ce lien de partage est incomplet ou abîmé. Recopiez-le en entier.')
  }
  const { nom, plan } = (json ?? {}) as { nom?: unknown; plan?: unknown }
  return {
    nom: typeof nom === 'string' && nom.trim() ? nom : 'Plan partagé',
    convoyeurs: importerPlan(JSON.stringify(plan)),
  }
}

/** Adresse complète à partager, à partir de l'adresse actuelle de l'application. */
export function lienDePartage(adresseApplication: string, code: string): string {
  const url = new URL(adresseApplication)
  url.search = ''
  url.hash = PREFIXE + code
  return url.toString()
}

/** Code de plan présent dans l'adresse (après `#plan=`), ou null. */
export function codeDansAdresse(hash: string): string | null {
  const h = hash.startsWith('#') ? hash.slice(1) : hash
  return h.startsWith(PREFIXE) ? h.slice(PREFIXE.length) : null
}
