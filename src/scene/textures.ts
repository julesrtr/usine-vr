import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'

/**
 * Textures générées par le code (aucun fichier à télécharger) : béton, carton, bande,
 * rouleaux. Générateur pseudo-aléatoire à graine fixe : le rendu est identique à
 * chaque chargement (utile pour comparer les captures d'écran).
 */

function aleatoire(graine: number) {
  let t = graine >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function toile(
  taille: number,
  dessiner: (ctx: CanvasRenderingContext2D, alea: () => number) => void,
  graine: number,
) {
  const canvas = document.createElement('canvas')
  canvas.width = taille
  canvas.height = taille
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D indisponible')
  dessiner(ctx, aleatoire(graine))
  return canvas
}

function enTexture(canvas: HTMLCanvasElement, couleur: boolean): Texture {
  const t = new CanvasTexture(canvas)
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  t.anisotropy = 8
  if (couleur) t.colorSpace = SRGBColorSpace
  return t
}

const cache = new Map<string, Texture>()
const memo = (cle: string, creer: () => Texture) => {
  let t = cache.get(cle)
  if (!t) {
    t = creer()
    cache.set(cle, t)
  }
  return t
}

/** Béton poli : taches douces, grain fin, quelques traces. */
export const textureBeton = () =>
  memo('beton', () =>
    enTexture(
      toile(
        1024,
        (ctx, alea) => {
          ctx.fillStyle = '#9a9c9d'
          ctx.fillRect(0, 0, 1024, 1024)
          // Grandes taches (variations de teinte du béton)
          for (let i = 0; i < 90; i++) {
            const x = alea() * 1024
            const y = alea() * 1024
            const r = 60 + alea() * 220
            const g = ctx.createRadialGradient(x, y, 0, x, y, r)
            const clair = alea() > 0.5
            g.addColorStop(0, clair ? 'rgba(255,255,255,0.06)' : 'rgba(40,40,40,0.07)')
            g.addColorStop(1, 'rgba(0,0,0,0)')
            ctx.fillStyle = g
            for (const dx of [-1024, 0, 1024])
              for (const dy of [-1024, 0, 1024]) {
                ctx.save()
                ctx.translate(dx, dy)
                ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
                ctx.restore()
              }
          }
          // Grain fin
          const img = ctx.getImageData(0, 0, 1024, 1024)
          for (let i = 0; i < img.data.length; i += 4) {
            const n = (alea() - 0.5) * 18
            img.data[i] = (img.data[i] ?? 0) + n
            img.data[i + 1] = (img.data[i + 1] ?? 0) + n
            img.data[i + 2] = (img.data[i + 2] ?? 0) + n
          }
          ctx.putImageData(img, 0, 0)
          // Traces de roues et rayures légères
          ctx.strokeStyle = 'rgba(60,60,60,0.05)'
          for (let i = 0; i < 25; i++) {
            ctx.lineWidth = 1 + alea() * 6
            ctx.beginPath()
            const y = alea() * 1024
            ctx.moveTo(0, y)
            ctx.bezierCurveTo(300, y + alea() * 80 - 40, 700, y + alea() * 80 - 40, 1024, y)
            ctx.stroke()
          }
        },
        7,
      ),
      true,
    ),
  )

/** Carton ondulé avec ruban adhésif et marquage du lot. */
export const textureCarton = (lot: 'A' | 'B') =>
  memo(`carton-${lot}`, () =>
    enTexture(
      toile(
        256,
        (ctx, alea) => {
          ctx.fillStyle = '#b98a59'
          ctx.fillRect(0, 0, 256, 256)
          for (let i = 0; i < 1400; i++) {
            ctx.fillStyle = `rgba(${alea() > 0.5 ? '255,230,200' : '90,60,30'},${0.04 + alea() * 0.05})`
            ctx.fillRect(alea() * 256, alea() * 256, 1 + alea() * 2, 6 + alea() * 18)
          }
          ctx.fillStyle = 'rgba(214,178,128,0.9)' // ruban
          ctx.fillRect(108, 0, 40, 256)
          ctx.fillStyle = 'rgba(40,30,20,0.85)'
          ctx.font = 'bold 30px sans-serif'
          ctx.fillText(`LOT ${lot}`, 14, 238)
          ctx.font = '20px sans-serif'
          ctx.fillText(lot === 'A' ? '↑ HAUT' : '↑ HAUT', 160, 30)
        },
        lot === 'A' ? 11 : 13,
      ),
      true,
    ),
  )

/** Bande caoutchouc avec nervures transversales (rend le mouvement visible). */
export const textureBande = () =>
  memo('bande', () =>
    enTexture(
      toile(
        128,
        (ctx, alea) => {
          ctx.fillStyle = '#2b2e32'
          ctx.fillRect(0, 0, 128, 128)
          for (let i = 0; i < 600; i++) {
            ctx.fillStyle = `rgba(255,255,255,${alea() * 0.035})`
            ctx.fillRect(alea() * 128, alea() * 128, 2, 2)
          }
          ctx.fillStyle = 'rgba(255,255,255,0.07)'
          for (let y = 0; y < 128; y += 16) ctx.fillRect(0, y, 128, 3)
        },
        5,
      ),
      true,
    ),
  )

/** Rouleau zingué avec une soudure sombre (rend la rotation visible). */
export const textureRouleau = () =>
  memo('rouleau', () =>
    enTexture(
      toile(
        64,
        (ctx) => {
          const g = ctx.createLinearGradient(0, 0, 64, 0)
          g.addColorStop(0, '#c9d0d6')
          g.addColorStop(0.5, '#eef1f3')
          g.addColorStop(1, '#b9c1c8')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, 64, 64)
          ctx.fillStyle = 'rgba(70,80,90,0.55)'
          ctx.fillRect(4, 0, 5, 64)
        },
        3,
      ),
      true,
    ),
  )
