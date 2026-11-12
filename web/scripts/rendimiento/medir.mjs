/**
 * Mide el rendimiento de una invitación en un celular simulado (390 px). Corre dentro de la
 * imagen `capturas-landing:local` (ver README.md). El contenedor pinta por software: los
 * números sirven para comparar antes y después, no como valor absoluto.
 *
 *   node medir.mjs <slug>
 *
 * Reporta: elementos al cargar, y, después de recorrer toda la página, arriba y a media
 * página: cuadros por segundo, animaciones corriendo, secciones en pausa, tiempo del hilo
 * principal y elementos cuyo estilo se recalcula por cuadro.
 */
import puppeteer from 'puppeteer-core'

const BASE = process.env.SITIO ?? 'http://localhost:5173'
const slug = process.argv[2]
if (!slug) {
  console.error('uso: medir.mjs <slug>')
  process.exit(1)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium-browser',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
  timeout: 180000,
  protocolTimeout: 900000,
})
const page = await browser.newPage()
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const cdp = await page.createCDPSession()
await cdp.send('Performance.enable')
const metrics = async () =>
  Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))

const t0 = Date.now()
await page.goto(`${BASE}/e/${slug}`, { waitUntil: 'domcontentloaded', timeout: 300000 })
await page.waitForSelector('.invitation.is-ready', { timeout: 300000 })
const ready = Date.now() - t0
await page.waitForFunction(() => document.querySelectorAll('main > section').length > 1, { timeout: 300000 })
const button = await page.$('main > section:first-child button')
if (button) await button.click().catch(() => {})
await sleep(6000)
const loaded = await page.evaluate(() => ({
  sections: document.querySelectorAll('main > section').length,
  elements: document.querySelectorAll('*').length,
  filtered: document.querySelectorAll('svg [filter]').length,
}))
console.log(`lista en ${ready} ms | al cargar: ${JSON.stringify(loaded)}`)

// El invitado recorre toda la página una vez.
for (let i = 0; i < loaded.sections; i++) {
  await page.evaluate((n) => document.querySelectorAll('main > section')[n].scrollIntoView({ block: 'center' }), i)
  await sleep(900)
}
const after = await page.evaluate(() => ({
  elements: document.querySelectorAll('*').length,
  filtered: document.querySelectorAll('svg [filter]').length,
}))
console.log(`página recorrida: ${JSON.stringify(after)}`)

for (const i of [0, Math.floor(loaded.sections / 2)]) {
  await page.evaluate((n) => document.querySelectorAll('main > section')[n].scrollIntoView({ block: 'start' }), i)
  await sleep(9000)
  // En reposo (sin pedir cuadros): lo que el hilo principal trabaja por su cuenta.
  const r0 = await metrics()
  await page.tracing.start({ categories: ['devtools.timeline'] })
  await sleep(4000)
  const trace = JSON.parse(Buffer.from(await page.tracing.stop()).toString('utf8')).traceEvents
  const r1 = await metrics()
  let recalcs = 0
  let recalculated = 0
  for (const e of trace) {
    if (e.name === 'UpdateLayoutTree' && e.args?.elementCount) {
      recalcs++
      recalculated += e.args.elementCount
    }
  }
  const frames = await page.evaluate(
    () =>
      new Promise((res) => {
        let c = 0
        const start = performance.now()
        const tick = (t) => {
          c++
          if (t - start < 4000) requestAnimationFrame(tick)
          else
            res({
              fps: c / ((t - start) / 1000),
              running: document.getAnimations().filter((a) => a.playState === 'running').length,
              idle: document.querySelectorAll('main > section.is-idle').length,
            })
        }
        requestAnimationFrame(tick)
      }),
  )
  console.log(
    `sección ${i}: ${frames.fps.toFixed(1)} fps | animaciones corriendo ${frames.running} | en pausa ${frames.idle}/${loaded.sections}` +
      ` | hilo principal en reposo ${Math.round((r1.TaskDuration - r0.TaskDuration) * 1000)} ms de 4000` +
      ` | estilo: ${recalcs} recálculos, ${recalculated} elementos`,
  )
}
await browser.close()
