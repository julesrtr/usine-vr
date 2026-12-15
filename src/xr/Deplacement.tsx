import { useEffect, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  XROrigin,
  XRSpace,
  useXR,
  useXRControllerLocomotion,
  useXRInputSourceState,
} from '@react-three/xr'
import { Vector3, type Group, type Mesh } from 'three'
import { config, enMetresParSeconde } from '../config'
import { AccueilCasque, MenuCasque } from './MenuCasque'

/** Point d’arrivée dans le casque (m) : face au plan, à quelques pas de la ligne d’exemple. */
const POINT_ARRIVEE: [number, number, number] = [0, 0, 7]

/** Seuils du joystick droit pour viser (poussé vers l'avant) puis se téléporter (relâché). */
const SEUIL_VISEE = -0.6
const SEUIL_RELACHE = -0.25
/** Portée maximale de la téléportation (m), pour ne pas se perdre dans le bâtiment. */
const PORTEE_MAX = 20

type Props = { children: ReactNode }

const avant = new Vector3()
const position = new Vector3()
const tete = new Vector3()

/**
 * Déplacements dans le casque :
 * - joystick gauche : marcher (vitesse de marche d'un opérateur, config/simulation.yaml) ;
 * - joystick droit gauche/droite : tourner par crans ;
 * - joystick droit vers l'avant : viser le sol (anneau vert), relâcher pour s'y téléporter.
 *
 * La téléportation est faite ici plutôt qu'avec le pointeur de téléportation intégré : ce
 * dernier restait actif en permanence et désactivait le rayon de sélection (décision 0010).
 */
export function Deplacement({ children }: Props) {
  const origine = useRef<Group>(null)
  const cible = useRef<Mesh>(null)
  /** Repère du rayon de la manette droite (position et direction de visée). */
  const rayon = useRef<Group>(null)
  const enVisee = useRef(false)
  const vitesse = enMetresParSeconde(config.simulation.p('vitesseMarcheOperateur'))
  const droite = useXRInputSourceState('controller', 'right')
  const gl = useThree((s) => s.gl)

  useXRControllerLocomotion(origine, { speed: vitesse }, { type: 'snap' }, 'left')

  // La bibliothèque XR place le joueur (vue, manettes, rayons) dans le parent de la caméra
  // de la scène : pendant la session, on rattache donc cette caméra à l'origine du joueur.
  // Sans cela, marcher et se téléporter ne déplaçaient rien et les rayons partaient du
  // centre du bâtiment (décision 0010).
  const camera = useThree((s) => s.camera)
  const enSession = useXR((s) => s.session != null)
  useEffect(() => {
    const o = origine.current
    if (!o || !enSession) return
    const parent = camera.parent
    o.add(camera)
    return () => {
      o.remove(camera)
      parent?.add(camera)
    }
  }, [camera, enSession])

  useEffect(() => {
    // Accès pour les tests de bout en bout (développement seulement).
    if (import.meta.env.DEV) {
      const w = window as unknown as { __origineXR?: unknown; __rayonDroit?: () => unknown }
      w.__origineXR = origine.current
      w.__rayonDroit = () => rayon.current
    }
  }, [])

  useFrame(() => {
    const anneau = cible.current
    const o = origine.current
    const manette = rayon.current
    const y = droite?.inputSource.gamepad?.axes[3] ?? 0
    if (!anneau || !o || !manette) return

    if (y < SEUIL_VISEE) {
      // Rayon de la manette vers le sol (y = 0).
      manette.getWorldPosition(position)
      avant.set(0, 0, -1).transformDirection(manette.matrixWorld)
      const t = avant.y < -0.05 ? -position.y / avant.y : Infinity
      const valide = Number.isFinite(t) && t * Math.hypot(avant.x, avant.z) <= PORTEE_MAX
      anneau.visible = valide
      if (valide) anneau.position.set(position.x + avant.x * t, 0.02, position.z + avant.z * t)
      enVisee.current = valide
      return
    }
    if (enVisee.current && y > SEUIL_RELACHE) {
      // On place la tête (et non l'origine) sur la cible.
      tete.copy(gl.xr.getCamera().position).applyMatrix4(o.matrixWorld)
      o.position.x += anneau.position.x - tete.x
      o.position.z += anneau.position.z - tete.z
    }
    enVisee.current = false
    anneau.visible = false
  })

  return (
    <>
      {/* Tout ce qui suit le joueur (rayon, menu de la main) doit être dans l'origine. */}
      <XROrigin ref={origine} position={POINT_ARRIVEE}>
        {droite && (
          <XRSpace space={droite.inputSource.targetRaySpace}>
            <group ref={rayon} />
          </XRSpace>
        )}
        <MenuCasque />
        {enSession && <AccueilCasque />}
      </XROrigin>
      {children}
      <mesh ref={cible} rotation-x={-Math.PI / 2} visible={false} raycast={() => null}>
        <ringGeometry args={[0.22, 0.3, 40]} />
        <meshBasicMaterial color="#2fbf71" transparent opacity={0.9} depthWrite={false} />
      </mesh>
    </>
  )
}
