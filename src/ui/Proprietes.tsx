import { useMemo } from 'react'
import { plageSI } from '../config'
import { longueurTrajet, type Convoyeur } from '../domaine/convoyeur'
import { plageDe, type ChampReglable } from '../domaine/catalogue'
import { chevauchements, debutsDeLigne, suivants } from '../domaine/placement'
import {
  PIVOT_FIN,
  PIVOT_RAPIDE,
  dupliquerSelection,
  pivoter,
  supprimerSelection,
} from '../etat/actions'
import { useInterface } from '../etat/interface'
import { magasinPlan, parametresFlux } from '../etat/magasins'
import { usePlan } from '../etat/plan'
import { capacite } from '../simulation/flux'
import {
  LIBELLES_STATUT,
  UNITES_AFFICHEES,
  decimalesPour,
  depuisAffichage,
  entier,
  nombre,
  versAffichage,
} from './format'
import { IconeDupliquer, IconeInfo, IconePivoterD, IconePivoterG, IconeSupprimer } from './Icones'

const LIBELLES: Record<ChampReglable, string> = {
  longueur: 'Longueur',
  largeur: 'Largeur utile',
  hauteur: 'Hauteur de travail',
  vitesse: 'Vitesse',
  rayon: 'Rayon intérieur',
  angle: 'Angle',
}

export function Proprietes() {
  const convoyeurs = usePlan(magasinPlan, (s) => s.convoyeurs)
  const selection = usePlan(magasinPlan, (s) => s.selection)
  const c = convoyeurs.find((x) => x.id === selection)
  return (
    <aside className="proprietes panneau" aria-label="Propriétés">
      {c ? (
        <FicheConvoyeur c={c} convoyeurs={convoyeurs} />
      ) : (
        <ResumePlan convoyeurs={convoyeurs} />
      )}
    </aside>
  )
}

function ChampPlage({ c, champ }: { c: Convoyeur; champ: ChampReglable }) {
  const plage = plageDe(champ)
  const unite = UNITES_AFFICHEES[plage.unite] ?? plage.unite
  const valeur = versAffichage(c[champ], plage)
  const d = decimalesPour(plage.pas)
  const appliquer = (v: number) => {
    if (Number.isFinite(v))
      magasinPlan.getState().modifier(c.id, { [champ]: depuisAffichage(v, plage) }, champ)
  }
  const aVerifier = plage.statut === 'a_valider' || plage.statut === 'provisoire'
  return (
    <div className="champ">
      <div className="champ-entete">
        <label htmlFor={`champ-${champ}`}>{LIBELLES[champ]}</label>
        <span
          className="info"
          tabIndex={0}
          title={`Source : ${plage.source}\nPlage : ${plage.min} à ${plage.max} ${unite}`}
        >
          <IconeInfo />
        </span>
        {aVerifier && <span className="badge">{LIBELLES_STATUT[plage.statut]}</span>}
      </div>
      <div className="champ-saisie">
        <input
          type="range"
          min={plage.min}
          max={plage.max}
          step={plage.pas}
          value={valeur}
          onChange={(e) => appliquer(Number(e.target.value))}
          aria-label={`${LIBELLES[champ]} (curseur)`}
        />
        <input
          id={`champ-${champ}`}
          type="number"
          min={plage.min}
          max={plage.max}
          step={plage.pas}
          value={Number(valeur.toFixed(Math.max(d, 2)))}
          onChange={(e) => appliquer(Number(e.target.value))}
        />
        <span className="unite">{unite}</span>
      </div>
    </div>
  )
}

