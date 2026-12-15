import { useState } from 'react'
import { partagerPlan, renommerPlan } from '../etat/actions'
import { useInterface } from '../etat/interface'
import { magasinPlan, usePlans } from '../etat/magasins'
import { usePlan } from '../etat/plan'
import { magasinXR } from '../xr/magasinXR'
import { useVrDisponible } from '../xr/useVrDisponible'
import {
  IconeAide,
  IconeAnnuler,
  IconeCasque,
  IconeCube,
  IconeGrille,
  IconeOuvrir,
  IconePartager,
  IconePlan,
  IconeRetablir,
} from './Icones'

/**
 * Nom du plan ouvert, modifiable sur place (validé en quittant le champ ou avec Entrée).
 * Remonté avec `key={nom}` quand un autre plan s'ouvre, pour repartir du bon nom.
 */
function NomDuPlan({ nom }: { nom: string }) {
  const [brouillon, setBrouillon] = useState(nom)
  return (
    <input
      className="nom-plan"
      value={brouillon}
      onChange={(e) => setBrouillon(e.target.value)}
      onBlur={() => renommerPlan(brouillon)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
        if (e.key === 'Escape') {
          setBrouillon(nom)
          ;(e.target as HTMLInputElement).blur()
        }
      }}
      aria-label="Nom du plan"
      title="Nom du plan (cliquez pour le modifier)"
      size={Math.max(8, Math.min(28, brouillon.length + 1))}
    />
  )
}

export function BarreHaut() {
  const peutAnnuler = usePlan(magasinPlan, (s) => s.passe.length > 0)
  const peutRetablir = usePlan(magasinPlan, (s) => s.futur.length > 0)
  const vue = useInterface((s) => s.vue)
  const grille = useInterface((s) => s.grille)
  const { choisirVue, basculerGrille, basculerAide, ouvrirFenetre } = useInterface.getState()
  const vr = useVrDisponible()
  const nomPlan = usePlans((s) => s.nom)

  return (
    <header className="barre-haut panneau">
      <div className="marque">
        <span className="logo" aria-hidden>
          <svg viewBox="0 0 32 32" width="30" height="30">
            <rect x="2" y="17" width="28" height="7" rx="2" fill="#f2b705" />
            <rect x="7" y="9" width="9" height="8" rx="1.5" fill="#c58f4e" />
            <rect x="18" y="11" width="7" height="6" rx="1.5" fill="#d7a466" />
            <circle cx="8" cy="27" r="2" fill="#14202e" />
            <circle cx="24" cy="27" r="2" fill="#14202e" />
          </svg>
        </span>
        <div>
          <h1>Usine VR</h1>
          <p>Concevez vos lignes de convoyage à l’échelle réelle</p>
        </div>
      </div>

      <div className="plan-ouvert">
        <NomDuPlan key={nomPlan} nom={nomPlan} />
        <button
          className="texte"
          onClick={() => ouvrirFenetre('plans')}
          title="Ouvrir, créer, importer ou enregistrer un plan"
        >
          <IconeOuvrir /> Mes plans
        </button>
        <button
          className="texte accent"
          onClick={() => void partagerPlan()}
          title="Obtenir un lien pour ouvrir ce plan sur un autre appareil (casque)"
        >
          <IconePartager /> Partager
        </button>
      </div>

      <nav className="groupe-outils" aria-label="Édition">
        <button
          className="icone"
          onClick={() => magasinPlan.getState().annuler()}
          disabled={!peutAnnuler}
          title="Annuler (Ctrl+Z)"
          aria-label="Annuler"
        >
          <IconeAnnuler />
        </button>
        <button
          className="icone"
          onClick={() => magasinPlan.getState().retablir()}
          disabled={!peutRetablir}
          title="Rétablir (Ctrl+Maj+Z)"
          aria-label="Rétablir"
        >
          <IconeRetablir />
        </button>
        <span className="separateur" />
        <div className="segment" role="group" aria-label="Vue">
          <button
            className={vue === '3d' ? 'actif' : ''}
            onClick={() => choisirVue('3d')}
            title="Vue 3D (P)"
          >
            <IconeCube /> 3D
          </button>
          <button
            className={vue === 'plan' ? 'actif' : ''}
            onClick={() => choisirVue('plan')}
            title="Vue en plan (P)"
          >
            <IconePlan /> Plan
          </button>
        </div>
        <button
          className={`icone ${grille ? 'actif' : ''}`}
          onClick={basculerGrille}
          title="Grille (G)"
          aria-label="Grille"
          aria-pressed={grille}
        >
          <IconeGrille />
        </button>
        <button
          className="icone"
          onClick={basculerAide}
          title="Aide et raccourcis (?)"
          aria-label="Aide"
        >
          <IconeAide />
        </button>
      </nav>

      <button
        className="bouton-vr"
        onClick={() => void magasinXR.enterVR()}
        disabled={vr !== true}
        title={
          vr === false
            ? 'Ouvrez ce site dans le navigateur du casque Meta Quest.'
            : 'Entrer dans l’atelier avec le casque'
        }
      >
        <IconeCasque /> Entrer en réalité virtuelle
      </button>
    </header>
  )
}
