import type { SVGProps } from 'react'

/** Petites icônes vectorielles dessinées pour l'application (aucune bibliothèque externe). */
const base = (props: SVGProps<SVGSVGElement>) => ({
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...props,
})

export const IconeAnnuler = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
  </svg>
)
export const IconeRetablir = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9H10a6 6 0 0 0 0 12h3" />
  </svg>
)
export const IconeCube = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="m12 2 9 5v10l-9 5-9-5V7z" />
    <path d="m3 7 9 5 9-5M12 12v10" />
  </svg>
)
export const IconePlan = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18M9 21V9" />
  </svg>
)
export const IconeGrille = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18" />
  </svg>
)
export const IconeOuvrir = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
)
export const IconeEnregistrer = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M12 3v12m0 0-4-4m4 4 4-4" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
)
export const IconeNouveau = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
    <path d="M14 3v6h6M12 12v6M9 15h6" />
  </svg>
)
export const IconeCasque = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3.5l-2-2.5h-3l-2 2.5H5a2 2 0 0 1-2-2z" />
  </svg>
)
export const IconeLecture = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M7 4v16l13-8z" fill="currentColor" />
  </svg>
)
export const IconePause = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" />
  </svg>
)
export const IconeRecommencer = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
)
export const IconePivoterG = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6" />
    <path d="M4 4v4.6h4.6" />
  </svg>
)
export const IconePivoterD = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.6" />
    <path d="M20 4v4.6h-4.6" />
  </svg>
)
export const IconeDupliquer = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <rect x="8" y="8" width="13" height="13" rx="2" />
    <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
  </svg>
)
export const IconeSupprimer = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
)
export const IconeInfo = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base({ width: 14, height: 14, ...p })}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6M12 7.5v.5" />
  </svg>
)
export const IconePartager = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="18" cy="5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="19" r="2.5" />
    <path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" />
  </svg>
)
export const IconeAide = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17v.5" />
  </svg>
)

/** Pictogrammes du catalogue (vue de dessus stylisée). */
export function PictoConvoyeur({
  forme,
  transport,
}: {
  forme: 'droit' | 'courbe'
  transport: 'rouleaux' | 'bande'
}) {
  const traits =
    transport === 'rouleaux'
      ? forme === 'droit'
        ? Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={10 + i * 5} y1={14} x2={10 + i * 5} y2={34} />
          ))
        : Array.from({ length: 7 }, (_, i) => {
            const a = (i / 6) * (Math.PI / 2)
            return (
              <line
                key={i}
                x1={10 + 12 * Math.sin(a)}
                y1={42 - 12 * Math.cos(a)}
                x2={10 + 32 * Math.sin(a)}
                y2={42 - 32 * Math.cos(a)}
              />
            )
          })
      : null
  return (
    <svg width="64" height="48" viewBox="0 0 64 48" aria-hidden className="picto">
      {forme === 'droit' ? (
        <rect
          x="6"
          y="12"
          width="52"
          height="24"
          rx="2"
          className={transport === 'bande' ? 'picto-bande' : 'picto-cadre'}
        />
      ) : (
        <path
          d="M10 10 A32 32 0 0 1 42 42 L22 42 A12 12 0 0 0 10 30 Z"
          className={transport === 'bande' ? 'picto-bande' : 'picto-cadre'}
        />
      )}
      <g className="picto-rouleaux">{traits}</g>
      {forme === 'droit' ? <path d="M28 24h10m-4-4 4 4-4 4" className="picto-fleche" /> : null}
    </svg>
  )
}
