import { createXRStore } from '@react-three/xr'

/**
 * Modèles et descriptions des manettes servis par le site lui-même (copiés par
 * scripts/copier-profils-manettes.mjs) : marche sans internet. Décision 0007.
 */
const PROFILS_MANETTES = new URL('profils-manettes/', document.baseURI).href

/**
 * Session WebXR unique de l'application.
 * - On propose une session VR (pas AR) : sur Quest, `true` offrirait le mode passthrough.
 * - L'émulateur intégré est désactivé : on installe le nôtre (voir emulateur.ts).
 * - Manettes (avec téléportation) et mains sont actives (les mains servent de repli).
 */
export const magasinXR = createXRStore({
  offerSession: 'immersive-vr',
  emulate: false,
  frameRate: 'high',
  // Arc de téléportation sur les manettes (joystick vers l'avant).
  controller: { teleportPointer: true },
  hand: true,
  baseAssetPath: PROFILS_MANETTES,
})
