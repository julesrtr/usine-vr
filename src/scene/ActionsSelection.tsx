import { useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Vector3, type Group } from 'three'
import { Billboard, Html, Text } from '@react-three/drei'
import { useXR } from '@react-three/xr'
import { milieu, type Convoyeur } from '../domaine/convoyeur'
import { PIVOT_RAPIDE, dupliquerSelection, pivoter, supprimerSelection } from '../etat/actions'
import { useInterface } from '../etat/interface'
import { POLICE } from './police'

/**
 * Boutons d'action affichés au-dessus du convoyeur sélectionné : le même geste partout
 * (souris, vue en plan, casque) pour tourner, dupliquer ou supprimer.
 * Sur ordinateur : vrais boutons HTML (nets, accessibles). Dans le casque : panneau 3D.
 */
export function ActionsSelection({ c }: { c: Convoyeur }) {
  const enSession = useXR((s) => s.session != null)
  const glisse = useInterface((s) => s.glisse)
  if (glisse) return null
  const m = milieu(c)
  return enSession ? (
    <PanneauCasque c={c} cible={m} />
  ) : (
    <Html position={[m.x, c.hauteur + 0.5, m.z]} center zIndexRange={[5, 0]}>
      <div className="actions-convoyeur" role="toolbar" aria-label={`Actions sur ${c.nom}`}>
        <strong>{c.nom}</strong>
        <button onClick={() => pivoter(PIVOT_RAPIDE())} title="Tourner de 90° vers la gauche (R)">
          ↺ Tourner
        </button>
        <button
          onClick={() => pivoter(-PIVOT_RAPIDE())}
          title="Tourner de 90° vers la droite (Maj+R)"
        >
          Tourner ↻
        </button>
        <button onClick={dupliquerSelection} title="Dupliquer (Ctrl+D)">
          Dupliquer
        </button>
        <button className="danger" onClick={supprimerSelection} title="Supprimer (Suppr)">
          Supprimer
        </button>
      </div>
    </Html>
  )
}

const BOUTON = { l: 0.2, h: 0.075 }

function BoutonCasque({
  texte,
  x,
  danger = false,
  surClic,
}: {
  texte: string
  x: number
  danger?: boolean
  surClic: () => void
}) {
  const [survol, setSurvol] = useState(false)
  const fond = danger ? (survol ? '#e5383b' : '#9b1c1c') : survol ? '#f2b705' : '#22364d'
  return (
    <group position={[x, -0.03, 0]}>
      <mesh
        name={`action:${texte}`}
        // Dès l'appui (un clic exige un relâchement rapide, voir MenuCasque).
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          surClic()
        }}
        onPointerOver={(e) => (e.stopPropagation(), setSurvol(true))}
        onPointerOut={() => setSurvol(false)}
      >
        <boxGeometry args={[BOUTON.l, BOUTON.h, 0.012]} />
        <meshStandardMaterial color={fond} roughness={0.5} />
      </mesh>
      <Text
        font={POLICE}
        fontSize={0.026}
        color={survol && !danger ? '#14202e' : '#ffffff'}
        position-z={0.008}
        anchorX="center"
        anchorY="middle"
        raycast={() => null}
      >
        {texte}
      </Text>
    </group>
  )
}

const tete = new Vector3()

/**
 * Panneau 3D toujours lisible : à environ 1,3 m devant le joueur, dans la direction du
 * convoyeur choisi, un peu sous les yeux. Il reste à portée de rayon même si le
 * convoyeur est loin.
 */
function PanneauCasque({ c, cible }: { c: Convoyeur; cible: { x: number; z: number } }) {
  const pas = BOUTON.l + 0.03
  const groupe = useRef<Group>(null)
  const gl = useThree((s) => s.gl)
  useFrame(() => {
    const g = groupe.current
    if (!g) return
    gl.xr.getCamera().getWorldPosition(tete)
    const dx = cible.x - tete.x
    const dz = cible.z - tete.z
    const d = Math.hypot(dx, dz) || 1
    const distance = Math.min(1.3, Math.max(0.6, d - 0.4))
    g.position.set(tete.x + (dx / d) * distance, tete.y - 0.35, tete.z + (dz / d) * distance)
  })
  return (
    <group ref={groupe}>
      <Billboard lockX lockZ>
        <mesh position={[0, 0.01, -0.008]} raycast={() => null}>
          <planeGeometry args={[4 * pas + 0.05, 0.2]} />
          <meshBasicMaterial color="#0f1a26" transparent opacity={0.88} />
        </mesh>
        <Text
          font={POLICE}
          fontSize={0.034}
          color="#ffffff"
          position-y={0.055}
          anchorX="center"
          anchorY="middle"
          raycast={() => null}
        >
          {c.nom}
        </Text>
        <BoutonCasque
          texte="Tourner à gauche"
          x={-1.5 * pas}
          surClic={() => pivoter(PIVOT_RAPIDE())}
        />
        <BoutonCasque
          texte="Tourner à droite"
          x={-0.5 * pas}
          surClic={() => pivoter(-PIVOT_RAPIDE())}
        />
        <BoutonCasque texte="Dupliquer" x={0.5 * pas} surClic={dupliquerSelection} />
        <BoutonCasque texte="Supprimer" x={1.5 * pas} danger surClic={supprimerSelection} />
      </Billboard>
    </group>
  )
}
