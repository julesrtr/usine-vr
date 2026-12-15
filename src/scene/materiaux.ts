import { DoubleSide, MeshStandardMaterial } from 'three'

/**
 * Matériaux PBR partagés (une seule instance chacun : moins d'appels de dessin et de
 * mémoire sur le Quest). Les matériaux animés (bande, rouleaux) sont clonés par convoyeur.
 */
export const materiaux = {
  chassis: new MeshStandardMaterial({ color: '#2f4a66', metalness: 0.45, roughness: 0.42 }),
  acierGalva: new MeshStandardMaterial({ color: '#a7afb6', metalness: 0.85, roughness: 0.38 }),
  rive: new MeshStandardMaterial({ color: '#c8ced3', metalness: 0.9, roughness: 0.25 }),
  semelle: new MeshStandardMaterial({ color: '#5b6168', metalness: 0.6, roughness: 0.6 }),
  moteur: new MeshStandardMaterial({ color: '#3a4652', metalness: 0.5, roughness: 0.45 }),
  moteurCapot: new MeshStandardMaterial({ color: '#1f6fb2', metalness: 0.4, roughness: 0.4 }),
  jauneSecurite: new MeshStandardMaterial({ color: '#f2b705', metalness: 0.1, roughness: 0.5 }),
  rougeArret: new MeshStandardMaterial({
    color: '#d62828',
    roughness: 0.35,
    emissive: '#5a0000',
    emissiveIntensity: 0.4,
  }),
  litBande: new MeshStandardMaterial({ color: '#6b7178', metalness: 0.7, roughness: 0.5 }),
  empreinte: {
    selection: new MeshStandardMaterial({
      color: '#2f80ed',
      transparent: true,
      opacity: 0.35,
      emissive: '#2f80ed',
      emissiveIntensity: 0.4,
      depthWrite: false,
      side: DoubleSide,
    }),
    conflit: new MeshStandardMaterial({
      color: '#e5383b',
      transparent: true,
      opacity: 0.45,
      emissive: '#e5383b',
      emissiveIntensity: 0.6,
      depthWrite: false,
      side: DoubleSide,
    }),
    apercu: new MeshStandardMaterial({
      color: '#2fbf71',
      transparent: true,
      opacity: 0.35,
      emissive: '#2fbf71',
      emissiveIntensity: 0.5,
      depthWrite: false,
      side: DoubleSide,
    }),
  },
  portEntree: new MeshStandardMaterial({
    color: '#2fbf71',
    emissive: '#2fbf71',
    emissiveIntensity: 0.6,
  }),
  portSortie: new MeshStandardMaterial({
    color: '#ff8c42',
    emissive: '#ff8c42',
    emissiveIntensity: 0.6,
  }),
}
