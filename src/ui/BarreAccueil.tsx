type Props = {
  /** null : vérification en cours. */
  vrDisponible: boolean | null
  onEntrerVR: () => void
}

/** Bandeau d'accueil sur ordinateur et dans le navigateur du casque (avant d'entrer en VR). */
export function BarreAccueil({ vrDisponible, onEntrerVR }: Props) {
  return (
    <header className="barre-accueil">
      <div>
        <h1>Usine VR — Tri-Cycle</h1>
        <p className="sous-titre">IND1901 · Polytechnique Montréal</p>
      </div>
      <div className="actions">
        <button
          type="button"
          onClick={onEntrerVR}
          disabled={vrDisponible !== true}
          title={
            vrDisponible === false
              ? 'Ouvrez ce lien dans le navigateur du casque Meta Quest.'
              : undefined
          }
        >
          Entrer en réalité virtuelle
        </button>
        {vrDisponible === false && (
          <p className="aide">Réalité virtuelle non disponible sur cet appareil.</p>
        )}
      </div>
      <p className="version">
        v{__VERSION__} · {__COMMIT__}
      </p>
    </header>
  )
}
