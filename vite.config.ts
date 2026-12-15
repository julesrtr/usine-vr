import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

/**
 * @pmndrs/xr charge son émulateur (≈ 5 Mo avec ses pièces 3D d'exemple) par import
 * dynamique, même quand on le désactive. On le remplace par un module vide en
 * production : on utilise notre propre émulateur (src/xr/emulateur.ts, décision 0006).
 */
function sansEmulateurPmndrs(): Plugin {
  const ID_VIDE = '\0emulateur-pmndrs-vide'
  return {
    name: 'sans-emulateur-pmndrs',
    apply: 'build',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === './emulate.js' && importer?.includes('@pmndrs/xr')) return ID_VIDE
      return null
    },
    load(id) {
      if (id !== ID_VIDE) return null
      return 'export function emulate() { throw new Error("Émulateur exclu du build") }'
    },
  }
}

// Le mode « casque » sert le site en HTTPS sur le réseau local :
// le navigateur du Quest exige HTTPS pour WebXR (sauf sur localhost).
export default defineConfig(({ mode }) => ({
  // Chemin relatif : le même build marche sur GitHub Pages et hors ligne.
  base: './',
  plugins: [react(), sansEmulateurPmndrs(), ...(mode === 'casque' ? [basicSsl()] : [])],
  resolve: {
    dedupe: ['three'],
  },
  define: {
    __VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev'),
    __COMMIT__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? 'local'),
  },
  build: {
    // three.js seul pèse ≈ 700 ko minifié ; le découpage fin viendra avec le contenu.
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
}))
