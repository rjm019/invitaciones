/**
 * Piezas que comparten los guiones de esta carpeta. Corren dentro de la imagen
 * `capturas-landing:local` (ver README.md); se copian juntos a /work.
 */
import puppeteer from 'puppeteer-core'

export const BASE = process.env.SITIO ?? 'http://localhost:5173'

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Abre Chromium. `protocolTimeout` (ms) sube el tope de las órdenes largas. */
export const lanzar = ({ protocolTimeout = 900000 } = {}) =>
  puppeteer.launch({
    executablePath: '/usr/bin/chromium-browser',
    // La música siempre arranca (de ella depende el reproductor y el móvil de cuna).
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
    timeout: 180000,
    protocolTimeout,
  })

/**
 * Abre la portada (sobre, moño…) y comprueba que se abrió: un clic que cae mientras la
 * pantalla de espera sigue encima no abre nada, y la comparación quedaría con otra página.
 */
export async function abrirPortada(page) {
  await page.waitForFunction(() => !document.querySelector('.invitation__loader'), { timeout: 300000 })
  await sleep(1500)
  const locked = () => page.evaluate(() => document.documentElement.classList.contains('is-scroll-locked'))
  if (!(await locked())) return
  for (let attempt = 0; attempt < 5 && (await locked()); attempt++) {
    // first-of-type: con el listón conductor, su capa es el primer hijo de la rejilla.
    const button = await page.$('main > section:first-of-type button')
    if (button) await button.click().catch(() => {})
    await sleep(2000)
  }
  if (await locked()) throw new Error('La portada no se abrió')
}
