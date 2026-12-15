import { expect, test, type Page } from '@playwright/test'

/**
 * Édition dans le casque, pilotée par l'émulateur : on oriente la manette droite vers une
 * cible, on appuie sur la gâchette, et on vérifie l'effet sur le plan.
 */

type V3 = { x: number; y: number; z: number; set(x: number, y: number, z: number): void }
type Q = {
  x: number
  y: number
  z: number
  w: number
  set(x: number, y: number, z: number, w: number): void
}
type Manette = {
  position: V3
  quaternion: Q
  updateButtonValue(id: string, v: number): void
  updateAxes(id: string, x: number, y: number): void
}
type Casque = { position: V3; controllers: Record<'left' | 'right', Manette> }

type Convoyeur = {
  id: string
  nom: string
  x: number
  z: number
  rotation: number
  longueur: number
  hauteur: number
}

async function plan(page: Page): Promise<{ selection: string | null; convoyeurs: Convoyeur[] }> {
  return page.evaluate(() => {
    const b = JSON.parse(localStorage.getItem('usine-vr:plans') ?? '{}')
    const etat = (window as unknown as { __plan?: () => { selection: string | null } }).__plan?.()
    return { selection: etat?.selection ?? null, convoyeurs: b.plans[b.courant].convoyeurs }
  })
}

/** Oriente la manette droite (position locale au joueur) vers un point du monde. */
async function viser(page: Page, cible: { x: number; y: number; z: number }) {
  await page.evaluate((c) => {
    const casque = (window as unknown as { __casqueEmule: Casque }).__casqueEmule
    const origine = (window as unknown as { __origineXR: { position: V3 } }).__origineXR.position
    const m = casque.controllers.right
    m.position.set(0.25, 1.3, -0.3)
    const depart = { x: origine.x + 0.25, y: 1.3, z: origine.z - 0.3 }
    let d = { x: c.x - depart.x, y: c.y - depart.y, z: c.z - depart.z }
    const n = Math.hypot(d.x, d.y, d.z)
    d = { x: d.x / n, y: d.y / n, z: d.z / n }
    // Rotation de (0, 0, −1) vers d : q = (a × d, 1 + a·d), normalisé.
    const q = { x: d.y, y: -d.x, z: 0, w: 1 - d.z }
    const nq = Math.hypot(q.x, q.y, q.z, q.w)
    m.quaternion.set(q.x / nq, q.y / nq, q.z / nq, q.w / nq)
  }, cible)
  await page.waitForTimeout(400)
}

/** Appui ou relâchement de la gâchette (un clic = appui puis relâchement rapide). */
async function gachette(page: Page, appui: boolean) {
  await page.evaluate(
    (v) => {
      ;(
        window as unknown as { __casqueEmule: Casque }
      ).__casqueEmule.controllers.right.updateButtonValue('trigger', v)
    },
    appui ? 1 : 0,
  )
  await page.waitForTimeout(appui ? 150 : 500)
}

async function entrerEnVR(page: Page) {
  const erreurs: string[] = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  await page.goto('/?exemple&sans-devui')
  const bouton = page.getByRole('button', { name: 'Entrer en réalité virtuelle' })
  await expect(bouton).toBeEnabled({ timeout: 15_000 })
  await bouton.click()
  await page.waitForTimeout(2500)
  return erreurs
}

test('dans le casque : viser un convoyeur et appuyer le sélectionne', async ({ page }) => {
  const erreurs = await entrerEnVR(page)
  const { convoyeurs } = await plan(page)
  const c = convoyeurs.find((x) => x.nom === 'Ligne d’assemblage')!
  const milieu = {
    x: c.x + Math.cos(c.rotation) * (c.longueur / 2),
    y: c.hauteur,
    z: c.z - Math.sin(c.rotation) * (c.longueur / 2),
  }
  await viser(page, milieu)
  await gachette(page, true)
  await gachette(page, false)
  await page.screenshot({ path: 'captures/casque-selection.png' })
  expect((await plan(page)).selection).toBe(c.id)
  expect(erreurs).toEqual([])
})

