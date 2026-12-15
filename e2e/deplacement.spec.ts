import { expect, test, type Page } from '@playwright/test'

type CasqueEmule = {
  position: { x: number; y: number; z: number }
  controllers: Record<'left' | 'right', { updateAxes(id: string, x: number, y: number): void }>
}

/** Position de l'origine du joueur (déplacée par le joystick et la téléportation). */
async function positionTete(page: Page): Promise<{ x: number; z: number }> {
  return page.evaluate(() => {
    const o = (window as unknown as { __origineXR: { position: { x: number; z: number } } })
      .__origineXR
    return { x: o.position.x, z: o.position.z }
  })
}

test('le joystick gauche fait avancer dans la scène', async ({ page }) => {
  const erreurs: string[] = []
  page.on('pageerror', (e) => erreurs.push(e.message))

  await page.goto('/?exemple')
  const bouton = page.getByRole('button', { name: 'Entrer en réalité virtuelle' })
  await expect(bouton).toBeEnabled({ timeout: 15_000 })
  await bouton.click()
  await page.waitForTimeout(2000)

  const avant = await positionTete(page)
  // Joystick gauche poussé vers l'avant (y négatif = avant sur les manettes Quest).
  await page.evaluate(() => {
    const casque = (window as unknown as { __casqueEmule: CasqueEmule }).__casqueEmule
    casque.controllers.left.updateAxes('thumbstick', 0, -1)
  })
  await page.waitForTimeout(3000)
  await page.evaluate(() => {
    const casque = (window as unknown as { __casqueEmule: CasqueEmule }).__casqueEmule
    casque.controllers.left.updateAxes('thumbstick', 0, 0)
  })
  const apres = await positionTete(page)

  expect(apres.z).toBeLessThan(avant.z - 0.5) // on a avancé vers le cube (−z)
  expect(erreurs).toEqual([])
})
