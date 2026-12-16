import { useEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Grid, Lightformer } from '@react-three/drei'
import { config, enMetres } from '../config'
import { magasinPlan } from '../etat/magasins'
import { useInterface } from '../etat/interface'
import { textureBeton } from './textures'

/**
 * Éclairage d'atelier : lumière du ciel, soleil des puits de lumière (ombres), et reflets
 * d'un plafond de panneaux LED (sans fichier HDRI à télécharger).
 * Ombres calculées seulement quand le plan change : presque gratuit sur le Quest.
 */
export function Eclairage() {
  const { gl } = useThree()
  // Nombre d'images pendant lesquelles on recalcule encore les ombres (le temps que
  // les géométries et instances soient en place après un changement).
  const aRecalculer = useRef(30)
  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    const desabonner = magasinPlan.subscribe((e, p) => {
      if (e.convoyeurs !== p.convoyeurs) aRecalculer.current = 3
    })
    return desabonner
  }, [gl])
  useFrame(() => {
    if (aRecalculer.current > 0) {
      gl.shadowMap.needsUpdate = true
      aRecalculer.current -= 1
    }
  })

  return (
    <>
      <color attach="background" args={['#dfe4ea']} />
      <fog attach="fog" args={['#dfe4ea', 45, 140]} />
      <hemisphereLight args={['#f4f7fb', '#7d7a74', 0.45]} />
      <directionalLight
        position={[12, 22, 8]}
        intensity={3}
        color="#fff6e8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={3}
      >
        {/* Zone couverte par les ombres : ±22 m autour du centre (l'atelier de travail). */}
        <orthographicCamera attach="shadow-camera" args={[-22, 22, 22, -22, 1, 60]} />
      </directionalLight>
      <Environment resolution={256} frames={1}>
        {/* Plafond de panneaux LED : rangées de rectangles lumineux */}
        {[-12, -6, 0, 6, 12].map((x) =>
          [-8, 0, 8].map((z) => (
            <Lightformer
              key={`${x}:${z}`}
              form="rect"
              intensity={2.2}
              position={[x, 8, z]}
              rotation-x={Math.PI / 2}
              scale={[4, 0.8, 1]}
            />
          )),
        )}
        <Lightformer
          form="rect"
          intensity={0.6}
          color="#cfd8e3"
          position={[0, 4, -20]}
          scale={[40, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.4}
          color="#e8e2d6"
          position={[0, 4, 20]}
          rotation-y={Math.PI}
          scale={[40, 8, 1]}
        />
      </Environment>
    </>
  )
}

const sansRayon = () => null

/**
 * Enveloppe du bâtiment (dimensions du rapport) : murs avec soubassement foncé et plafond.
 * Chaque face n'est visible que de l'intérieur : sur ordinateur, la caméra au-dessus du toit
 * voit l'atelier « en coupe », et dans le casque on se sent dans un vrai hall.
 * Décor seulement : transparent au rayon et sans effet sur le placement.
 */
export function Batiment() {
  const longueur = enMetres(config.batiment.p('longueur'))
  const largeur = enMetres(config.batiment.p('largeur'))
  const hauteur = enMetres(config.batiment.p('hauteur'))
  const soubassement = enMetres(config.batiment.p('hauteurSoubassement'))

  // Chaque mur : position du centre au sol, rotation (face vers l'intérieur), largeur.
  const murs: { cle: string; x: number; z: number; rotation: number; largeur: number }[] = [
    { cle: 'nord', x: 0, z: -largeur / 2, rotation: 0, largeur: longueur },
    { cle: 'sud', x: 0, z: largeur / 2, rotation: Math.PI, largeur: longueur },
    { cle: 'ouest', x: -longueur / 2, z: 0, rotation: Math.PI / 2, largeur: largeur },
    { cle: 'est', x: longueur / 2, z: 0, rotation: -Math.PI / 2, largeur: largeur },
  ]

  return (
    <group name="batiment">
      {murs.map((m) => (
        <group key={m.cle} position={[m.x, 0, m.z]} rotation-y={m.rotation}>
          <mesh position-y={soubassement / 2} raycast={sansRayon}>
            <planeGeometry args={[m.largeur, soubassement]} />
            <meshStandardMaterial color="#56606b" roughness={0.8} envMapIntensity={0.4} />
          </mesh>
          <mesh position-y={soubassement + (hauteur - soubassement) / 2} raycast={sansRayon}>
            <planeGeometry args={[m.largeur, hauteur - soubassement]} />
            <meshStandardMaterial color="#d3d8dd" roughness={0.7} envMapIntensity={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position-y={hauteur} rotation-x={Math.PI / 2} raycast={sansRayon}>
        <planeGeometry args={[longueur, largeur]} />
        {/* Plafond vu d'en dessous : non éclairé par le soleil, donc teinte fixe claire. */}
        <meshBasicMaterial color="#c5cbd1" />
      </mesh>
    </group>
  )
}

/** Joints sciés de la dalle de béton : fines lignes régulières, typiques d'un sol d'usine. */
function JointsDalle({ longueur, largeur }: { longueur: number; largeur: number }) {
  const pas = enMetres(config.batiment.p('espacementJointsDalle'))
  const geometrie = useMemo(() => {
    const points: number[] = []
    for (let x = -longueur / 2 + pas; x < longueur / 2; x += pas)
      points.push(x, 0, -largeur / 2, x, 0, largeur / 2)
    for (let z = -largeur / 2 + pas; z < largeur / 2; z += pas)
      points.push(-longueur / 2, 0, z, longueur / 2, 0, z)
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(points, 3))
    return g
  }, [longueur, largeur, pas])
  return (
    <lineSegments geometry={geometrie} position-y={0.004} raycast={sansRayon}>
      <lineBasicMaterial color="#33383e" transparent opacity={0.35} />
    </lineSegments>
  )
}

/** Sol en béton poli du bâtiment, avec la grille de placement (désactivable). */
export function Sol() {
  const longueur = enMetres(config.batiment.p('longueur'))
  const largeur = enMetres(config.batiment.p('largeur'))
  const grille = useInterface((s) => s.grille)

  const beton = useMemo(() => {
    const t = textureBeton().clone()
    t.repeat.set(longueur / 14, largeur / 14)
    return t
  }, [longueur, largeur])

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow name="sol">
        <planeGeometry args={[longueur, largeur]} />
        <meshStandardMaterial map={beton} roughness={0.55} metalness={0.05} envMapIntensity={0.6} />
      </mesh>
      {!grille && <JointsDalle longueur={longueur} largeur={largeur} />}
      {grille && (
        // Repères visuels de 1 m et 5 m (le magnétisme, lui, suit config/interface.yaml).
        <Grid
          raycast={() => null}
          position={[0, 0.002, 0]}
          args={[longueur, largeur]}
          cellSize={1}
          cellThickness={0.6}
          sectionSize={5}
          sectionThickness={1}
          cellColor="#7e858c"
          sectionColor="#5a6168"
          fadeDistance={45}
          fadeStrength={1.5}
          infiniteGrid={false}
        />
      )}
    </>
  )
}
