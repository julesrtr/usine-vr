import { Canvas } from '@react-three/fiber'
import { Stats } from '@react-three/drei'
import { XR } from '@react-three/xr'
import { PCFShadowMap } from 'three'
import { Scene } from './scene/Scene'
import { magasinXR } from './xr/magasinXR'
import { MenuCasque } from './xr/MenuCasque'
import { BarreHaut } from './ui/BarreHaut'
import { BarreSimulation } from './ui/BarreSimulation'
import { Catalogue } from './ui/Catalogue'
import { Proprietes } from './ui/Proprietes'
import { Aide, Message } from './ui/Superpositions'
import { Fenetres } from './ui/Fenetres'
import { useLienDePartage } from './ui/useLienDePartage'
import { useRaccourcis } from './ui/useRaccourcis'

/** Mode développeur : ajouter `?dev` à l'adresse (compteur d'images par seconde, etc.). */
const MODE_DEV = new URLSearchParams(window.location.search).has('dev')

export function App() {
  useRaccourcis()
  useLienDePartage()
  return (
    <div className="application">
      <Canvas
        className="scene"
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
        data-testid="scene"
        onCreated={({ get }) => {
          // Accès à l'état 3D pour les tests de bout en bout (développement seulement).
          if (import.meta.env.DEV) (window as unknown as { __etatR3F?: unknown }).__etatR3F = get
        }}
      >
        <XR store={magasinXR}>
          <Scene />
          <MenuCasque />
        </XR>
      </Canvas>
      <BarreHaut />
      <Catalogue />
      <Proprietes />
      <BarreSimulation />
      <Message />
      <Aide />
      <Fenetres />
      {MODE_DEV && <Stats />}
    </div>
  )
}
