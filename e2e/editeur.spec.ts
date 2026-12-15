import { expect, test, type Page } from '@playwright/test'

type Etat = {
  camera: {
    updateMatrixWorld(): void
    projectionMatrix: { elements: number[] }
    matrixWorldInverse: { elements: number[] }
  }
  size: { width: number; height: number; left: number; top: number }
}

/** Position à l'écran d'un point de la scène (x, y, z en m). */
async function versEcran(page: Page, x: number, y: number, z: number) {
  return page.evaluate(
    ([px, py, pz]) => {
      const etat = (window as unknown as { __etatR3F: () => Etat }).__etatR3F()
      const v = [px, py, pz, 1] as [number, number, number, number]
      const mult = (m: number[], a: number[]) =>
        [0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].reduce((s, c) => s + (m[c * 4 + r] ?? 0) * (a[c] ?? 0), 0),
        )
      const clip = mult(
        etat.camera.projectionMatrix.elements,
        mult(etat.camera.matrixWorldInverse.elements, v),
      )
      const w = clip[3] ?? 1
      return {
        x: etat.size.left + (((clip[0] ?? 0) / w + 1) / 2) * etat.size.width,
        y: etat.size.top + ((1 - (clip[1] ?? 0) / w) / 2) * etat.size.height,
      }
    },
    [x, y, z],
  )
}

async function ouvrir(page: Page) {
  const erreurs: string[] = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  await page.goto('/?exemple&sans-emulateur')
  await expect(page.getByRole('heading', { name: 'Votre plan' })).toBeVisible()
  await page.waitForTimeout(2500)
  return erreurs
}

/** Milieu du convoyeur n° i du plan, lu dans la sauvegarde automatique. */
async function milieuConvoyeur(page: Page, nom: string) {
  const plan = await page.evaluate(() => JSON.parse(localStorage.getItem('usine-vr:plan') ?? '{}'))
  const c = (plan.convoyeurs as Array<Record<string, number | string>>).find((x) => x.nom === nom)
  if (!c) throw new Error(`Convoyeur introuvable : ${nom}`)
  const L = c.longueur as number
  const r = c.rotation as number
  return {
    x: (c.x as number) + Math.cos(r) * (L / 2),
    y: c.hauteur as number,
    z: (c.z as number) - Math.sin(r) * (L / 2),
  }
}

test('sélectionner un convoyeur affiche ses paramètres et permet de les régler', async ({
  page,
}) => {
  const erreurs = await ouvrir(page)
  // On attend la première sauvegarde automatique (après une modification) : on la force.
  await page.keyboard.press('Escape')
  await page.evaluate(() => localStorage.removeItem('usine-vr:plan'))
  await page.getByRole('button', { name: 'Exemple' }).click()
  await page.waitForTimeout(500)

  const m = await milieuConvoyeur(page, 'Ligne d’assemblage')
  const p = await versEcran(page, m.x, m.y, m.z)
  await page.mouse.click(p.x, p.y)
  await expect(page.getByLabel('Nom du convoyeur')).toHaveValue('Ligne d’assemblage')
  await expect(page.getByText('Capacité maximale')).toBeVisible()

  // Longueur : 6 m → 8 m par la saisie numérique.
  const longueur = page.locator('#champ-longueur')
  await longueur.fill('8')
  await expect(longueur).toHaveValue('8')
  await expect(page.getByText(/Trajet d’une boîte : 8,00 m/)).toBeVisible()

  await page.waitForTimeout(800)
  await page.screenshot({ path: 'captures/atelier-selection.png' })

  // Annuler ramène 6 m (bouton de la barre : le raccourci est laissé au champ qui a le focus).
  await page.getByRole('button', { name: 'Annuler', exact: true }).click()
  await expect(page.getByText(/Trajet d’une boîte : 6,00 m/)).toBeVisible()
  expect(erreurs).toEqual([])
})

test('poser un convoyeur depuis le catalogue', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await page.getByRole('button', { name: /Convoyeur à bande/ }).click()
  await expect(page.getByText('Pose en cours')).toBeVisible()
  const p = await versEcran(page, 0, 0, 6)
  await page.mouse.move(p.x, p.y)
  await page.waitForTimeout(400)
  await page.mouse.click(p.x, p.y)
  await expect(page.getByLabel('Nom du convoyeur')).toHaveValue('Convoyeur à bande 1')
  await page.getByRole('button', { name: /Supprimer/ }).click()
  await expect(page.getByRole('heading', { name: 'Votre plan' })).toBeVisible()
  expect(erreurs).toEqual([])
})

test('vue en plan et simulation', async ({ page }) => {
  const erreurs = await ouvrir(page)
  await page.getByRole('button', { name: '×60' }).click()
  await page.getByRole('button', { name: /Plan/ }).first().click()
  await page.waitForTimeout(6000)
  await page.screenshot({ path: 'captures/atelier-plan.png' })
  const sorties = await page
    .locator('.indicateurs div', { hasText: 'Sorties' })
    .locator('dd')
    .innerText()
  expect(Number(sorties.replace(/\s/g, ''))).toBeGreaterThan(0)
  expect(erreurs).toEqual([])
})
