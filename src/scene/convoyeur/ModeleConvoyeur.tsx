import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
  type InstancedMesh,
  type Material,
  type Matrix4,
} from 'three'
import type { Convoyeur } from '../../domaine/convoyeur'
import { useInterface } from '../../etat/interface'
import { materiaux } from '../materiaux'
import { textureBande, textureRouleau } from '../textures'
import { construirePieces } from './construction'

export type ModeAffichage = 'normal' | 'selection' | 'conflit' | 'apercu' | 'raccord'

// Géométries unitaires partagées (mises à l'échelle par les matrices d'instance).
const BOITE = new BoxGeometry(1, 1, 1)
const CYLINDRE = new CylinderGeometry(1, 1, 1, 14, 1)
const MOTEUR = new CylinderGeometry(0.07, 0.07, 0.25, 20)
const REDUCTEUR = new BoxGeometry(0.16, 0.14, 0.14)
const BOITIER_ARRET = new BoxGeometry(0.08, 0.1, 0.08)
const CHAMPIGNON = new CylinderGeometry(0.028, 0.028, 0.03, 20)
const DISQUE = new CylinderGeometry(0.11, 0.11, 0.01, 28)
const FLECHE = (() => {
  const g = new BufferGeometry()
  g.setAttribute(
    'position',
    new Float32BufferAttribute([0.07, 0, 0, -0.05, 0, -0.016, -0.05, 0, 0.016], 3),
  )
  g.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
  return g
})()

function Repetition({
  geometrie,
  materiau,
  matrices,
  ombre = true,
}: {
  geometrie: BufferGeometry
  materiau: Material
  matrices: Matrix4[]
  ombre?: boolean
}) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    matrices.forEach((mat, i) => m.setMatrixAt(i, mat))
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [matrices])
  if (matrices.length === 0) return null
  return (
    <instancedMesh
      ref={ref}
      args={[geometrie, materiau, matrices.length]}
      castShadow={ombre}
      receiveShadow
    />
  )
}

/** Clé des paramètres qui changent la forme (pas la position) : évite de tout reconstruire en glissant. */
const cleForme = (c: Convoyeur) =>
  [c.transport, c.forme, c.longueur, c.largeur, c.hauteur, c.rayon, c.angle, c.sens].join('|')

type Props = { c: Convoyeur; mode: ModeAffichage }

/** Convoyeur paramétrique complet : châssis, pieds, rouleaux ou bande, rives, moteur, sécurité. */
export const ModeleConvoyeur = memo(function ModeleConvoyeur({ c, mode }: Props) {
  const forme = cleForme(c)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reconstruit seulement si la forme change
  const pieces = useMemo(() => construirePieces(c), [forme])
  useEffect(
    () => () => {
      for (const g of [
        ...pieces.profils,
        ...pieces.rives,
        pieces.bande,
        pieces.lit,
        pieces.empreinteSol,
      ])
        g?.dispose()
    },
    [pieces],
  )

  // Matériaux animés propres à ce convoyeur (la texture défile selon sa vitesse).
  const anime = useMemo(() => {
    const tRouleau = textureRouleau().clone()
    const tBande = textureBande().clone()
    tBande.repeat.set(2, 1)
    return {
      tRouleau,
      tBande,
      rouleau: new MeshStandardMaterial({ map: tRouleau, metalness: 0.85, roughness: 0.3 }),
      bande: new MeshStandardMaterial({ map: tBande, metalness: 0, roughness: 0.85 }),
    }
  }, [])
  useEffect(
    () => () => {
      anime.tRouleau.dispose()
      anime.tBande.dispose()
      anime.rouleau.dispose()
      anime.bande.dispose()
    },
    [anime],
  )

  const vitesse = c.vitesse
  const rayon = pieces.rRouleau
  useFrame((_, delta) => {
    const sim = useInterface.getState().simulation
    if (!sim.enMarche) return
    const parcouru = vitesse * Math.min(delta, 0.1) * sim.acceleration
    anime.tRouleau.offset.x -= parcouru / (2 * Math.PI * rayon)
    anime.tBande.offset.y -= parcouru / 0.25
  })

  return (
    <group position={[c.x, 0, c.z]} rotation-y={c.rotation}>
      {pieces.profils.map((g, i) => (
        <mesh key={`p${i}`} geometry={g} material={materiaux.chassis} castShadow receiveShadow />
      ))}
      {pieces.rives.map((g, i) => (
        <mesh key={`r${i}`} geometry={g} material={materiaux.rive} castShadow />
      ))}
      {pieces.bande && <mesh geometry={pieces.bande} material={anime.bande} receiveShadow />}
      {pieces.lit && <mesh geometry={pieces.lit} material={materiaux.litBande} />}

      <RouleauxMis rayon={rayon} matrices={pieces.rouleaux} materiau={anime.rouleau} />
      <Repetition geometrie={BOITE} materiau={materiaux.acierGalva} matrices={pieces.pieds} />
      <Repetition geometrie={BOITE} materiau={materiaux.semelle} matrices={pieces.semelles} />
      <Repetition geometrie={BOITE} materiau={materiaux.acierGalva} matrices={pieces.traverses} />
      <Repetition geometrie={BOITE} materiau={materiaux.rive} matrices={pieces.supportsRives} />

      <mesh
        geometry={MOTEUR}
        material={materiaux.moteur}
        matrixAutoUpdate={false}
        matrix={pieces.moteur.corps}
        castShadow
      />
      <mesh
        geometry={REDUCTEUR}
        material={materiaux.moteurCapot}
        matrixAutoUpdate={false}
        matrix={pieces.moteur.reducteur}
        castShadow
      />
      <group matrixAutoUpdate={false} matrix={pieces.arretUrgence}>
        <mesh geometry={BOITIER_ARRET} material={materiaux.jauneSecurite} castShadow />
        <mesh geometry={CHAMPIGNON} material={materiaux.rougeArret} position-y={0.065} />
      </group>
      <Repetition
        geometrie={FLECHE}
        materiau={materiaux.jauneSecurite}
        matrices={pieces.fleches}
        ombre={false}
      />

      {mode !== 'normal' && (
        <>
          <mesh
            geometry={pieces.empreinteSol}
            material={
              mode === 'conflit'
                ? materiaux.empreinte.conflit
                : mode === 'selection'
                  ? materiaux.empreinte.selection
                  : materiaux.empreinte.apercu
            }
            renderOrder={1}
          />
          <mesh geometry={DISQUE} material={materiaux.portEntree} position={[0, 0.008, 0]} />
          <mesh
            geometry={DISQUE}
            material={materiaux.portSortie}
            position={[pieces.sortie.x, 0.008, pieces.sortie.z]}
          />
        </>
      )}
    </group>
  )
})

/** Rouleaux : cylindres unitaires dont on applique le rayon via une matrice d'échelle. */
function RouleauxMis({
  rayon,
  matrices,
  materiau,
}: {
  rayon: number
  matrices: Matrix4[]
  materiau: Material
}) {
  const misesALechelle = useMemo(
    () =>
      matrices.map((m) => {
        const copie = m.clone()
        // L'échelle Y (longueur) est déjà dans la matrice ; on règle X et Z au rayon.
        const e = copie.elements
        for (const i of [0, 1, 2, 8, 9, 10]) e[i] = (e[i] ?? 0) * rayon
        return copie
      }),
    [matrices, rayon],
  )
  return <Repetition geometrie={CYLINDRE} materiau={materiau} matrices={misesALechelle} />
}
