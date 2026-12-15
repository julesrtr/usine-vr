import { expect, test, type Page } from '@playwright/test'

type Etat = {
  camera: { projectionMatrix: { elements: number[] }; matrixWorldInverse: { elements: number[] } }
  size: { width: number; height: number; left: number; top: number }
}

async function versEcran(page: Page, x: number, y: number, z: number) {
  return page.evaluate(
    ([px, py, pz]) => {
      const etat = (window as unknown as { __etatR3F: () => Etat }).__etatR3F()
      const mult = (m: number[], a: number[]) =>
        [0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].reduce((s, c) => s + (m[c * 4 + r] ?? 0) * (a[c] ?? 0), 0),
        )
      const clip = mult(
        etat.camera.projectionMatrix.elements,
        mult(etat.camera.matrixWorldInverse.elements, [px, py, pz, 1]),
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

async function convoyeur(page: Page, nom: string) {
  return page.evaluate((n) => {
    const b = JSON.parse(localStorage.getItem('usine-vr:plans') ?? '{}')
    return (
      b.plans[b.courant].convoyeurs as Array<{
        id: string
        nom: string
        x: number
        z: number
        rotation: number
        longueur: number
        hauteur: number
      }>
    ).find((c) => c.nom === n)!
  }, nom)
}

const milieu = (c: {
  x: number
  z: number
  rotation: number
  longueur: number
  hauteur: number
}) => ({
  x: c.x + Math.cos(c.rotation) * (c.longueur / 2),
  y: c.hauteur,
  z: c.z - Math.sin(c.rotation) * (c.longueur / 2),
})

test('première visite : l’accueil explique les 3 étapes', async ({ browser }) => {
  const contexte = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    storageState: { cookies: [], origins: [] }, // vrai premier passage
  })
  const page = await contexte.newPage()
  await page.goto('http://localhost:5173/?exemple&sans-emulateur')
  await expect(page.getByRole('dialog', { name: 'Bienvenue' })).toBeVisible()
  await page.screenshot({ path: 'captures/accueil.png' })
  await page.getByRole('button', { name: 'C’est parti' }).click()
  await expect(page.getByRole('dialog', { name: 'Bienvenue' })).toBeHidden()
  await page.reload()
  await page.waitForTimeout(1500)
  await expect(page.getByRole('dialog', { name: 'Bienvenue' })).toBeHidden()
  await contexte.close()
})

for (const vue of ['3D', 'Plan'] as const) {
  test(`vue ${vue} : cliquer, tourner avec le bouton au-dessus, glisser`, async ({ page }) => {
    const erreurs: string[] = []
    page.on('pageerror', (e) => erreurs.push(e.message))
    await page.goto('/?exemple&sans-emulateur')
    await page.getByRole('group', { name: 'Vue' }).getByRole('button', { name: vue }).click()
    await page.waitForTimeout(2000)

    // Cliquer sur le convoyeur isolé de fin de ligne.
    const c = await convoyeur(page, 'Vers la palettisation')
    const m = milieu(c)
    const p = await versEcran(page, m.x, m.y, m.z)
    await page.mouse.click(p.x, p.y)
    const barre = page.getByRole('toolbar', { name: /Vers la palettisation/ })
    await expect(barre).toBeVisible()
    await page.screenshot({ path: `captures/actions-${vue.toLowerCase()}.png` })

    // Tourner avec le bouton au-dessus du convoyeur.
    await barre.getByRole('button', { name: /↺ Tourner/ }).click()
    const tourne = await convoyeur(page, 'Vers la palettisation')
    expect(Math.abs(Math.abs(tourne.rotation - c.rotation) - Math.PI / 2)).toBeLessThan(0.01)

    // Glisser : le convoyeur suit la souris (la caméra ne bouge pas).
    const m2 = milieu(tourne)
    const depart = await versEcran(page, m2.x, m2.y, m2.z)
    const arrivee = await versEcran(page, m2.x + 3, m2.y, m2.z + 3)
    await page.mouse.move(depart.x, depart.y)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++)
      await page.mouse.move(
        depart.x + ((arrivee.x - depart.x) * i) / 8,
        depart.y + ((arrivee.y - depart.y) * i) / 8,
      )
    await page.mouse.up()
    const deplace = await convoyeur(page, 'Vers la palettisation')
    expect(Math.hypot(deplace.x - tourne.x, deplace.z - tourne.z)).toBeGreaterThan(2)
    expect(erreurs).toEqual([])
  })
}
