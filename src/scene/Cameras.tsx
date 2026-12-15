import {
  MapControls,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
} from '@react-three/drei'
import { IfInSessionMode } from '@react-three/xr'
import { useInterface } from '../etat/interface'

/** Caméras sur ordinateur : vue 3D en orbite, ou vue en plan (de dessus, sans perspective). */
export function Cameras() {
  const vue = useInterface((s) => s.vue)
  return (
    <IfInSessionMode deny={['immersive-vr', 'immersive-ar']}>
      {vue === '3d' ? (
        <>
          <PerspectiveCamera makeDefault position={[10, 7.5, 12]} fov={42} near={0.05} far={400} />
          <OrbitControls
            makeDefault
            target={[0, 0.6, 0]}
            enableDamping
            maxPolarAngle={Math.PI / 2 - 0.04}
            minDistance={1.2}
            maxDistance={90}
          />
        </>
      ) : (
        <>
          <OrthographicCamera
            makeDefault
            position={[0, 60, 0]}
            up={[0, 0, -1]}
            zoom={42}
            near={0.1}
            far={200}
          />
          <MapControls
            makeDefault
            enableRotate={false}
            screenSpacePanning
            minZoom={5}
            maxZoom={300}
          />
        </>
      )}
    </IfInSessionMode>
  )
}
