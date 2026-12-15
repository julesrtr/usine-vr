import { chromium } from '@playwright/test'
const [url, script] = process.argv.slice(2)
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: 1600, height: 900 } })
p.on('pageerror', (e) => console.log('pageerror:', e.message))
p.on('requestfailed', (r) => console.log('échec:', r.url()))
p.on('response', (r) => r.status() >= 400 && console.log('HTTP', r.status(), r.url()))
await p.goto(url)
await p.waitForTimeout(3000)
console.log(JSON.stringify(await p.evaluate(script), null, 1))
await b.close()
