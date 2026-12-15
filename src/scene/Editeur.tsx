import { useLayoutEffect, useMemo, useRef } from 'react'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import type { Group, Ray } from 'three'
import { milieu, type Convoyeur, type Pose } from '../domaine/convoyeur'
import { valeursParDefaut } from '../domaine/catalogue'
import { aimanter, chevauchements } from '../domaine/placement'
import { useInterface } from '../etat/interface'
import { magasinPlan, reglagesAimantation } from '../etat/magasins'
import { usePlan } from '../etat/plan'
import { ModeleConvoyeur, type ModeAffichage } from './convoyeur/ModeleConvoyeur'
import { ActionsSelection } from './ActionsSelection'

/** Point où un rayon touche le sol (y = 0), ou null. */
export function surLeSol(ray: Ray): { x: number; z: number } | null {
  if (Math.abs(ray.direction.y) < 1e-6) return null
  const t = -ray.origin.y / ray.direction.y
  if (t < 0) return null
  return { x: ray.origin.x + ray.direction.x * t, z: ray.origin.z + ray.direction.z * t }
}

const pointDe = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
  surLeSol(e.ray) ?? { x: e.point.x, z: e.point.z }

type Capturable = { setPointerCapture?(id: number): void; releasePointerCapture?(id: number): void }

/**
 * Distance parcourue par la souris pendant le clic (pour distinguer un clic d'un glisser de
 * caméra). Les manettes du casque ne la fournissent pas (la lire lève une erreur) : 0.
 */
function deplacementSouris(e: ThreeEvent<MouseEvent>): number {
  try {
    return e.delta
  } catch {
    return 0
  }
}

/** Entrée à donner pour que le milieu du convoyeur tombe sous le pointeur. */
function entreePourMilieu(c: Convoyeur, point: { x: number; z: number }, cap: number): Pose {
  const m = milieu({ ...c, x: 0, z: 0, rotation: cap })
  return { x: point.x - m.x, z: point.z - m.z, cap }
}

/** Convoyeurs du plan, sélection, glisser-déposer avec magnétisme, et pose de nouveaux convoyeurs. */
export function Editeur() {
  const convoyeurs = usePlan(magasinPlan, (s) => s.convoyeurs)
  const selection = usePlan(magasinPlan, (s) => s.selection)
  const outil = useInterface((s) => s.outil)
  const raccord = useInterface((s) => s.raccordEnCours)
  const conflits = useMemo(() => new Set(chevauchements(convoyeurs).flat()), [convoyeurs])

  const modeDe = (c: Convoyeur): ModeAffichage => {
    if (raccord?.avec === c.id) return 'raccord'
    if (conflits.has(c.id)) return 'conflit'
    if (c.id === selection) return 'selection'
    return 'normal'
  }

  // Aperçu du convoyeur en cours de pose.
  const apercu = useMemo<Convoyeur | null>(() => {
    if (outil.type !== 'placement' || !outil.pose) return null
    return {
      id: '__apercu__',
      nom: outil.modele.titre,
      transport: outil.modele.transport,
      forme: outil.modele.forme,
      ...valeursParDefaut(),
      sens: 'gauche',
      x: outil.pose.x,
      z: outil.pose.z,
      rotation: outil.pose.cap,
    }
  }, [outil])

  const enCours = convoyeurs.find((c) => c.id === selection)

  return (
    <>
      {convoyeurs.map((c) => (
        <ConvoyeurInteractif key={c.id} c={c} mode={modeDe(c)} />
      ))}
      {apercu && <Apercu c={apercu} />}
      {enCours && outil.type === 'selection' && <ActionsSelection c={enCours} />}
      <SurfaceDePose />
    </>
  )
}

const ignorerRayon = () => {}

/**
 * Aperçu du convoyeur en cours de pose. Il est sous le pointeur : il doit laisser passer le
 * rayon jusqu'au sol (dans le casque, seul le premier objet touché reçoit l'appui).
 */
function Apercu({ c }: { c: Convoyeur }) {
  const groupe = useRef<Group>(null)
  useLayoutEffect(() => {
    groupe.current?.traverse((o) => (o.raycast = ignorerRayon))
  })
  return (
    <group ref={groupe}>
      <ModeleConvoyeur c={c} mode="apercu" />
    </group>
  )
}

