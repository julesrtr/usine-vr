import { CATALOGUE } from '../domaine/catalogue'
import { commencerPlacement } from '../etat/actions'
import { useInterface } from '../etat/interface'
import { PictoConvoyeur } from './Icones'

export function Catalogue() {
  const outil = useInterface((s) => s.outil)
  const enPose = outil.type === 'placement' ? outil.modele.cle : null

  return (
    <aside className="catalogue panneau" aria-label="Catalogue">
      <h2>Catalogue</h2>
      <p className="aide-courte">
        Choisissez un élément, puis cliquez dans l’atelier pour le poser.
      </p>
      <ul>
        {CATALOGUE.map((m) => (
          <li key={m.cle}>
            <button
              className={`carte-modele ${enPose === m.cle ? 'actif' : ''}`}
              onClick={() => commencerPlacement(m)}
              aria-pressed={enPose === m.cle}
            >
              <PictoConvoyeur forme={m.forme} transport={m.transport} />
              <span>
                <strong>{m.titre}</strong>
                <small>{m.description}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {enPose && (
        <div className="consigne" role="status">
          <strong>Pose en cours</strong>
          <span>Clic : poser · R : pivoter · Échap : annuler</span>
          <span>Approchez une extrémité : elle s’emboîte.</span>
        </div>
      )}
    </aside>
  )
}