test('dans le casque : glisser un convoyeur avec la gâchette le déplace', async ({ page }) => {
  const erreurs = await entrerEnVR(page)
  const { convoyeurs } = await plan(page)
  const c = convoyeurs.find((x) => x.nom === 'Vers la palettisation')!
  const milieu = {
    x: c.x + Math.cos(c.rotation) * (c.longueur / 2),
    y: c.hauteur,
    z: c.z - Math.sin(c.rotation) * (c.longueur / 2),
  }
  await viser(page, milieu)
  await gachette(page, true)
  await viser(page, { x: milieu.x, y: c.hauteur, z: milieu.z + 2 })
  await gachette(page, false)
  const apres = (await plan(page)).convoyeurs.find((x) => x.id === c.id)!
  expect(Math.hypot(apres.x - c.x, apres.z - c.z)).toBeGreaterThan(0.5)
  expect(erreurs).toEqual([])
})

test('dans le casque : le joystick droit vers l’avant permet de se téléporter sur le sol', async ({
  page,
}) => {
  const erreurs = await entrerEnVR(page)
  const avant = await page.evaluate(() => ({
    ...(window as unknown as { __origineXR: { position: V3 } }).__origineXR.position,
  }))
  await page.evaluate(() => {
    const m = (window as unknown as { __casqueEmule: Casque }).__casqueEmule.controllers.right
    m.position.set(0.25, 1.3, -0.3)
    m.quaternion.set(-0.38, 0, 0, 0.92) // incliné vers le bas
    m.updateAxes('thumbstick', 0, -1)
  })
  await page.waitForTimeout(800)
  await page.evaluate(() =>
    (window as unknown as { __casqueEmule: Casque }).__casqueEmule.controllers.right.updateAxes(
      'thumbstick',
      0,
      0,
    ),
  )
  await page.waitForTimeout(800)
  const apres = await page.evaluate(() => ({
    ...(window as unknown as { __origineXR: { position: V3 } }).__origineXR.position,
  }))
  expect(Math.hypot(apres.x - avant.x, apres.z - avant.z)).toBeGreaterThan(0.3)
  expect(erreurs).toEqual([])
})

/** Position dans le monde d'un bouton 3D (nommé « action:… »). */
async function positionBouton(page: Page, nom: string) {
  return page.evaluate((n) => {
    let cible: { matrixWorld: { elements: number[] } } | undefined
    const etat = (
      window as unknown as {
        __etatR3F: () => {
          scene: {
            traverse(f: (o: { name: string; matrixWorld: { elements: number[] } }) => void): void
          }
        }
      }
    ).__etatR3F()
    etat.scene.traverse((o) => {
      if (o.name === n) cible = o
    })
    if (!cible) return null
    const e = cible.matrixWorld.elements
    return { x: e[12]!, y: e[13]!, z: e[14]! }
  }, nom)
}

test('dans le casque : le bouton « Tourner à gauche » au-dessus du convoyeur le fait tourner', async ({
  page,
}) => {
  const erreurs = await entrerEnVR(page)
  // On ferme l'accueil avec « Compris ».
  const compris = await positionBouton(page, 'action:Compris')
  expect(compris).not.toBeNull()
  await viser(page, compris!)
  await gachette(page, true)
  await gachette(page, false)
  expect(await positionBouton(page, 'action:Compris')).toBeNull()

  const { convoyeurs } = await plan(page)
  const c = convoyeurs.find((x) => x.nom === 'Ligne d’assemblage')!
  const milieu = {
    x: c.x + Math.cos(c.rotation) * (c.longueur / 2),
    y: c.hauteur,
    z: c.z - Math.sin(c.rotation) * (c.longueur / 2),
  }
  await viser(page, milieu)
  await gachette(page, true)
  await gachette(page, false)
  await page.waitForTimeout(500)
  const bouton = await positionBouton(page, 'action:Tourner à gauche')
  expect(bouton).not.toBeNull()
  await page.screenshot({ path: 'captures/casque-actions.png' })
  await viser(page, bouton!)
  await gachette(page, true)
  await gachette(page, false)
  const apres = (await plan(page)).convoyeurs.find((x) => x.id === c.id)!
  expect(Math.abs(Math.abs(apres.rotation - c.rotation) - Math.PI / 2)).toBeLessThan(0.01)
  expect(erreurs).toEqual([])
})