/** Surface invisible au ras du sol : reçoit le pointeur pour poser et désélectionner. */
function SurfaceDePose() {
  /** Vrai juste après une pose : le clic qui suit l'appui ne doit pas désélectionner. */
  const vientDePoser = useRef(false)
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const { outil, majApercu } = useInterface.getState()
    if (outil.type !== 'placement') return
    const point = pointDe(e)
    const modele: Convoyeur = {
      id: '__apercu__',
      nom: '',
      transport: outil.modele.transport,
      forme: outil.modele.forme,
      ...valeursParDefaut(),
      sens: 'gauche',
      x: 0,
      z: 0,
      rotation: 0,
    }
    const voulue = entreePourMilieu(modele, point, outil.cap)
    const r = aimanter(modele, voulue, magasinPlan.getState().convoyeurs, reglagesAimantation())
    majApercu(r.pose, r.raccord)
  }

  // Pose dès l'appui (souris ou gâchette) : un « clic » exige un relâchement rapide, ce qui
  // échouait parfois dans le casque (décision 0010).
  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    const { outil, choisirOutil, afficherMessage } = useInterface.getState()
    if (outil.type !== 'placement') return
    e.stopPropagation()
    onMove(e)
    const pose = (useInterface.getState().outil as typeof outil).pose
    if (!pose) return
    magasinPlan.getState().ajouter(outil.modele, pose)
    vientDePoser.current = true
    choisirOutil({ type: 'selection' })
    afficherMessage(`${outil.modele.titre} ajouté. Glissez-le pour l’ajuster.`)
  }

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (vientDePoser.current) {
      vientDePoser.current = false
      return
    }
    if (useInterface.getState().outil.type === 'selection' && deplacementSouris(e) < 4)
      magasinPlan.getState().selectionner(null)
  }

  return (
    <mesh
      name="surface-pose"
      rotation-x={-Math.PI / 2}
      position-y={0.001}
      onPointerMove={onMove}
      onPointerDown={onPointerDown}
      onClick={onClick}
    >
      <planeGeometry args={[150, 150]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} />
    </mesh>
  )
}

function ConvoyeurInteractif({ c, mode }: { c: Convoyeur; mode: ModeAffichage }) {
  const decalage = useRef<{ x: number; z: number } | null>(null)
  const controles = useThree((s) => s.controls) as { enabled: boolean } | null

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (useInterface.getState().outil.type !== 'selection') return
    e.stopPropagation()
    const plan = magasinPlan.getState()
    plan.selectionner(c.id)
    const p = pointDe(e)
    decalage.current = { x: p.x - c.x, z: p.z - c.z }
    plan.debutGeste()
    ;(e.target as unknown as Capturable).setPointerCapture?.(e.pointerId)
    if (controles) controles.enabled = false
    useInterface.getState().setGlisse(true)
  }

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!decalage.current) return
    e.stopPropagation()
    const p = pointDe(e)
    const actuel = magasinPlan.getState().convoyeurs.find((x) => x.id === c.id)
    if (!actuel) return
    const voulue = {
      x: p.x - decalage.current.x,
      z: p.z - decalage.current.z,
      cap: actuel.rotation,
    }
    const r = aimanter(actuel, voulue, magasinPlan.getState().convoyeurs, reglagesAimantation())
    magasinPlan.getState().placer(c.id, r.pose)
    useInterface.getState().setRaccord(r.raccord)
  }

  const finir = (e: ThreeEvent<PointerEvent>) => {
    if (!decalage.current) return
    decalage.current = null
    ;(e.target as unknown as Capturable).releasePointerCapture?.(e.pointerId)
    if (controles) controles.enabled = true
    useInterface.getState().setGlisse(false)
  }

  return (
    <group
      name={`convoyeur:${c.id}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finir}
      onPointerCancel={finir}
      onClick={(e) => {
        // Le clic ne doit pas atteindre le sol en dessous (qui désélectionnerait).
        if (useInterface.getState().outil.type === 'selection') e.stopPropagation()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'grab'
      }}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <ModeleConvoyeur c={c} mode={mode} />
    </group>
  )
}
