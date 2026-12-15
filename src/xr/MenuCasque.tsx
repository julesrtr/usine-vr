import { useState } from 'react'
import { Text } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { IfInSessionMode, XRSpace, useXRInputSourceState } from '@react-three/xr'
import { CATALOGUE } from '../domaine/catalogue'
import { basculerSimulation, commencerPlacement, echapper } from '../etat/actions'
import { useInterface } from '../etat/interface'
import { magasinPlan } from '../etat/magasins'
import { POLICE } from '../scene/police'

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
  // Réagit dès l'appui sur la gâchette : un « clic » exige un relâchement rapide, et un
  // appui un peu long ne déclenchait rien (décision 0010).
  const clic = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    surClic()
  }
  return (
    <group position={[x, y, 0]}>
      <mesh
        name={`menu:${texte}`}
        onPointerDown={clic}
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
        raycast={() => null}
      >
        {texte}
      </Text>
    </group>
  )
}

function Panneau() {
  const outil = useInterface((s) => s.outil)
  const sim = useInterface((s) => s.simulation)
  const majSimulation = useInterface((s) => s.majSimulation)
  const majAideCasque = useInterface((s) => s.majAideCasque)
  const pas = BOUTON.l + BOUTON.ecart
  const col = (i: number) => -1.5 * pas + i * pas
  const ligne = (j: number) => 0.045 - j * (BOUTON.h + BOUTON.ecart)

  const etat =
    outil.type === 'placement'
      ? `Visez le sol et appuyez sur la gâchette pour poser.`
      : 'Ajouter un convoyeur :'

  return (
    <group>
      <mesh position={[0, 0.0, -0.006]} raycast={() => null}>
        <boxGeometry args={[4 * pas + 0.014, 0.16, 0.004]} />
        <meshStandardMaterial color="#0f1a26" transparent opacity={0.9} roughness={0.6} />
      </mesh>
      <Text
        font={POLICE}
        fontSize={0.0105}
        color="#9fd0ff"
        position={[0, 0.07, 0]}
        maxWidth={4 * pas}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        raycast={() => null}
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
      <Bouton
        texte={outil.type === 'placement' ? 'Arrêter' : 'Aide'}
        x={col(3)}
        y={ligne(0)}
        surClic={outil.type === 'placement' ? echapper : () => majAideCasque(true)}
      />
      <Bouton
        texte={sim.enMarche ? 'Pause' : 'Lancer'}
        x={col(0)}
        y={ligne(1)}
        actif={sim.enMarche}
        surClic={basculerSimulation}
      />
      {([1, 10, 60] as const).map((a, i) => (
        <Bouton
          key={a}
          texte={`×${a}`}
          x={col(1 + i)}
          y={ligne(1)}
          actif={sim.acceleration === a}
          surClic={() => majSimulation({ acceleration: a })}
        />
      ))}
      <Bouton
        texte="Annuler"
        x={col(0)}
        y={ligne(2)}
        surClic={() => magasinPlan.getState().annuler()}
      />
      <Bouton
        texte="Rétablir"
        x={col(1)}
        y={ligne(2)}
        surClic={() => magasinPlan.getState().retablir()}
      />
    </group>
  )
}

/** Panneau d'accueil devant le joueur (suit le joueur ; « Compris » le ferme, « Aide » le rouvre). */
export function AccueilCasque() {
  const visible = useInterface((s) => s.aideCasque)
  const majAideCasque = useInterface((s) => s.majAideCasque)
  const fermer = () => majAideCasque(false)
  if (!visible) return null
  const lignes = [
    'Manette droite : visez un convoyeur, gâchette pour le choisir.',
    'Gardez la gâchette enfoncée pour le déplacer : il s’emboîte tout seul.',
    'Au-dessus du convoyeur : Tourner, Dupliquer, Supprimer.',
    'Menu sur la main gauche : ajouter un convoyeur, lancer la simulation.',
    'Joystick gauche : marcher. Joystick droit : tourner,',
    'ou vers l’avant puis relâché : se téléporter (anneau vert).',
  ]
  return (
    <group position={[0, 1.45, -1.5]}>
      <mesh position-z={-0.01} raycast={() => null}>
        <planeGeometry args={[1.25, 0.78]} />
        <meshBasicMaterial color="#0f1a26" transparent opacity={0.92} />
      </mesh>
      <Text
        font={POLICE}
        fontSize={0.06}
        color="#f2b705"
        position-y={0.3}
        anchorX="center"
        anchorY="middle"
        raycast={() => null}
      >
        Bienvenue dans l’atelier
      </Text>
      {lignes.map((l, i) => (
        <Text
          key={l}
          font={POLICE}
          fontSize={0.034}
          color="#ffffff"
          position={[-0.56, 0.19 - i * 0.065, 0]}
          anchorX="left"
          anchorY="middle"
          raycast={() => null}
        >
          {l}
        </Text>
      ))}
      <group position={[0, -0.3, 0]}>
        <mesh
          name="action:Compris"
          onPointerDown={(e: ThreeEvent<PointerEvent>) => (e.stopPropagation(), fermer())}
        >
          <boxGeometry args={[0.34, 0.1, 0.02]} />
          <meshStandardMaterial color="#f2b705" />
        </mesh>
        <Text
          font={POLICE}
          fontSize={0.045}
          color="#14202e"
          position-z={0.012}
          anchorX="center"
          anchorY="middle"
          raycast={() => null}
        >
          Compris
        </Text>
      </group>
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
          <group
            name="menu-casque"
            position={[0.02, 0.14, -0.04]}
            rotation={[-Math.PI / 3.2, 0, 0]}
          >
            <Panneau />
          </group>
        </XRSpace>
      )}
    </IfInSessionMode>
  )
}
