import { useEffect, useMemo, useRef } from 'react'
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
