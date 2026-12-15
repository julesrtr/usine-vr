import { createXRStore } from '@react-three/xr'

/**
 * Session WebXR unique de l'application.
 * - On propose une session VR (pas AR) : sur Quest, `true` offrirait le mode passthrough.
 * - L'émulateur intégré est désactivé : on installe le nôtre (voir emulateur.ts).
 * - Manettes et mains sont actives (les mains servent de solution de repli).
 */
export const magasinXR = createXRStore({
  offerSession: 'immersive-vr',
  emulate: false,
  frameRate: 'high',
  controller: true,
  hand: true,
})
