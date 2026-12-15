import { Grid } from '@react-three/drei'
import { config, enMetres } from '../config'
import { Deplacement } from '../xr/Deplacement'

/**
 * Jalon 0 : sol du bâtiment aux vraies dimensions et un repère de 1 m.
 * Le bâtiment complet (murs, zones, éclairage) arrive au jalon 1.
 * Repère : origine au centre du bâtiment, x vers la droite, y vers le haut, en mètres.
 */
export function SceneUsine() {
  const longueur = enMetres(config.batiment.p('longueur'))
  const largeur = enMetres(config.batiment.p('largeur'))

  return (
    <>
      <color attach="background" args={['#cfd6dd']} />
      <hemisphereLight args={['#ffffff', '#8a8f96', 1.6]} />
      <directionalLight position={[30, 60, 20]} intensity={1.4} />

      {/* Sol en béton (matériau définitif au jalon 1) : on peut s'y téléporter */}
      <Deplacement>
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[longueur, largeur]} />
          <meshStandardMaterial color="#9ea3a8" roughness={0.85} />
        </mesh>
      </Deplacement>

      {/* Grille de 1 m, renforcée tous les 5 m */}
      <Grid
        position={[0, 0.002, 0]}
        args={[longueur, largeur]}
        cellSize={1}
        sectionSize={5}
        cellColor="#8a9097"
        sectionColor="#5d646c"
        fadeDistance={60}
        infiniteGrid={false}
      />

      {/* Repère d'échelle : cube de 1 m devant le point d'arrivée */}
      <mesh position={[0, 0.5, -3]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f2b705" roughness={0.6} />
      </mesh>
    </>
  )
}
