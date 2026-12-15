import { defineConfig } from '@playwright/test'

// Rendu WebGL logiciel (SwiftShader) : pas de carte graphique en CI ni dans l'espace de travail.
const argsWebGL = [
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
]

export default defineConfig({
  testDir: 'e2e',
  // Rendu 3D logiciel (sans carte graphique) : lent, surtout sur GitHub. Un test à la
  // fois et des délais larges évitent les échecs dus à la lenteur, pas à l'application.
  timeout: process.env.CI ? 150_000 : 60_000,
  expect: { timeout: process.env.CI ? 20_000 : 5_000 },
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    // L'accueil de première visite est déjà « vu » (sauf dans le test qui le vérifie).
    storageState: 'e2e/etat-initial.json',
    viewport: { width: 1600, height: 900 },
    launchOptions: {
      args: argsWebGL,
      // CHROME_PATH permet d'utiliser un Chrome déjà installé (sinon : npx playwright install chromium).
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    },
  },
  webServer: {
    command: 'npx vite --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
