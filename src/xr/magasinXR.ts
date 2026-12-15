import { createXRStore } from '@react-three/xr'

/**
 * Modèles et descriptions des manettes servis par le site lui-même (copiés par
 * scripts/copier-ressources.mjs) : marche sans internet. Décision 0007.
 */
const PROFILS_MANETTES = new URL('profils-manettes/', document.baseURI).href

/**
 * Session WebXR unique de l'application.
 * - On propose une session VR (pas AR) : sur Quest, `true` offrirait le mode passthrough.
 * - L'émulateur intégré est désactivé : on installe le nôtre (voir emulateur.ts).
 * - Manettes (rayon de sélection) et mains (repli) sont actives.
 */
export const magasinXR = createXRStore({
  offerSession: 'immersive-vr',
  emulate: false,
  frameRate: 'high',
  // Rayon seulement : le pointeur de téléportation intégré restait actif et désactivait le
  // rayon (aucune sélection possible), et le pointeur de saisie touchait le menu de la main
  // gauche. La téléportation est faite dans Deplacement.tsx (décision 0010).
  controller: { teleportPointer: false, grabPointer: false },
  hand: true,
  baseAssetPath: PROFILS_MANETTES,
})

// Accès pour les tests de bout en bout (développement seulement).
if (import.meta.env.DEV && typeof window !== 'undefined')
  (window as unknown as { __xr?: unknown }).__xr = magasinXR
