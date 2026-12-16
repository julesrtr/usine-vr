import { useMemo } from 'react'
import { config, enSecondes } from '../config'
import { basculerSimulation } from '../etat/actions'
import { useInterface } from '../etat/interface'
import {
  magasinPlan,
  parametresFlux,
  reinitialiserSimulation,
  useIndicateurs,
} from '../etat/magasins'
import { usePlan } from '../etat/plan'
import { capacite } from '../simulation/flux'
import { duree, entier } from './format'
import { IconeLecture, IconePause, IconeRecommencer } from './Icones'

const ACCELERATIONS = [1, 10, 60] as const

export function BarreSimulation() {
  const sim = useInterface((s) => s.simulation)
  const majSimulation = useInterface((s) => s.majSimulation)
  const ind = useIndicateurs()
  const convoyeurs = usePlan(magasinPlan, (s) => s.convoyeurs)
  // Goulot : l'étape qui limite le débit, arrivée des boîtes comprise.
  const goulot = useMemo(() => {
    const p = parametresFlux(sim.lot, sim.intervalle)
    const arrivee = { nom: 'Arrivée des boîtes', cap: 3600 / sim.intervalle }
    return convoyeurs.reduce((m, c) => {
      const cap = capacite(c, p) * 3600
      return cap < m.cap ? { nom: c.nom, cap } : m
    }, arrivee)
  }, [convoyeurs, sim.lot, sim.intervalle])
  const plageIntervalle = config.simulation.plage('intervalleArrivee')
  const mesureMin = enSecondes(config.interface.p('dureeMesureDebit'))
  const debitFiable = ind.temps >= mesureMin

  return (
    <footer className="barre-simulation panneau" aria-label="Simulation">
      <div className="sim-ligne">
        <div className="commandes">
          <button
            className="lecture"
            onClick={basculerSimulation}
            title="Lancer / arrêter (Espace)"
            aria-label={sim.enMarche ? 'Arrêter la simulation' : 'Lancer la simulation'}
          >
            {sim.enMarche ? <IconePause /> : <IconeLecture />}
          </button>
          <button
            className="icone"
            onClick={reinitialiserSimulation}
            title="Recommencer à zéro"
            aria-label="Recommencer la simulation"
          >
            <IconeRecommencer />
          </button>
          <div className="segment" role="group" aria-label="Accélération">
            {ACCELERATIONS.map((a) => (
              <button
                key={a}
                className={sim.acceleration === a ? 'actif' : ''}
                onClick={() => majSimulation({ acceleration: a })}
              >
                ×{a}
              </button>
            ))}
          </div>
          <div className="segment" role="group" aria-label="Lot">
            {(['A', 'B'] as const).map((l) => (
              <button
                key={l}
                className={sim.lot === l ? 'actif' : ''}
                onClick={() => {
                  majSimulation({ lot: l })
                  reinitialiserSimulation()
                }}
              >
                Lot {l}
              </button>
            ))}
          </div>
          <label className="arrivee" title={`Source : ${plageIntervalle.source}`}>
            Arrivées : une boîte toutes les
            <input
              type="number"
              min={plageIntervalle.min}
              max={plageIntervalle.max}
              step={plageIntervalle.pas}
              value={sim.intervalle}
              onChange={(e) => {
                const v = Number(e.target.value)
                if (Number.isFinite(v))
                  majSimulation({
                    intervalle: Math.min(plageIntervalle.max, Math.max(plageIntervalle.min, v)),
                  })
              }}
            />
            s
          </label>
        </div>
        <p
          className="goulot"
          title="Étape qui limite le débit : arrivée des boîtes ou convoyeur le plus lent."
        >
          <span>Goulot</span>
          <strong>{goulot.nom}</strong>
          <small>{entier(goulot.cap)} boîtes/h au plus</small>
        </p>
      </div>

      <dl className="indicateurs">
        <div>
          <dt>Débit en sortie</dt>
          <dd title={debitFiable ? undefined : `Mesure après ${mesureMin / 60} min simulées`}>
            {debitFiable ? entier(ind.debitParHeure) : '—'}{' '}
            <small>{debitFiable ? 'boîtes/h' : 'mesure en cours'}</small>
          </dd>
        </div>
        <div>
          <dt>Sorties</dt>
          <dd>{entier(ind.sorties)}</dd>
        </div>
        <div>
          <dt>Sur les convoyeurs</dt>
          <dd>{entier(ind.enCours)}</dd>
        </div>
        <div title="Boîtes arrêtées derrière une autre : signe d’un goulot.">
          <dt>Accumulées</dt>
          <dd className={ind.bloquees ? 'orange' : ''}>{entier(ind.bloquees)}</dd>
        </div>
        <div>
          <dt>Temps simulé</dt>
          <dd>{duree(ind.temps)}</dd>
        </div>
      </dl>
    </footer>
  )
}
