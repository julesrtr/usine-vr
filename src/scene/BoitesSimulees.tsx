import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, Color, MeshStandardMaterial, Object3D, type InstancedMesh } from 'three'
import { config, enMetres } from '../config'
import { poseSurTrajet } from '../domaine/convoyeur'
import { useInterface } from '../etat/interface'
import {
  magasinPlan,
  parametresFlux,
  publierIndicateurs,
  simulationCourante,
} from '../etat/magasins'
import { avancer } from '../simulation/flux'
import { textureCarton } from './textures'

/** Nombre maximal de boîtes affichées (une seule instance de dessin pour toutes). */
const BOITES_MAX = 600
const BLANC = new Color('#ffffff')
const ACCUMULEE = new Color('#ffb38a')

/**
 * Avance la simulation à chaque image (selon l'accélération choisie) et affiche les
 * boîtes en carton aux vraies dimensions du lot choisi.
 */
export function BoitesSimulees() {
  const ref = useRef<InstancedMesh>(null)
  const lot = useInterface((s) => s.simulation.lot)
  const dims = useMemo(() => {
    const p = (cle: string) => enMetres(config.produits.p(`boite${lot}${cle}`))
    return { L: p('Longueur'), l: p('Largeur'), h: p('Hauteur') }
  }, [lot])
  const geometrie = useMemo(() => new BoxGeometry(dims.L, dims.h, dims.l), [dims])
  const materiau = useMemo(
    () => new MeshStandardMaterial({ map: textureCarton(lot), roughness: 0.85, metalness: 0 }),
    [lot],
  )
  useEffect(() => () => geometrie.dispose(), [geometrie])
  useEffect(() => () => materiau.dispose(), [materiau])

  const aide = useMemo(() => new Object3D(), [])
  const dernierePublication = useRef(0)

  useFrame((_, delta) => {
    const { simulation } = useInterface.getState()
    const convoyeurs = magasinPlan.getState().convoyeurs
    if (simulation.enMarche) {
      simulationCourante.etat = avancer(
        simulationCourante.etat,
        convoyeurs,
        Math.min(delta, 0.1) * simulation.acceleration,
        parametresFlux(simulation.lot, simulation.intervalle),
      )
      dernierePublication.current += delta
      if (dernierePublication.current > 0.25) {
        dernierePublication.current = 0
        publierIndicateurs()
      }
    }
    const m = ref.current
    if (!m) return
    const parId = new Map(convoyeurs.map((c) => [c.id, c]))
    let n = 0
    for (const b of simulationCourante.etat.boites) {
      const c = parId.get(b.convoyeur)
      if (!c || n >= BOITES_MAX) continue
      const p = poseSurTrajet(c, b.s)
      aide.position.set(p.x, c.hauteur + dims.h / 2 + 0.001, p.z)
      aide.rotation.set(0, p.cap, 0)
      aide.updateMatrix()
      m.setMatrixAt(n, aide.matrix)
      m.setColorAt(n, b.bloquee ? ACCUMULEE : BLANC)
      n++
    }
    m.count = n
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={ref}
      args={[geometrie, materiau, BOITES_MAX]}
      frustumCulled={false}
      raycast={() => null}
      castShadow={false}
      receiveShadow
    />
  )
}
