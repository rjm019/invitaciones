/**
 * Capturas con las animaciones congeladas, para comprobar que un cambio de rendimiento no
 * cambia el diseño. Corre dentro de la imagen `capturas-landing:local` (ver README.md).
 *
 *   node comparar.mjs capturar <slug> <carpeta>      una captura por sección y por tiempo
 *   node comparar.mjs diff <carpetaA> <carpetaB>     diferencia pixel a pixel por captura
 *
 * El reloj va fijo (la cuenta regresiva no cambia entre corridas) y las animaciones se
 * detienen en tiempos fijos con `document.getAnimations()`, así que dos corridas del mismo
 * código dan la misma imagen.
 */
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const BASE = process.env.SITIO ?? 'http://localhost:5173'
const TIMES = [1000, 3700]
const CLOCK = Date.UTC(2026, 10, 12, 18, 0, 0)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const launch = () =>
  puppeteer.launch({
    executablePath: '/usr/bin/chromium-browser',
    // La música siempre arranca (de ella depende el reproductor y el móvil de cuna).
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
    timeout: 180000,
    protocolTimeout: 900000,
  })

/**
 * Abre la portada (sobre, moño…) y comprueba que se abrió: un clic que cae mientras la
 * pantalla de espera sigue encima no abre nada, y la comparación quedaría con otra página.
 */
export async function openCover(page) {
  await page.waitForFunction(() => !document.querySelector('.invitation__loader'), { timeout: 300000 })
  await sleep(1500)
  const locked = () => page.evaluate(() => document.documentElement.classList.contains('is-scroll-locked'))
  if (!(await locked())) return
  for (let attempt = 0; attempt < 5 && (await locked()); attempt++) {
    const button = await page.$('main > section:first-child button')
    if (button) await button.click().catch(() => {})
    await sleep(2000)
  }
  if (await locked()) throw new Error('La portada no se abrió')
}

async function capture(slug, dir) {
  fs.mkdirSync(dir, { recursive: true })
  const browser = await launch()
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.evaluateOnNewDocument((now) => {
    const Real = Date
    class Fixed extends Real {
      constructor(...args) {
        if (args.length) super(...args)
        else super(now)
      }
      static now() {
        return now
      }
    }
    window.Date = Fixed
    // El reproductor flotante aparece según cuándo arranca la canción: fuera de la comparación.
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style')
      style.textContent = '.mini-player{visibility:hidden!important}html{scroll-behavior:auto!important}'
      document.head.append(style)
    })
  }, CLOCK)
  await page.goto(`${BASE}/e/${slug}`, { waitUntil: 'domcontentloaded', timeout: 300000 })
  await page.waitForSelector('.invitation.is-ready', { timeout: 300000 })
  await page.waitForFunction(() => document.querySelectorAll('main > section').length > 1, { timeout: 300000 })
  await openCover(page)
  await sleep(14000)
  const count = await page.evaluate(() => document.querySelectorAll('main > section').length)
  for (let i = 0; i < count; i++) {
    // Scroll a pixel entero: un scroll fraccionario corre el dibujo medio pixel.
    await page.evaluate((n) => {
      const top = document.querySelectorAll('main > section')[n].getBoundingClientRect().top
      window.scrollTo(0, Math.round(window.scrollY + top))
    }, i)
    await sleep(8000)
    for (const t of TIMES) {
      await page.evaluate((time) => {
        for (const a of document.getAnimations()) {
          a.pause()
          a.currentTime = time
        }
      }, t)
      await sleep(400)
      const name = `${String(i).padStart(2, '0')}-${t}.png`
      await page.screenshot({ path: path.join(dir, name) })
      console.log(name)
    }
  }
  await browser.close()
}

async function diff(dirA, dirB) {
  const browser = await launch()
  const page = await browser.newPage()
  const files = fs.readdirSync(dirA).filter((f) => f.endsWith('.png')).sort()
  let worst = 0
  for (const file of files) {
    const other = path.join(dirB, file)
    if (!fs.existsSync(other)) {
      console.log(`${file}: falta en ${dirB}`)
      continue
    }
    const a = fs.readFileSync(path.join(dirA, file)).toString('base64')
    const b = fs.readFileSync(other).toString('base64')
    const r = await page.evaluate(
      async (x, y) => {
        const load = (s) =>
          new Promise((res) => {
            const img = new Image()
            img.onload = () => {
              const c = document.createElement('canvas')
              c.width = img.width
              c.height = img.height
              const ctx = c.getContext('2d')
              ctx.drawImage(img, 0, 0)
              res(ctx.getImageData(0, 0, img.width, img.height).data)
            }
            img.src = `data:image/png;base64,${s}`
          })
        const [A, B] = await Promise.all([load(x), load(y)])
        if (A.length !== B.length) return { size: true }
        let n = 0
        let n32 = 0
        let max = 0
        let sum = 0
        for (let i = 0; i < A.length; i += 4) {
          const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2]))
          if (d) n++
          if (d > 32) n32++
          if (d > max) max = d
          sum += d
        }
        const px = A.length / 4
        return { diff: (100 * n) / px, over32: (100 * n32) / px, max, mean: sum / px }
      },
      a,
      b,
    )
    if (r.size) console.log(`${file}: tamaños distintos`)
    else {
      worst = Math.max(worst, r.over32)
      console.log(
        `${file}: distintos ${r.diff.toFixed(2)}% | >32: ${r.over32.toFixed(3)}% | máx ${r.max} | media ${r.mean.toFixed(3)}`,
      )
    }
  }
  console.log(`peor >32: ${worst.toFixed(3)}%`)
  await browser.close()
}

const [mode, a, b] = process.argv.slice(2)
if (mode === 'capturar' && a && b) await capture(a, b)
else if (mode === 'diff' && a && b) await diff(a, b)
else {
  console.error('uso: comparar.mjs capturar <slug> <carpeta> | comparar.mjs diff <carpetaA> <carpetaB>')
  process.exit(1)
}
