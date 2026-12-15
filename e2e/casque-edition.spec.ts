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

/**
 * Oriente la manette droite vers un point du monde. Le rayon ne part pas exactement de la
 * poignée et n'a pas tout à fait son orientation : on mesure le rayon réel et on corrige
 * l'orientation de la manette en quelques itérations.
 */
async function viser(
  page: Page,
  cible: { x: number; y: number; z: number },
  /** Position de la manette (locale au joueur). Par défaut : main droite basse. */
  main: [number, number, number] = [0.25, 1.3, -0.3],
) {
  await page.evaluate((p) => {
    const m = (window as unknown as { __casqueEmule: Casque }).__casqueEmule.controllers.right
    m.position.set(p[0], p[1], p[2])
  }, main)
  for (let i = 0; i < 6; i++) {
    // Laisser au moins une image se dessiner (le rendu logiciel est lent).
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    )
    const fini = await page.evaluate((c) => {
      type Repere = { matrixWorld: { elements: number[] } }
      const w = window as unknown as { __casqueEmule: Casque; __rayonDroit: () => Repere | null }
      const m = w.__casqueEmule.controllers.right
      const r = w.__rayonDroit()
      if (!r) return false
      const e = r.matrixWorld.elements
      const o = { x: e[12]!, y: e[13]!, z: e[14]! }
      const norme = (v: { x: number; y: number; z: number }) => {
        const n = Math.hypot(v.x, v.y, v.z)
        return { x: v.x / n, y: v.y / n, z: v.z / n }
      }
      const actuel = norme({ x: -e[8]!, y: -e[9]!, z: -e[10]! }) // −Z du repère du rayon
      const voulu = norme({ x: c.x - o.x, y: c.y - o.y, z: c.z - o.z })
      const dot = actuel.x * voulu.x + actuel.y * voulu.y + actuel.z * voulu.z
      if (dot > 0.99999) return true
      // Rotation de « actuel » vers « voulu », appliquée à l'orientation de la manette.
      const ax = {
        x: actuel.y * voulu.z - actuel.z * voulu.y,
        y: actuel.z * voulu.x - actuel.x * voulu.z,
        z: actuel.x * voulu.y - actuel.y * voulu.x,
      }
      let d = { x: ax.x, y: ax.y, z: ax.z, w: 1 + dot }
      const nd = Math.hypot(d.x, d.y, d.z, d.w)
      d = { x: d.x / nd, y: d.y / nd, z: d.z / nd, w: d.w / nd }
      const q = m.quaternion
      m.quaternion.set(
        d.w * q.x + d.x * q.w + d.y * q.z - d.z * q.y,
        d.w * q.y - d.x * q.z + d.y * q.w + d.z * q.x,
        d.w * q.z + d.x * q.y - d.y * q.x + d.z * q.w,
        d.w * q.w - d.x * q.x - d.y * q.y - d.z * q.z,
      )
      return false
    }, cible)
    if (fini) break
  }
  await page.waitForTimeout(250)
}

/** Attend que quelques images soient réellement dessinées (le rendu de test est lent). */
async function images(page: Page, n = 3) {
  for (let i = 0; i < n; i++)
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))))
}

