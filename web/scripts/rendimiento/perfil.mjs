/**
 * Perfil de rendimiento de una invitación en un celular simulado (390 px). Corre dentro de la
 * imagen `capturas-landing:local` (ver README.md). El contenedor pinta por software: sirve
 * para comparar antes y después, no como valor absoluto.
 *
 *   node perfil.mjs <slug> [--cpu=4] [--exigir "clave<=valor,…"]
 *
 * Imprime el detalle y una línea `RESUMEN {json}` con:
 *   fuera     grupos de animaciones fuera del compositor (traza blink.animations)
 *   reposo    máximo entre secciones de cuadros/s del hilo principal sin que nadie pida nada
 *   ocupado   máximo entre secciones de % del hilo principal ocupado
 *   elementos y filtros (`svg [filter]`) con la página recorrida
 *   filtroMP  megapixeles (a 3x) de región de filtro en secciones cercanas (máximo)
 *   capasMB   MB de capas de los elementos animados en secciones cercanas, a 3x (máximo)
 * Con --cpu (CPU ÷N): bajar (s para recorrer la página a 110 px cada 120 ms), largos (s de
 * `long-animation-frame` durante ese recorrido) y lista (ms hasta `.invitation.is-ready`).
 * Con --exigir sale con 1 si alguna clave pasa de su tope.
 */
import { BASE, abrirPortada, lanzar, sleep } from './comun.mjs'

