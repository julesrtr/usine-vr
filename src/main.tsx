import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { installerEmulateurSiBesoin } from './xr/emulateur'
import '@fontsource/barlow-semi-condensed/latin-500.css'
import '@fontsource/barlow-semi-condensed/latin-600.css'
import './styles.css'

const racine = document.getElementById('racine')
if (!racine) throw new Error('Élément #racine introuvable dans index.html')

// L'émulateur doit être en place avant que la scène XR ne vérifie la prise en charge de la VR.
await installerEmulateurSiBesoin().catch((e: unknown) => {
  console.warn('Émulateur de casque non installé :', e)
})

createRoot(racine).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
