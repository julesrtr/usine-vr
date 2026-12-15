import { defineConfig } from '@playwright/test'

// Rendu WebGL logiciel (SwiftShader) : pas de carte graphique en CI ni dans l'espace de travail.
const argsWebGL = [
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
]

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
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
