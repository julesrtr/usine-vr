// Copie dans public/ les ressources normalement téléchargées depuis un CDN, pour que
// l'application marche sans internet (voir docs/decisions/0007-manettes-hors-ligne.md) :
// - modèles et descriptions des manettes (@react-three/xr) ;
// - police du texte 3D (troika-three-text, sinon résolue depuis cdn.jsdelivr.net).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const SOURCE = 'node_modules/@webxr-input-profiles/assets/dist/profiles'
const CIBLE = 'public/profils-manettes'

// Quest 3 et 3S : meta-quest-touch-plus. Les autres servent de repli.
const PROFILS = [
  'meta-quest-touch-plus',
  'meta-quest-touch-pro',
  'oculus-touch-v3',
  'generic-trigger', // profil par défaut de @react-three/xr
  'generic-hand', // suivi des mains
]

rmSync(CIBLE, { recursive: true, force: true })
mkdirSync(CIBLE, { recursive: true })

const listeComplete = JSON.parse(readFileSync(join(SOURCE, 'profilesList.json'), 'utf8'))
const liste = {}
for (const id of PROFILS) {
  if (!listeComplete[id]) throw new Error(`Profil de manette inconnu : ${id}`)
  liste[id] = listeComplete[id]
  cpSync(join(SOURCE, id), join(CIBLE, id), { recursive: true })
}
writeFileSync(join(CIBLE, 'profilesList.json'), JSON.stringify(liste, null, 2))
console.log(`Profils de manettes copiés dans ${CIBLE} : ${PROFILS.join(', ')}`)

// Police Inter (licence SIL OFL), graisses normale et demi-grasse, jeu latin (accents inclus).
const POLICES = 'public/polices'
rmSync(POLICES, { recursive: true, force: true })
mkdirSync(POLICES, { recursive: true })
for (const graisse of ['400', '600']) {
  cpSync(
    `node_modules/@fontsource/inter/files/inter-latin-${graisse}-normal.woff`,
    join(POLICES, `inter-${graisse}.woff`),
  )
}
console.log(`Polices copiées dans ${POLICES}`)
