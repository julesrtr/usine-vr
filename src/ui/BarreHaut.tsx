import { useRef } from 'react'
import { chargerExemple, enregistrerFichier, nouveauPlan, ouvrirFichier } from '../etat/actions'
import { useInterface } from '../etat/interface'
import { magasinPlan } from '../etat/magasins'
import { usePlan } from '../etat/plan'
import { magasinXR } from '../xr/magasinXR'
import { useVrDisponible } from '../xr/useVrDisponible'
import {
  IconeAide,
  IconeAnnuler,
  IconeCasque,
  IconeCube,
  IconeEnregistrer,
  IconeGrille,
  IconeNouveau,
  IconeOuvrir,
  IconePlan,
  IconeRetablir,
} from './Icones'

export function BarreHaut() {
  const peutAnnuler = usePlan(magasinPlan, (s) => s.passe.length > 0)
  const peutRetablir = usePlan(magasinPlan, (s) => s.futur.length > 0)
  const vue = useInterface((s) => s.vue)
  const grille = useInterface((s) => s.grille)
  const { choisirVue, basculerGrille, basculerAide } = useInterface.getState()
  const vr = useVrDisponible()
  const fichier = useRef<HTMLInputElement>(null)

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
        <span className="separateur" />
        <button
          className="icone"
          onClick={nouveauPlan}
          title="Nouveau plan vide"
          aria-label="Nouveau plan"
        >
          <IconeNouveau />
        </button>
        <button
          className="icone"
          onClick={() => fichier.current?.click()}
          title="Ouvrir un plan"
          aria-label="Ouvrir un plan"
        >
          <IconeOuvrir />
        </button>
        <button
          className="icone"
          onClick={enregistrerFichier}
          title="Enregistrer le plan (fichier)"
          aria-label="Enregistrer le plan"
        >
          <IconeEnregistrer />
        </button>
        <button className="texte" onClick={chargerExemple} title="Recharger la ligne d’exemple">
          Exemple
        </button>
        <input
          ref={fichier}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void ouvrirFichier(f)
            e.target.value = ''
          }}
        />
        <span className="separateur" />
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
