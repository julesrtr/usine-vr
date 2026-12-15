import { useEffect } from 'react'
import { ouvrirLienDePartage } from '../etat/actions'
import { codeDansAdresse } from '../etat/partage'

/**
 * Ouvre le plan contenu dans l'adresse (`#plan=…`) au chargement, et si l'adresse change
 * pendant que l'application est ouverte. On retire ensuite le plan de l'adresse, pour
 * qu'un rechargement ne le rouvre pas en double.
 */
export function useLienDePartage() {
  useEffect(() => {
    const verifier = () => {
      if (!codeDansAdresse(window.location.hash)) return
      const lien = window.location.href
      history.replaceState(null, '', window.location.pathname + window.location.search)
      void ouvrirLienDePartage(lien)
    }
    verifier()
    window.addEventListener('hashchange', verifier)
    return () => window.removeEventListener('hashchange', verifier)
  }, [])
}
