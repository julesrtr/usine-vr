import { useInterface } from '../etat/interface'
import { RACCOURCIS } from './useRaccourcis'

/** Message bref (confirmation ou erreur) en bas de l'écran. */
export function Message() {
  const message = useInterface((s) => s.message)
  if (!message) return null
  return (
    <div
      className={`message ${message.type}`}
      role={message.type === 'erreur' ? 'alert' : 'status'}
    >
      {message.texte}
    </div>
  )
}

export function Aide() {
  const ouverte = useInterface((s) => s.aideOuverte)
  const basculer = useInterface((s) => s.basculerAide)
  if (!ouverte) return null
  return (
    <div className="voile" onClick={basculer}>
      <div
        className="aide panneau"
        role="dialog"
        aria-label="Aide"
        onClick={(e) => e.stopPropagation()}
      >
        <h2>L’essentiel</h2>
        <p className="explication">
          Cliquez sur un convoyeur : les boutons <strong>Tourner</strong>,{' '}
          <strong>Dupliquer</strong> et <strong>Supprimer</strong> apparaissent au-dessus.
          Glissez-le pour le déplacer : il s’emboîte tout seul.
        </p>
        <h2>Raccourcis</h2>
        <table>
          <tbody>
            {RACCOURCIS.map(([touche, action]) => (
              <tr key={touche}>
                <th>{touche}</th>
                <td>{action}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>Passer de l’ordinateur au casque</h2>
        <p className="explication">
          « Partager » → copiez le lien → envoyez-le-vous (Moodle, Teams, courriel) → ouvrez-le dans
          le Navigateur du casque. Le plan s’ajoute à « Mes plans ».
        </p>
        <h2>Dans le casque</h2>
        <table>
          <tbody>
            <tr>
              <th>Joystick gauche</th>
              <td>Marcher</td>
            </tr>
            <tr>
              <th>Joystick droit ↔</th>
              <td>Tourner par crans</td>
            </tr>
            <tr>
              <th>Joystick droit ↑</th>
              <td>Se téléporter (viser le sol, relâcher)</td>
            </tr>
            <tr>
              <th>Gâchette sur un convoyeur</th>
              <td>Choisir ; garder enfoncée pour déplacer</td>
            </tr>
            <tr>
              <th>Boutons au-dessus</th>
              <td>Tourner, dupliquer, supprimer</td>
            </tr>
            <tr>
              <th>Menu (main gauche)</th>
              <td>Ajouter, simulation, annuler, aide</td>
            </tr>
          </tbody>
        </table>
        <button className="fermer" onClick={basculer}>
          Fermer
        </button>
      </div>
    </div>
  )
}
