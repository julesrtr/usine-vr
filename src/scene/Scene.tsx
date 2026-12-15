import { Deplacement } from '../xr/Deplacement'
import { BoitesSimulees } from './BoitesSimulees'
import { Cameras } from './Cameras'
import { Editeur } from './Editeur'
import { Eclairage, Sol } from './Environnement'

/** Scène complète : atelier, convoyeurs éditables, boîtes simulées, caméras. */
export function Scene() {
  return (
    <>
      <Eclairage />
      <Deplacement>
        <Sol />
      </Deplacement>
      <Editeur />
      <BoitesSimulees />
      <Cameras />
    </>
  )
}
