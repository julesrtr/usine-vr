import { expect, test } from '@playwright/test'

test('un plan fait sur ordinateur s’ouvre ailleurs par son lien de partage', async ({
  browser,
  page,
}) => {
  const erreurs: string[] = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  await page.goto('/?exemple&sans-emulateur')

  // L'équipe renomme son plan et modifie la ligne.
  const nom = page.getByLabel('Nom du plan')
  await nom.fill('Équipe 7 — ligne A')
  await nom.press('Enter')
  await page.getByRole('button', { name: /Convoyeur à rouleaux/ }).click()
  await page.mouse.click(800, 700)
  await expect(page.getByLabel('Nom du convoyeur')).toHaveValue('Convoyeur à rouleaux 1')

  // Partager : le lien apparaît.
  await page.getByRole('button', { name: /Partager/ }).click()
  const lien = await page.getByLabel('Lien de partage').inputValue()
  expect(lien).toContain('#plan=')
  await page.screenshot({ path: 'captures/partage.png' })
  expect(erreurs).toEqual([])
  // On ferme la première page : deux scènes 3D en rendu logiciel sont très lentes.
  await page.close()

  // Un autre appareil (navigateur vierge, sans aucun plan enregistré) ouvre le lien.
  const autre = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    storageState: 'e2e/etat-initial.json',
  })
  const casque = await autre.newPage()
  const erreursCasque: string[] = []
  casque.on('pageerror', (e) => erreursCasque.push(e.message))
  await casque.goto(lien.replace(/^https?:\/\/[^/]+/, 'http://localhost:5173') + '')
  await expect(casque.getByLabel('Nom du plan')).toHaveValue('Équipe 7 — ligne A', {
    timeout: 20_000,
  })
  await expect(casque.locator('.chiffres dd').first()).toHaveText('6')
  // Le plan reste dans « Mes plans » et le lien est retiré de l'adresse.
  expect(casque.url()).not.toContain('#plan=')
  await casque.getByRole('button', { name: /Mes plans/ }).click()
  await expect(casque.locator('.liste-plans li.ouvert')).toContainText('Équipe 7 — ligne A')
  await casque.screenshot({ path: 'captures/mes-plans.png' })
  await autre.close()

  expect(erreursCasque).toEqual([])
})

test('deux équipes sur le même navigateur gardent chacune leur plan', async ({ page }) => {
  await page.goto('/?exemple&sans-emulateur')
  await page.getByRole('button', { name: /Mes plans/ }).click()
  await page.getByRole('button', { name: /Nouveau plan/ }).click()
  await expect(page.getByLabel('Nom du plan')).toHaveValue('Nouveau plan')
  await expect(page.locator('.chiffres dd').first()).toHaveText('0')

  // Retour au plan de l'autre équipe : intact.
  await page.getByRole('button', { name: /Mes plans/ }).click()
  await page
    .getByRole('button', { name: /Ligne d’exemple/ })
    .first()
    .click()
  await expect(page.locator('.chiffres dd').first()).toHaveText('5')

  // Après rechargement, le dernier plan ouvert revient.
  await page.goto('/?sans-emulateur')
  await expect(page.locator('.chiffres dd').first()).toHaveText('5')
})