function FicheConvoyeur({ c, convoyeurs }: { c: Convoyeur; convoyeurs: Convoyeur[] }) {
  const lot = useInterface((s) => s.simulation.lot)
  const intervalle = useInterface((s) => s.simulation.intervalle)
  const graphe = useMemo(() => suivants(convoyeurs), [convoyeurs])
  const suivant = convoyeurs.find((x) => x.id === graphe.get(c.id))
  const precedent = convoyeurs.find((x) => graphe.get(x.id) === c.id)
  const enConflit = useMemo(
    () => chevauchements(convoyeurs).some((p) => p.includes(c.id)),
    [convoyeurs, c.id],
  )
  const cap = capacite(c, parametresFlux(lot, intervalle)) * 3600
  const modifier = (champs: Partial<Convoyeur>) => magasinPlan.getState().modifier(c.id, champs)
  const orientation = Math.round((c.rotation * 180) / Math.PI)

  return (
    <>
      <div className="fiche-entete">
        <input
          className="nom"
          value={c.nom}
          onChange={(e) => magasinPlan.getState().modifier(c.id, { nom: e.target.value }, 'nom')}
          aria-label="Nom du convoyeur"
        />
        <span className="type">
          {c.forme === 'droit' ? 'Droit' : 'Courbe'} ·{' '}
          {c.transport === 'rouleaux' ? 'rouleaux' : 'bande'}
        </span>
      </div>
      {enConflit && (
        <p className="alerte" role="alert">
          Ce convoyeur en chevauche un autre. Déplacez-le pour régler le conflit.
        </p>
      )}

      <section>
        <h3>Transport</h3>
        <div className="segment plein" role="group" aria-label="Type de transport">
          {(['rouleaux', 'bande'] as const).map((t) => (
            <button
              key={t}
              className={c.transport === t ? 'actif' : ''}
              onClick={() => modifier({ transport: t })}
            >
              {t === 'rouleaux' ? 'Rouleaux' : 'Bande'}
            </button>
          ))}
        </div>
        <ChampPlage c={c} champ="vitesse" />
        <p className="mesure">
          Capacité maximale : <strong>{entier(cap)} boîtes/h</strong> (lot {lot})
        </p>
      </section>

      <section>
        <h3>Dimensions</h3>
        {c.forme === 'droit' ? (
          <ChampPlage c={c} champ="longueur" />
        ) : (
          <>
            <div className="segment plein" role="group" aria-label="Sens de la courbe">
              {(['gauche', 'droite'] as const).map((s) => (
                <button
                  key={s}
                  className={c.sens === s ? 'actif' : ''}
                  onClick={() => modifier({ sens: s })}
                >
                  Vers la {s}
                </button>
              ))}
            </div>
            <ChampPlage c={c} champ="angle" />
            <ChampPlage c={c} champ="rayon" />
          </>
        )}
        <ChampPlage c={c} champ="largeur" />
        <ChampPlage c={c} champ="hauteur" />
        <p className="mesure">Trajet d’une boîte : {nombre(longueurTrajet(c))} m</p>
      </section>

      <details className="section-repliable">
        <summary>Position précise et orientation</summary>
        <div className="grille-position">
          <label>
            X{' '}
            <input
              type="number"
              step={0.1}
              value={Number(c.x.toFixed(2))}
              onChange={(e) => modifier({ x: Number(e.target.value) })}
            />
            <span className="unite">m</span>
          </label>
          <label>
            Z{' '}
            <input
              type="number"
              step={0.1}
              value={Number(c.z.toFixed(2))}
              onChange={(e) => modifier({ z: Number(e.target.value) })}
            />
            <span className="unite">m</span>
          </label>
          <label>
            Orientation{' '}
            <input
              type="number"
              step={15}
              value={orientation}
              onChange={(e) => modifier({ rotation: (Number(e.target.value) * Math.PI) / 180 })}
            />
            <span className="unite">°</span>
          </label>
        </div>
        <div className="rangee-boutons">
          <button onClick={() => pivoter(PIVOT_RAPIDE())} title="Pivoter de 90° (R)">
            <IconePivoterG /> 90°
          </button>
          <button onClick={() => pivoter(-PIVOT_RAPIDE())} title="Pivoter de −90° (Maj+R)">
            <IconePivoterD /> 90°
          </button>
          <button onClick={() => pivoter(PIVOT_FIN())} title="Pivoter de 15° (Q)">
            <IconePivoterG /> 15°
          </button>
          <button onClick={() => pivoter(-PIVOT_FIN())} title="Pivoter de −15° (E)">
            <IconePivoterD /> 15°
          </button>
        </div>
      </details>

      <section>
        <h3>Raccords</h3>
        <p className="raccord">
          <span className="pastille entree" /> Reçoit de :{' '}
          <strong>{precedent?.nom ?? 'début de ligne (arrivée des boîtes)'}</strong>
        </p>
        <p className="raccord">
          <span className="pastille sortie" /> Envoie vers :{' '}
          <strong>{suivant?.nom ?? 'fin de ligne (sortie des boîtes)'}</strong>
        </p>
      </section>

      <div className="rangee-boutons actions">
        <button onClick={dupliquerSelection} title="Dupliquer (Ctrl+D)">
          <IconeDupliquer /> Dupliquer
        </button>
        <button className="danger" onClick={supprimerSelection} title="Supprimer (Suppr)">
          <IconeSupprimer /> Supprimer
        </button>
      </div>
    </>
  )
}

function ResumePlan({ convoyeurs }: { convoyeurs: Convoyeur[] }) {
  const conflits = useMemo(() => chevauchements(convoyeurs), [convoyeurs])
  const lignes = useMemo(() => debutsDeLigne(convoyeurs).length, [convoyeurs])
  const total = convoyeurs.reduce((s, c) => s + longueurTrajet(c), 0)
  const nomDe = (id: string) => convoyeurs.find((c) => c.id === id)?.nom ?? id
  const vitesses = plageSI(plageDe('vitesse'))
  return (
    <>
      <h2>Votre plan</h2>
      <dl className="chiffres">
        <div>
          <dt>Convoyeurs</dt>
          <dd>{convoyeurs.length}</dd>
        </div>
        <div>
          <dt>Lignes</dt>
          <dd>{lignes}</dd>
        </div>
        <div>
          <dt>Longueur totale</dt>
          <dd>{nombre(total, 1)} m</dd>
        </div>
        <div>
          <dt>Conflits</dt>
          <dd className={conflits.length ? 'rouge' : 'vert'}>{conflits.length}</dd>
        </div>
      </dl>
      {conflits.length > 0 && (
        <section>
          <h3>Conflits à régler</h3>
          <ul className="liste-conflits">
            {conflits.map(([a, b]) => (
              <li key={`${a}-${b}`}>
                <button onClick={() => magasinPlan.getState().selectionner(a)}>
                  {nomDe(a)} ⟷ {nomDe(b)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="astuces">
        <h3>Pour commencer</h3>
        <ol>
          <li>Cliquez sur un convoyeur pour voir et régler ses paramètres.</li>
          <li>
            Glissez-le : ses extrémités s’emboîtent toutes seules (pastilles verte et orange).
          </li>
          <li>Ajoutez des éléments depuis le catalogue à gauche.</li>
          <li>
            Lancez la simulation en bas : les boîtes suivent vos convoyeurs ({nombre(vitesses.min)}{' '}
            à {nombre(vitesses.max)} m/s).
          </li>
        </ol>
      </section>
    </>
  )
}
