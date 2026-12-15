import { useEffect, useRef, useState } from 'react'
import {
  chargerExemple,
  enregistrerFichier,
  nouveauPlan,
  ouvrirFichier,
  ouvrirLienDePartage,
  ouvrirPlan,
  supprimerPlan,
} from '../etat/actions'
import { useInterface } from '../etat/interface'
import { usePlans } from '../etat/magasins'
import { IconeEnregistrer, IconeNouveau, IconeOuvrir, IconeSupprimer } from './Icones'

const dateCourte = (iso: string) =>
  new Date(iso).toLocaleString('fr-CA', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

function Fenetre({ titre, children }: { titre: string; children: React.ReactNode }) {
  const fermer = useInterface((s) => s.fermerFenetre)
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => e.key === 'Escape' && fermer()
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [fermer])
  return (
    <div className="voile" onClick={fermer}>
      <div
        className="fenetre panneau"
        role="dialog"
        aria-label={titre}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="fenetre-entete">
          <h2>{titre}</h2>
          <button className="icone" onClick={fermer} aria-label="Fermer">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Mes plans : un plan par équipe, création, import et export de fichiers, liens reçus. */
export function FenetrePlans() {
  const { liste, courant } = usePlans()
  const [aConfirmer, setAConfirmer] = useState<string | null>(null)
  const [lien, setLien] = useState('')
  const fichier = useRef<HTMLInputElement>(null)

  return (
    <Fenetre titre="Mes plans">
      <p className="explication">
        Chaque plan est enregistré automatiquement dans ce navigateur. Sur un casque partagé, que
        chaque équipe crée et ouvre <strong>son</strong> plan.
      </p>
      <div className="rangee-boutons">
        <button onClick={nouveauPlan}>
          <IconeNouveau /> Nouveau plan
        </button>
        <button onClick={() => fichier.current?.click()}>
          <IconeOuvrir /> Importer un fichier
        </button>
        <button onClick={enregistrerFichier}>
          <IconeEnregistrer /> Enregistrer en fichier
        </button>
        <button onClick={chargerExemple}>Ligne d’exemple</button>
      </div>
      <input
        ref={fichier}
        type="file"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void ouvrirFichier(f)
          e.target.value = ''
        }}
      />

      <form
        className="coller-lien"
        onSubmit={(e) => {
          e.preventDefault()
          void ouvrirLienDePartage(lien).then((ok) => ok && setLien(''))
        }}
      >
        <label htmlFor="lien-recu">Vous avez reçu un lien de partage ? Collez-le ici :</label>
        <div>
          <input
            id="lien-recu"
            value={lien}
            onChange={(e) => setLien(e.target.value)}
            placeholder="https://…/usine-vr/#plan=…"
            autoComplete="off"
          />
          <button type="submit" disabled={!lien.trim()}>
            Ouvrir
          </button>
        </div>
      </form>

      <ul className="liste-plans">
        {liste.map((p) => (
          <li key={p.id} className={p.id === courant ? 'ouvert' : ''}>
            <button className="ouvrir" onClick={() => ouvrirPlan(p.id)} disabled={p.id === courant}>
              <strong>{p.nom}</strong>
              <small>
                {p.nombre} convoyeur{p.nombre > 1 ? 's' : ''} · modifié le {dateCourte(p.modifie)}
                {p.id === courant ? ' · ouvert' : ''}
              </small>
            </button>
            {aConfirmer === p.id ? (
              <span className="confirmer">
                Supprimer ?
                <button
                  className="danger"
                  onClick={() => (supprimerPlan(p.id), setAConfirmer(null))}
                >
                  Oui
                </button>
                <button onClick={() => setAConfirmer(null)}>Non</button>
              </span>
            ) : (
              <button
                className="icone"
                onClick={() => setAConfirmer(p.id)}
                aria-label={`Supprimer ${p.nom}`}
                title="Supprimer ce plan"
              >
                <IconeSupprimer />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Fenetre>
  )
}

/** Partager : lien qui contient tout le plan, avec la marche à suivre pour le casque. */
export function FenetrePartage() {
  const lien = useInterface((s) => s.lienPartage) ?? ''
  const nom = usePlans((s) => s.nom)
  const [copie, setCopie] = useState(false)
  const champ = useRef<HTMLTextAreaElement>(null)

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(lien)
    } catch {
      champ.current?.select()
      document.execCommand('copy')
    }
    setCopie(true)
  }

  return (
    <Fenetre titre={`Partager « ${nom} »`}>
      <p className="explication">
        Ce lien contient <strong>tout le plan</strong>. Rien n’est envoyé sur un serveur : celui qui
        l’ouvre retrouve le plan tel quel, sur ordinateur ou dans le casque.
      </p>
      <textarea
        ref={champ}
        className="lien"
        readOnly
        value={lien}
        rows={3}
        onFocus={(e) => e.target.select()}
        aria-label="Lien de partage"
      />
      <div className="rangee-boutons">
        <button className="principal" onClick={() => void copier()}>
          {copie ? 'Lien copié ✓' : 'Copier le lien'}
        </button>
      </div>
      <h3>Pour l’ouvrir dans le casque</h3>
      <ol className="etapes">
        <li>
          Collez le lien dans un message que vous pourrez ouvrir dans le casque : Moodle, Teams ou
          courriel.
        </li>
        <li>
          Dans le casque, ouvrez ce message avec l’application <strong>Navigateur</strong> et
          touchez le lien.
        </li>
        <li>
          Le plan s’ouvre et s’ajoute à « Mes plans ». Touchez « Entrer en réalité virtuelle ».
        </li>
      </ol>
      <p className="note">
        Astuce : vous pouvez aussi coller le lien dans « Mes plans » → « Vous avez reçu un lien de
        partage ? ».
      </p>
    </Fenetre>
  )
}

export function Fenetres() {
  const fenetre = useInterface((s) => s.fenetre)
  if (fenetre === 'plans') return <FenetrePlans />
  if (fenetre === 'partage') return <FenetrePartage />
  return null
}
