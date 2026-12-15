import { chromium } from '@playwright/test'
const [url, sortie, attente = '2500'] = process.argv.slice(2)
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: 1600, height: 900 } })
p.on('pageerror', (e) => console.log('pageerror:', e.message))
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text().slice(0, 200)))
await p.goto(url)
await p.waitForTimeout(Number(attente))
await p.screenshot({ path: sortie })
await b.close()
