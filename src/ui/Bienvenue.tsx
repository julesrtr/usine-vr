import { useState } from 'react'

const CLE = 'usine-vr:bienvenue-vue'

function dejaVue(): boolean {
  try {
    return localStorage.getItem(CLE) === '1'
  } catch {
    return false
  }
}

/** Accueil en 3 étapes, montré à la première visite (rouvrable avec l'aide « ? »). */
export function Bienvenue() {
  const [ouvert, setOuvert] = useState(() => !dejaVue())
  if (!ouvert) return null
  const fermer = () => {
    try {
      localStorage.setItem(CLE, '1')
    } catch {
      /* navigation privée : l'accueil reviendra, sans gravité */
    }
    setOuvert(false)
  }
  return (
    <div className="voile">
      <div className="fenetre bienvenue panneau" role="dialog" aria-label="Bienvenue">
        <h2>Bienvenue dans Usine VR</h2>
        <p className="explication">
          Concevez une ligne de convoyeurs, simulez-la, puis visitez-la en réalité virtuelle.
        </p>
        <ol className="etapes-accueil">
          <li>
            <strong>Poser</strong>
            <span>
              Choisissez un convoyeur dans le catalogue (à gauche), puis cliquez dans l’atelier.
            </span>
          </li>
          <li>
            <strong>Ajuster</strong>
            <span>
              Cliquez sur un convoyeur : des boutons <em>Tourner</em>, <em>Dupliquer</em>,{' '}
              <em>Supprimer</em> apparaissent au-dessus. Glissez-le : ses extrémités s’emboîtent
              toutes seules. Les réglages sont à droite.
            </span>
          </li>
          <li>
            <strong>Simuler et visiter</strong>
            <span>
              Lancez la simulation en bas. Puis « Partager » pour ouvrir votre plan dans le casque
              et « Entrer en réalité virtuelle ».
            </span>
          </li>
        </ol>
        <div className="rangee-boutons">
          <button className="principal" onClick={fermer}>
            C’est parti
          </button>
        </div>
      </div>
    </div>
  )
}
