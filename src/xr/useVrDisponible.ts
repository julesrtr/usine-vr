import { useEffect, useState } from 'react'

/** Indique si une session VR peut démarrer (null : vérification en cours). */
export function useVrDisponible(): boolean | null {
  const [disponible, setDisponible] = useState<boolean | null>(() => (navigator.xr ? null : false))

  useEffect(() => {
    let actif = true
    const xr = navigator.xr
    if (!xr) return
    xr.isSessionSupported('immersive-vr')
      .catch(() => false)
      .then((ok) => actif && setDisponible(ok))
    return () => {
      actif = false
    }
  }, [])

  return disponible
}
