import { Canvas } from '@react-three/fiber'
import { OrbitControls, Stats } from '@react-three/drei'
import { IfInSessionMode, XR } from '@react-three/xr'
import { SceneUsine } from './scene/SceneUsine'
import { magasinXR } from './xr/magasinXR'
import { BarreAccueil } from './ui/BarreAccueil'
import { useVrDisponible } from './xr/useVrDisponible'

/** Mode développeur : ajouter `?dev` à l'adresse (compteur d'images par seconde, etc.). */
const MODE_DEV = new URLSearchParams(window.location.search).has('dev')

export function App() {
  const vrDisponible = useVrDisponible()

  return (
    <>
      <BarreAccueil vrDisponible={vrDisponible} onEntrerVR={() => void magasinXR.enterVR()} />
      <Canvas
        camera={{ position: [0, 1.7, 6], fov: 60, near: 0.05, far: 400 }}
        gl={{ antialias: true }}
        data-testid="scene"
        onCreated={({ get }) => {
          // Accès à l'état 3D pour les tests de bout en bout (développement seulement).
          if (import.meta.env.DEV) (window as unknown as { __etatR3F?: unknown }).__etatR3F = get
        }}
      >
        <XR store={magasinXR}>
          <SceneUsine />
          {/* Contrôles souris seulement hors du casque */}
          <IfInSessionMode deny={['immersive-vr', 'immersive-ar']}>
            <OrbitControls target={[0, 1, -3]} maxPolarAngle={Math.PI / 2 - 0.02} />
          </IfInSessionMode>
        </XR>
      </Canvas>
      {MODE_DEV && <Stats />}
    </>
  )
}