/** Appui ou relâchement de la gâchette, maintenu le temps de plusieurs images. */
async function gachette(page: Page, appui: boolean) {
  await page.evaluate(
    (v) => {
      ;(
        window as unknown as { __casqueEmule: Casque }
      ).__casqueEmule.controllers.right.updateButtonValue('trigger', v)
    },
    appui ? 1 : 0,
  )
  await images(page, 3)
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
  const origine = () =>
    page.evaluate(() => ({
      ...(window as unknown as { __origineXR: { position: V3 } }).__origineXR.position,
    }))
  const avant = await origine()
  await page.evaluate(() => {
    const m = (window as unknown as { __casqueEmule: Casque }).__casqueEmule.controllers.right
    m.position.set(0.25, 1.3, -0.3)
    m.quaternion.set(-0.38, 0, 0, 0.92) // incliné vers le bas
    m.updateAxes('thumbstick', 0, -1)
  })
  // On attend que l'anneau vert apparaisse (le rendu peut être lent), puis on relâche.
  await expect
    .poll(() =>
      page.evaluate(() => {
        let visible = false
        ;(
          window as unknown as {
            __etatR3F: () => {
              scene: {
                traverse(f: (o: { visible: boolean; geometry?: { type: string } }) => void): void
              }
            }
          }
        )
          .__etatR3F()
          .scene.traverse((o) => {
            if (o.geometry?.type === 'RingGeometry' && o.visible) visible = true
          })
        return visible
      }),
    )
    .toBe(true)
  await page.evaluate(() =>
    (window as unknown as { __casqueEmule: Casque }).__casqueEmule.controllers.right.updateAxes(
      'thumbstick',
      0,
      0,
    ),
  )
  await expect
    .poll(async () => {
      const apres = await origine()
      return Math.hypot(apres.x - avant.x, apres.z - avant.z)
    })
    .toBeGreaterThan(0.3)
  expect(erreurs).toEqual([])
})

/** Nom de l'objet (ou d'un parent nommé) que touche le rayon de la manette droite. */
async function objetVise(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    type Obj = { name: string; parent: Obj | null }
    type Ptr = { type: string; enabled: boolean; intersection?: { distance: number; object: Obj } }
    const noms: string[] = []
    for (const [, ptr] of (globalThis as unknown as { pointerEventspointerMap: Map<number, Ptr> })
      .pointerEventspointerMap) {
      if (
        ptr.type !== 'ray' ||
        !ptr.enabled ||
        !ptr.intersection ||
        ptr.intersection.distance > 1e6
      )
        continue
      for (let o: Obj | null = ptr.intersection.object; o; o = o.parent)
        if (o.name) noms.push(o.name)
    }
    return noms
  })
}

/** Vise un bouton 3D nommé et vérifie que le rayon le touche avant de continuer. */
async function viserBouton(page: Page, nom: string, main?: [number, number, number]) {
  await expect
    .poll(
      async () => {
        const p = await positionBouton(page, nom)
        if (!p) return false
        await viser(page, p, main)
        return (await objetVise(page)).includes(nom)
      },
      { timeout: 30_000 },
    )
    .toBe(true)
}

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
  await viserBouton(page, 'action:Compris')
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
  await page.screenshot({ path: 'captures/casque-actions.png' })
  await viserBouton(page, 'action:Tourner à gauche')
  await gachette(page, true)
  await gachette(page, false)
  const apres = (await plan(page)).convoyeurs.find((x) => x.id === c.id)!
  expect(Math.abs(Math.abs(apres.rotation - c.rotation) - Math.PI / 2)).toBeLessThan(0.01)
  expect(erreurs).toEqual([])
})

test('dans le casque : menu « Rouleaux » puis gâchette sur le sol pose un convoyeur', async ({
  page,
}) => {
  const erreurs = await entrerEnVR(page)
  const avant = (await plan(page)).convoyeurs.length
  // Comme une vraie personne : la main droite au-dessus du menu tenu par la main gauche.
  await viserBouton(page, 'menu:Rouleaux', [-0.05, 1.85, -0.15])
  await gachette(page, true)
  await gachette(page, false)
  // Viser le sol devant soi, à droite de la ligne, et appuyer.
  const origine = await page.evaluate(() => ({
    ...(window as unknown as { __origineXR: { position: V3 } }).__origineXR.position,
  }))
  await viser(page, { x: origine.x + 2.5, y: 0, z: origine.z - 2 })
  await gachette(page, true)
  await gachette(page, false)
  await expect.poll(async () => (await plan(page)).convoyeurs.length).toBe(avant + 1)
  expect(erreurs).toEqual([])
})
