import { useState } from 'react'
import { Text } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { IfInSessionMode, XRSpace, useXRInputSourceState } from '@react-three/xr'
import { CATALOGUE } from '../domaine/catalogue'
import {
  PIVOT_RAPIDE,
  basculerSimulation,
  commencerPlacement,
  dupliquerSelection,
  echapper,
  pivoter,
  supprimerSelection,
} from '../etat/actions'
import { useInterface } from '../etat/interface'
import { magasinPlan } from '../etat/magasins'
import { usePlan } from '../etat/plan'
import { POLICE } from '../scene/Editeur'

/** Dimensions du menu (m) : à l'échelle de la main, lisible à 40 cm. */
const BOUTON = { l: 0.072, h: 0.034, ecart: 0.006 }

function Bouton({
  texte,
  x,
  y,
  largeur = BOUTON.l,
  actif = false,
  danger = false,
  surClic,
}: {
  texte: string
  x: number
  y: number
  largeur?: number
  actif?: boolean
  danger?: boolean
  surClic: () => void
}) {
  const [survol, setSurvol] = useState(false)
  const fond = actif
    ? '#f2b705'
    : danger
      ? survol
        ? '#e5383b'
        : '#7a2326'
      : survol
        ? '#3b5878'
        : '#22364d'
  const clic = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    surClic()
  }
  return (
    <group position={[x, y, 0]}>
      <mesh
        onClick={clic}
        onPointerOver={(e) => (e.stopPropagation(), setSurvol(true))}
        onPointerOut={() => setSurvol(false)}
      >
        <boxGeometry args={[largeur, BOUTON.h, 0.008]} />
        <meshStandardMaterial color={fond} roughness={0.5} />
      </mesh>
      <Text
        font={POLICE}
        fontSize={0.0115}
        color={actif ? '#14202e' : '#ffffff'}
        position-z={0.0045}
        maxWidth={largeur - 0.006}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
      >
        {texte}
      </Text>
    </group>
  )
}

function Panneau() {
  const selection = usePlan(magasinPlan, (s) => s.convoyeurs.find((c) => c.id === s.selection))
  const outil = useInterface((s) => s.outil)
  const sim = useInterface((s) => s.simulation)
  const majSimulation = useInterface((s) => s.majSimulation)
  const pas = BOUTON.l + BOUTON.ecart
  const col = (i: number) => -1.5 * pas + i * pas
  const ligne = (j: number) => 0.06 - j * (BOUTON.h + BOUTON.ecart)

  const etat =
    outil.type === 'placement'
      ? `Pose : ${outil.modele.titre}. Gâchette sur le sol pour poser.`
      : selection
        ? `Sélection : ${selection.nom}`
        : 'Visez un convoyeur et appuyez sur la gâchette.'

  return (
    <group>
      <mesh position={[0, 0.005, -0.006]}>
        <boxGeometry args={[4 * pas + 0.014, 0.175, 0.004]} />
        <meshStandardMaterial color="#0f1a26" transparent opacity={0.9} roughness={0.6} />
      </mesh>
      <Text
        font={POLICE}
        fontSize={0.0105}
        color="#9fd0ff"
        position={[0, 0.0835, 0]}
        maxWidth={4 * pas}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
      >
        {etat}
      </Text>
      {CATALOGUE.slice(0, 3).map((m, i) => (
        <Bouton
          key={m.cle}
          texte={m.forme === 'courbe' ? 'Courbe' : m.transport === 'bande' ? 'Bande' : 'Rouleaux'}
          x={col(i)}
          y={ligne(0)}
          actif={outil.type === 'placement' && outil.modele.cle === m.cle}
          surClic={() => commencerPlacement(m)}
        />
      ))}
      <Bouton texte="Annuler la pose" x={col(3)} y={ligne(0)} surClic={echapper} />
      <Bouton
        texte="Tourner à gauche"
        x={col(0)}
        y={ligne(1)}
        surClic={() => pivoter(PIVOT_RAPIDE())}
      />
      <Bouton
        texte="Tourner à droite"
        x={col(1)}
        y={ligne(1)}
        surClic={() => pivoter(-PIVOT_RAPIDE())}
      />
      <Bouton texte="Dupliquer" x={col(2)} y={ligne(1)} surClic={dupliquerSelection} />
      <Bouton texte="Supprimer" x={col(3)} y={ligne(1)} danger surClic={supprimerSelection} />
      <Bouton
        texte={sim.enMarche ? 'Pause' : 'Lancer'}
        x={col(0)}
        y={ligne(2)}
        actif={sim.enMarche}
        surClic={basculerSimulation}
      />
      {([1, 10, 60] as const).map((a, i) => (
        <Bouton
          key={a}
          texte={`×${a}`}
          x={col(1 + i)}
          y={ligne(2)}
          actif={sim.acceleration === a}
          surClic={() => majSimulation({ acceleration: a })}
        />
      ))}
      <Bouton
        texte="Annuler"
        x={col(0)}
        y={ligne(3)}
        surClic={() => magasinPlan.getState().annuler()}
      />
      <Bouton
        texte="Rétablir"
        x={col(1)}
        y={ligne(3)}
        surClic={() => magasinPlan.getState().retablir()}
      />
    </group>
  )
}

/** Menu attaché à la manette gauche ; on le vise avec la manette droite. */
export function MenuCasque() {
  const gauche = useXRInputSourceState('controller', 'left')
  return (
    <IfInSessionMode allow="immersive-vr">
      {gauche && (
        <XRSpace space={gauche.inputSource.gripSpace ?? gauche.inputSource.targetRaySpace}>
          <group position={[0.02, 0.1, -0.02]} rotation={[-Math.PI / 3.2, 0, 0]}>
            <Panneau />
          </group>
        </XRSpace>
      )}
    </IfInSessionMode>
  )
}
