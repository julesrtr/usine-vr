import { expect, test } from '@playwright/test'

test.describe('accueil', () => {
  test('affiche la scène et le bouton VR (émulateur Quest sur localhost)', async ({ page }) => {
    const erreurs: string[] = []
    page.on('pageerror', (e) => erreurs.push(e.message))

    await page.goto('/?exemple')
    await expect(page.getByRole('heading', { name: 'Usine VR' })).toBeVisible()
    await expect(page.locator('canvas')).toBeVisible()

    // Sur localhost, @react-three/xr injecte l'émulateur IWER : la VR doit être proposée.
    const bouton = page.getByRole('button', { name: 'Entrer en réalité virtuelle' })
    await expect(bouton).toBeEnabled({ timeout: 15_000 })

    await page.waitForTimeout(1500) // laisser quelques images se dessiner
    await page.screenshot({ path: 'captures/atelier-bureau.png' })
    expect(erreurs).toEqual([])
  })

  test('entre en VR émulée sans erreur', async ({ page }) => {
    const erreurs: string[] = []
    page.on('pageerror', (e) => erreurs.push(e.message))

    await page.goto('/?exemple')
    const bouton = page.getByRole('button', { name: 'Entrer en réalité virtuelle' })
    await expect(bouton).toBeEnabled({ timeout: 15_000 })
    await bouton.click()
    await page.waitForTimeout(3000)
    await page.screenshot({ path: 'captures/atelier-vr-emulee.png' })
    expect(erreurs).toEqual([])
  })
})