const args = process.argv.slice(2)
const slug = args.find((a) => !a.startsWith('--'))
const opt = (name) => {
  const i = args.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`))
  if (i < 0) return undefined
  if (args[i].includes('=')) return args[i].split('=').slice(1).join('=')
  return args[i + 1]
}
const cpu = opt('cpu') ? Number(opt('cpu')) : 0
const exigir = opt('exigir')
if (!slug) {
  console.error('uso: perfil.mjs <slug> [--cpu=4] [--exigir "clave<=valor,…"]')
  process.exit(1)
}

const browser = await lanzar({ protocolTimeout: 3600000 })
const page = await browser.newPage()
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const cdp = await page.createCDPSession()
await cdp.send('Performance.enable')
const metrics = async () =>
  Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
const throttle = (rate) => cdp.send('Emulation.setCPUThrottlingRate', { rate })

await page.evaluateOnNewDocument(() => {
  window.__loaf = []
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__loaf.push(e.duration)
    }).observe({ type: 'long-animation-frame', buffered: true })
  } catch {
    // El navegador no lo trae: largos queda en 0.
  }
})

const summary = {}

// 1. Carga (con CPU lenta si se pidió) y portada.
if (cpu > 1) await throttle(cpu)
const t0 = Date.now()
await page.goto(`${BASE}/e/${slug}`, { waitUntil: 'domcontentloaded', timeout: 3600000 })
await page.waitForSelector('.invitation.is-ready', { timeout: 3600000 })
const lista = Date.now() - t0
await page.waitForFunction(() => document.querySelectorAll('main > section').length > 1, { timeout: 3600000 })
await abrirPortada(page)
await sleep(3000)
const sections = await page.evaluate(() => document.querySelectorAll('main > section').length)
console.log(`secciones ${sections} | lista en ${lista} ms`)

// 2. El invitado recorre toda la página una vez, con la traza de animaciones encendida.
await page.tracing.start({ categories: ['blink.animations'] })
for (let i = 0; i < sections; i++) {
  await page.evaluate((n) => document.querySelectorAll('main > section')[n].scrollIntoView({ block: 'center' }), i)
  await sleep(900)
}
const trace = JSON.parse(Buffer.from(await page.tracing.stop()).toString('utf8')).traceEvents
const IGNORAR = 1 << 17 // "sin cambio visible"
// Los eventos de una animación comparten `id2`, y ese número se reutiliza cuando termina: se
// recorren por hora, el de inicio ("b") trae el elemento y el aviso "n" con `compositeFailed`
// habla de la animación que tenga ese número en ese momento.
const idDe = (e) => `${e.pid}:${e.id2?.local ?? e.id2?.global ?? ''}`
const grupos = new Map()
const actual = new Map()
for (const e of trace.filter((t) => t.name === 'Animation' && t.id2).sort((a, b) => a.ts - b.ts)) {
  const d = e.args?.data
  if (e.ph === 'b' && d) {
    const clase = /class='([^' ]+)/.exec(d.nodeName ?? '')?.[1]
    actual.set(idDe(e), clase ?? `${d.nodeName ?? 'sin elemento'} ${d.displayName ?? ''}`.trim())
    continue
  }
  const flags = Number(d?.compositeFailed ?? 0) & ~IGNORAR
  if (!flags) continue
  const nombre = actual.get(idDe(e)) ?? 'sin nombre'
  const g = grupos.get(nombre) ?? { flags: 0, n: 0 }
  g.flags |= flags
  g.n++
  grupos.set(nombre, g)
}
summary.fuera = grupos.size
for (const [nombre, g] of grupos) console.log(`fuera del compositor: ${nombre} x${g.n} (máscara ${g.flags})`)

const total = await page.evaluate(() => ({
  elementos: document.querySelectorAll('*').length,
  filtros: document.querySelectorAll('svg [filter]').length,
}))
summary.elementos = total.elementos
summary.filtros = total.filtros

// 3. Bajar toda la página ya montada, a 110 px cada 120 ms.
if (cpu > 1) {
  await page.evaluate(() => window.scrollTo(0, 0))
  await sleep(3000)
  await page.evaluate(() => (window.__loaf.length = 0))
  const bajar = await page.evaluate(
    () =>
      new Promise((res) => {
        const start = performance.now()
        const paso = () => {
          const fin = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
          if (fin || performance.now() - start > 3000000) return res((performance.now() - start) / 1000)
          window.scrollBy(0, 110)
          setTimeout(paso, 120)
        }
        paso()
      }),
  )
  const loaf = await page.evaluate(() => window.__loaf.slice())
  summary.bajar = Math.round(bajar * 10) / 10
  summary.largos = Math.round((loaf.reduce((a, b) => a + b, 0) / 1000) * 10) / 10
  summary.lista = lista
  console.log(`bajar ${summary.bajar} s | peor cuadro ${(Math.max(0, ...loaf) / 1000).toFixed(1)} s (${loaf.length} largos)`)
  await throttle(1)
  await sleep(8000) // que termine lo que quedó pendiente con la CPU lenta
}

// 4. Reposo por sección (sin CPU lenta): cuadros/s y % ocupado del hilo principal, y lo que
// pesa en iPhone (región de filtros y capas de lo animado, a 3x) en las secciones cercanas.
const SEG = 2.5
let reposo = 0
let ocupado = 0
let filtroMP = 0
let capasMB = 0
for (let i = 0; i < sections; i++) {
  await page.evaluate((n) => document.querySelectorAll('main > section')[n].scrollIntoView({ block: 'start' }), i)
  await sleep(2500)
  const r0 = await metrics()
  await sleep(SEG * 1000)
  const r1 = await metrics()
  // El tiempo real entre las dos lecturas (con la página ocupada, el sueño dura de más).
  const span = r1.Timestamp - r0.Timestamp
  const fps = (r1.RecalcStyleCount - r0.RecalcStyleCount) / span
  const busy = ((r1.TaskDuration - r0.TaskDuration) / span) * 100
  const peso = await page.evaluate(() => {
    const DPR = 3
    const cercana = (el) => {
      const s = el.closest('main > section')
      return !!s && !s.classList.contains('is-idle')
    }
    let filtroPx = 0
    for (const el of document.querySelectorAll('svg [filter]')) {
      if (!cercana(el)) continue
      const id = /url\(["']?#([^"')]+)/.exec(el.getAttribute('filter') ?? '')?.[1]
      const f = id && document.getElementById(id)
      if (!f || !el.getScreenCTM) continue
      const m = el.getScreenCTM()
      if (!m) continue
      const sx = Math.hypot(m.a, m.b)
      const sy = Math.hypot(m.c, m.d)
      // Medidas del filtro: "112%" es una fracción de la caja del elemento; sin % son unidades del dibujo.
      const medida = (name, por) => {
        const v = f.getAttribute(name) ?? por
        return v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v)
      }
      let w
      let h
      if (f.getAttribute('filterUnits') === 'userSpaceOnUse') {
        w = medida('width', '0')
        h = medida('height', '0')
      } else {
        let box = { width: 0, height: 0 }
        try {
          box = el.getBBox()
        } catch {
          // Sin caja: no aporta.
        }
        w = box.width * medida('width', '1.2')
        h = box.height * medida('height', '1.2')
      }
      filtroPx += w * sx * DPR * (h * sy * DPR)
    }
    const objetivos = new Set()
    for (const a of document.getAnimations()) {
      const t = a.effect?.target
      if (t && a.playState === 'running' && t.getBoundingClientRect && cercana(t)) objetivos.add(t)
    }
    let capaBytes = 0
    for (const t of objetivos) {
      const r = t.getBoundingClientRect()
      capaBytes += r.width * DPR * (r.height * DPR) * 4
    }
    return { filtroMP: filtroPx / 1e6, capasMB: capaBytes / 1e6 }
  })
  reposo = Math.max(reposo, fps)
  ocupado = Math.max(ocupado, busy)
  filtroMP = Math.max(filtroMP, peso.filtroMP)
  capasMB = Math.max(capasMB, peso.capasMB)
  console.log(
    `sección ${i}: reposo ${fps.toFixed(1)} cuadros/s | ocupado ${busy.toFixed(0)} % | filtros ${peso.filtroMP.toFixed(2)} MP | capas ${peso.capasMB.toFixed(1)} MB`,
  )
}
summary.reposo = Math.round(reposo * 10) / 10
summary.ocupado = Math.round(ocupado)
summary.filtroMP = Math.round(filtroMP * 100) / 100
summary.capasMB = Math.round(capasMB * 10) / 10

await browser.close()

// Orden fijo del resumen.
const orden = ['fuera', 'reposo', 'ocupado', 'elementos', 'filtros', 'filtroMP', 'capasMB', 'bajar', 'largos', 'lista']
const resumen = Object.fromEntries(orden.filter((k) => k in summary).map((k) => [k, summary[k]]))
console.log(`RESUMEN ${JSON.stringify(resumen)}`)

if (exigir) {
  const fallas = []
  for (const parte of exigir.split(',')) {
    const m = /^\s*(\w+)\s*<=\s*([\d.]+)\s*$/.exec(parte)
    if (!m) {
      fallas.push(`condición no válida: "${parte}"`)
      continue
    }
    const valor = resumen[m[1]]
    if (valor === undefined) fallas.push(`${m[1]}: sin valor (¿falta --cpu?)`)
    else if (valor > Number(m[2])) fallas.push(`${m[1]} = ${valor} pasa de ${m[2]}`)
  }
  if (fallas.length) {
    console.error(`NO CUMPLE: ${fallas.join('; ')}`)
    process.exit(1)
  }
  console.log('CUMPLE lo exigido')
}
