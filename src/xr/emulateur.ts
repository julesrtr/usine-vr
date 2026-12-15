/**
 * Émulateur de casque Meta Quest 3 (IWER) pour développer sans casque.
 *
 * Pourquoi un module à nous : @react-three/xr 6.6.32 installe IWER sans
 * `forceInstall`, et IWER 2.9 refuse alors de s'installer dans Chrome, qui
 * expose déjà `navigator.xr`. Voir docs/decisions/0006-emulateur-iwer.md.
 *
 * Actif seulement en développement (`npm run dev`), sur localhost, quand
 * aucun vrai casque n'est disponible. Le build de production ne le contient pas.
 */
export async function installerEmulateurSiBesoin(): Promise<void> {
  if (!import.meta.env.DEV) return
  if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) return
  if (new URLSearchParams(window.location.search).has('sans-emulateur')) return

  const vrNative = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)
  if (vrNative) return

  const [{ XRDevice, metaQuest3 }, { DevUI }] = await Promise.all([
    import('iwer'),
    import('@iwer/devui'),
  ])
  const casque = new XRDevice(metaQuest3)
  casque.ipd = 0 // image unique, plus lisible sur un écran d'ordinateur
  casque.installRuntime({ forceInstall: true })
  // ?sans-devui : les tests pilotent eux-mêmes les manettes (la DevUI réimposerait sa pose).
  if (!new URLSearchParams(window.location.search).has('sans-devui')) casque.installDevUI(DevUI)
  // Accès pour les tests de bout en bout (développement seulement).
  ;(window as unknown as { __casqueEmule?: unknown }).__casqueEmule = casque
}
