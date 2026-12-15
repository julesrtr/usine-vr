import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { TeleportTarget, XROrigin, useXRControllerLocomotion } from '@react-three/xr'
import type { Group, Vector3 } from 'three'
import { config, enMetresParSeconde } from '../config'

/** Point d’arrivée dans le casque (m) : face au plan, à quelques pas de la ligne d’exemple. */
const POINT_ARRIVEE: [number, number, number] = [0, 0, 7]

type Props = {
  /** Surfaces où l'on peut se téléporter (le sol). */
  children: ReactNode
}

/**
 * Déplacements dans le casque :
 * - joystick gauche : marcher (vitesse de marche d'un opérateur, config/simulation.yaml) ;
 * - joystick droit : tourner par crans (confortable, évite le mal des transports) ;
 * - joystick droit vers l'avant puis relâcher : arc de téléportation vers le sol.
 */
export function Deplacement({ children }: Props) {
  const origine = useRef<Group>(null)
  const vitesse = enMetresParSeconde(config.simulation.p('vitesseMarcheOperateur'))

  useXRControllerLocomotion(origine, { speed: vitesse }, { type: 'snap' }, 'left')

  useEffect(() => {
    // Accès pour les tests de bout en bout (développement seulement).
    if (import.meta.env.DEV)
      (window as unknown as { __origineXR?: unknown }).__origineXR = origine.current
  }, [])

  const teleporter = useCallback((point: Vector3) => {
    origine.current?.position.set(point.x, 0, point.z)
  }, [])

  return (
    <>
      <XROrigin ref={origine} position={POINT_ARRIVEE} />
      <TeleportTarget onTeleport={teleporter}>{children}</TeleportTarget>
    </>
  )
}
