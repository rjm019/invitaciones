import type { PanelBrand, PanelInvitation } from '@/types/panel'
import { isDarkPalette, mix, normalizeHex } from './colorService'
import { dateParts, hourMinute, time12h } from './dateFormatService'

/**
 * La imagen de cada invitación para mandarla por WhatsApp: qué dice y cómo se dibuja.
 * El enlace no se ve: va en el código QR (el mismo que leerá la recepción) y, al mandarla,
 * en un PDF que se abre al tocar cualquier parte (ver cardPdfService). Sin DOM: el lienzo,
 * las imágenes y el QR llegan ya cargados.
 */

/** 2:3, la proporción del fondo de la tarjeta (sobre al centro). */
export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1620

/** La franja del sobre, en fracción del alto: ahí va para quién es la invitación. */
const ENVELOPE = { top: 0.361, bottom: 0.67, seal: 0.546, passes: 0.647 }

export interface ShareCardText {
  /** "mis xv años" */
  kicker: string
  /** "Nat" */
  name: string
  /** "Familia Pérez" (el nombre de la invitación), si tiene. */
  guest: string | null
  /** "2 invitados" */
  passes: string
  /** "Sábado 28 de noviembre · 5:00 pm" */
  date: string
  /** "Celebremos juntos" (tarjeta_frase del layout) */
  phrase: string
  /** "esta etapa tan especial" (tarjeta_texto del layout) */
  text: string
  /** "Salón de Eventos Centala" y "Pachuca, Hidalgo" (vacíos si el evento no los trae). */
  venue: string
  city: string
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('es-MX') + s.slice(1)
const upper = (s: string) => s.toLocaleUpperCase('es-MX')

export function shareCardText(
  brand: PanelBrand,
  invitation: Pick<PanelInvitation, 'label' | 'passes' | 'url'>,
): ShareCardText {
  const zone = brand.timezone ?? 'America/Mexico_City'
  let date = ''
  if (brand.starts_at) {
    const d = dateParts(brand.starts_at, zone)
    date = `${capitalize(d.weekday)} ${d.day} de ${d.month} · ${time12h(hourMinute(brand.starts_at, zone))}`
  }
  return {
    kicker: brand.subtitle ?? '',
    name: brand.celebrant?.short_name || brand.celebrant?.full_name || brand.title,
    guest: invitation.label,
    passes: invitation.passes === 1 ? '1 invitado' : `${invitation.passes} invitados`,
    date,
    phrase: brand.card?.phrase ?? '',
    text: brand.card?.text ?? '',
    venue: brand.venue?.name ?? '',
    city: brand.venue?.city ?? '',
  }
}

/** Lo que se usa del contexto 2D del lienzo (en las pruebas, uno falso). */
export interface CardContext {
  font: string
  fillStyle: string | CanvasGradient | CanvasPattern
  strokeStyle: string | CanvasGradient | CanvasPattern
  lineWidth: number
  textAlign: CanvasTextAlign
  textBaseline: CanvasTextBaseline
  shadowColor: string
  shadowBlur: number
  shadowOffsetY: number
  letterSpacing?: string
  save(): void
  restore(): void
  fillRect(x: number, y: number, w: number, h: number): void
  strokeRect(x: number, y: number, w: number, h: number): void
  fillText(text: string, x: number, y: number): void
  measureText(text: string): { width: number; actualBoundingBoxDescent?: number }
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void
  arc(
    x: number,
    y: number,
    radius: number,
    start: number,
    end: number,
    counterclockwise?: boolean,
  ): void
  closePath(): void
  fill(): void
  stroke(): void
  /** Recorta lo que sigue a la figura en curso (la tarjeta de papelería y su textura). */
  clip?(): void
  globalAlpha?: number
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): CanvasGradient
  createRadialGradient(
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ): CanvasGradient
  drawImage(
    image: CanvasImageSource,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void
}

/** Una imagen ya cargada, con su tamaño natural. */
export interface CardImage {
  image: CanvasImageSource
  width: number
  height: number
}

/** Los módulos del QR (de la librería qrcode): `size` × `size`, por renglones; 1 = oscuro. */
export interface QrMatrix {
  size: number
  data: ArrayLike<number>
}

export interface CardArt {
  /** Fondo propio del evento, con el sobre al centro (tarjeta_fondo del layout). */
  background?: CardImage | null
  /** Si no hay fondo propio: el papel del tema, con un recuadro claro y el lacre al centro. */
  paper?: CardImage | null
  seal?: CardImage | null
  /** El QR del enlace: se dibuja aquí, con puntos del color de la invitación. */
  qr: QrMatrix
  /** Marco con transparencia (`tarjeta_marco`): con él se dibuja el diseño enmarcado. */
  frame?: CardImage | null
  /** Sello de arriba del diseño enmarcado (óvalo, monograma); sin él, va el nombre. */
  crest?: CardImage | null
  /** Papel interior del marco, en % de su imagen que queda fuera por cada lado. */
  frameZone?: Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>
  /** `papeleria`: la tarjeta de papelería (ver drawStationeryCard); si no, la de siempre. */
  design?: ShareCardDesign
  /** Fibras del papel de la tarjeta de papelería (una baldosa que se repite). */
  texture?: CardImage | null
  /** Los dibujos de la tarjeta de alberca (ver drawPoolCard). */
  pool?: Partial<Record<PoolArt, CardImage | null>>
}

export type PoolArt = 'palm' | 'palmLight' | 'ladder' | 'ball' | 'flamingo'

/**
 * Diseños de la tarjeta para WhatsApp (`tarjeta_diseno`): `sobre`, el de siempre (sobre al
 * centro, o enmarcado con `tarjeta_marco`), `papeleria`, la tarjeta con muesca, y `alberca`,
 * la de pool party (palmeras y alberca con el QR en un flotador).
 */
export const SHARE_CARD_DESIGNS = ['sobre', 'papeleria', 'alberca'] as const
export type ShareCardDesign = (typeof SHARE_CARD_DESIGNS)[number]

/**
 * Corrección de errores del QR por diseño. La papelería usa L: menos módulos, más grandes, y su
 * QR se lee mejor de lejos con el lector de la recepción; en pantalla no hay daño que corregir.
 * El de siempre sigue en Q (aguanta 25 %).
 */
export const QR_LEVEL: Record<ShareCardDesign, 'L' | 'Q'> = {
  sobre: 'Q',
  papeleria: 'L',
  alberca: 'L',
}

/** El diseño de la tarjeta: el del evento (`tarjeta_diseno`), si no el del tema, si no `sobre`. */
export function shareCardDesign(
  event: string | undefined | null,
  theme: string | undefined | null,
): ShareCardDesign {
  const known = (v: string | undefined | null): v is ShareCardDesign =>
    (SHARE_CARD_DESIGNS as readonly string[]).includes(v ?? '')
  return known(event) ? event : known(theme) ? theme : 'sobre'
}

/** Colores y fuentes del tema (los mismos tokens de la invitación). */
export interface CardStyle {
  bg: string
  text: string
  primary: string
  primarySoft: string
  accent: string
  script: string
  serif: string
  /** Las mayúsculas finas: "MIS XV AÑOS", el nombre y "PARA" (rol `engraved`). */
  engraved: string
  /** Invitación de fondo oscuro: el sobre se aclara apenas y el QR va en una placa clara. */
  dark?: boolean
  /** Versalitas de la tarjeta de papelería (rol `caps`; si no, `engraved`). */
  caps?: string
  /** Papel de la tarjeta de papelería, su filete y el oro fuerte (la sombra del foil). */
  paper?: string
  fillet?: string
  primaryStrong?: string
}

/**
 * Colores y letras de la tarjeta: de la paleta ya calculada de la invitación (token → color,
 * los mismos `--color-*`) y de sus fuentes por rol. Lo que falte, con los del tema base.
 */
export function cardStyle(
  colors: Record<string, string>,
  fonts: Record<string, { family: string } | undefined>,
): CardStyle {
  const pick = (token: string, fallback: string) => colors[token]?.trim() || fallback
  return {
    bg: pick('bg', '#f3f1ec'),
    text: pick('text', '#523c0b'),
    primary: pick('primary', '#96792c'),
    primarySoft: pick('primary-soft', '#e2c77a'),
    accent: pick('accent-strong', '#3d6a92'),
    script: fonts.script?.family ?? 'cursive',
    serif: fonts.serif?.family ?? 'Georgia',
    engraved: fonts.engraved?.family ?? fonts.caps?.family ?? 'Georgia',
    dark: isDarkPalette({ bg: pick('bg', '#f3f1ec') }),
    caps: fonts.caps?.family ?? fonts.engraved?.family ?? 'Georgia',
    paper: pick('paper', pick('surface', '#fbf8f3')),
    fillet: pick('filete', pick('borgona', pick('accent-strong', '#3d6a92'))),
    primaryStrong: pick('primary-strong', pick('primary', '#96792c')),
  }
}

/** El tamaño más grande (de `max` hacia abajo) en que el texto cabe en `maxWidth`. */
export function fitFont(
  ctx: Pick<CardContext, 'font' | 'measureText'>,
  text: string,
  font: (size: number) => string,
  max: number,
  maxWidth: number,
  min = Math.round(max * 0.5),
): number {
  let size = max
  ctx.font = font(size)
  while (size > min && ctx.measureText(text).width > maxWidth) {
    size -= 2
    ctx.font = font(size)
  }
  return size
}

/** Dibuja `img` cubriendo el rectángulo (recorta lo que sobra, sin deformar). */
function cover(ctx: CardContext, img: CardImage, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height)
  const sw = w / scale
  const sh = h / scale
  ctx.drawImage(img.image, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

const family = (name: string, fallback: string) => `"${name}", ${fallback}`

/** Texto centrado con letras separadas (las mayúsculas finas de la tarjeta). */
function spaced(ctx: CardContext, text: string, cx: number, y: number, spacing: number) {
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = `${spacing}px`
    ctx.fillText(text, cx + spacing / 2, y) // el espacio de la última letra no cuenta
    ctx.letterSpacing = '0px'
    return
  }
  // Navegadores sin letterSpacing en el lienzo: letra por letra.
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  let x = cx - (widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)) / 2
  ctx.save()
  ctx.textAlign = 'left'
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y)
    x += widths[i]! + spacing
  })
  ctx.restore()
}

/**
 * El nombre del sobre: en un renglón si cabe grande; si no, en dos parejos (cortando en el
 * espacio que deja los dos más iguales) y algo más chico.
 */
export function addressLines(
  ctx: Pick<CardContext, 'font' | 'measureText'>,
  text: string,
  font: (size: number) => string,
  max: number,
  maxWidth: number,
): { lines: string[]; size: number } {
  ctx.font = font(max)
  const words = text.split(/\s+/)
  if (ctx.measureText(text).width <= maxWidth || words.length < 2) {
    return { lines: [text], size: fitFont(ctx, text, font, max, maxWidth) }
  }
  let best: string[] = [text]
  let widest = Infinity
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const w = Math.max(...pair.map((l) => ctx.measureText(l).width))
    if (w < widest) {
      widest = w
      best = pair
    }
  }
  const longest = best.reduce((a, b) =>
    ctx.measureText(a).width >= ctx.measureText(b).width ? a : b,
  )
  return { lines: best, size: fitFont(ctx, longest, font, Math.round(max * 0.78), maxWidth) }
}

/** Estrella de cuatro puntas (como las del papel). */
function star(ctx: CardContext, x: number, y: number, r: number) {
  const w = r * 0.16
  const rx = r * 0.62
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x + w, y - w, x + rx, y)
  ctx.quadraticCurveTo(x + w, y + w, x, y + r)
  ctx.quadraticCurveTo(x - w, y + w, x - rx, y)
  ctx.quadraticCurveTo(x - w, y - w, x, y - r)
  ctx.closePath()
  ctx.fill()
}

/** Línea fina con una estrella al centro. */
function divider(ctx: CardContext, cx: number, y: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(cx - 150, y - 0.75, 120, 1.5)
  ctx.fillRect(cx + 30, y - 0.75, 120, 1.5)
  star(ctx, cx, y, 20)
}

/** Rectángulo con esquinas redondeadas (el lienzo de algunos navegadores no trae roundRect). */
function roundedRect(ctx: CardContext, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

/** ¿El módulo es parte de una de las tres esquinas (los "ojos" del QR)? */
const inEye = (r: number, c: number, n: number) =>
  (r < 7 || r >= n - 7) && (c < 7 || c >= n - 7) && !(r >= n - 7 && c >= n - 7)

/**
 * El QR integrado al diseño: puntos redondos y esquinas redondeadas del color de la
 * invitación, sobre un halo claro que se desvanece en el fondo (sin recuadro blanco). Los
 * lectores lo leen igual: el halo deja claro el margen y las esquinas quedan completas.
 * En un fondo oscuro el halo no alcanza: con `plate`, el QR va en una placa clara (como
 * un boleto plateado) con su margen de lectura completo.
 */
export function drawQr(
  ctx: CardContext,
  qr: QrMatrix,
  x: number,
  y: number,
  side: number,
  color: string | CanvasGradient,
  plate?: string,
  halo = true,
  dot = 0.42,
  eyes: 'rounded' | 'round' = 'rounded',
): void {
  const n = qr.size
  const m = side / n
  const mid = { x: x + side / 2, y: y + side / 2 }
  if (plate) {
    const pad = m * 3
    ctx.fillStyle = plate
    roundedRect(ctx, x - pad, y - pad, side + pad * 2, side + pad * 2, m * 3)
    ctx.fill()
  } else if (halo) {
    const glow = ctx.createRadialGradient(mid.x, mid.y, side * 0.45, mid.x, mid.y, side * 0.95)
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.85)')
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(mid.x - side, mid.y - side, side * 2, side * 2)
  }

  ctx.fillStyle = color
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.data[r * n + c] || inEye(r, c, n)) continue
      ctx.beginPath()
      ctx.arc(x + (c + 0.5) * m, y + (r + 0.5) * m, m * dot, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  // Cada ojo: un marco de un módulo de grueso y un centro de 3 × 3, redondeados. Con
  // `round`, un anillo y un punto (el lector los ve igual: 1:1:3:1:1 por cualquier lado).
  ctx.strokeStyle = color
  ctx.lineWidth = m
  for (const [r, c] of [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ] as const) {
    const ex = x + c * m
    const ey = y + r * m
    if (eyes === 'round') {
      ctx.beginPath()
      ctx.arc(ex + m * 3.5, ey + m * 3.5, m * 3, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(ex + m * 3.5, ey + m * 3.5, m * 1.5, 0, Math.PI * 2)
      ctx.fill()
      continue
    }
    roundedRect(ctx, ex + m / 2, ey + m / 2, m * 6, m * 6, m * 1.8)
    ctx.stroke()
    roundedRect(ctx, ex + m * 2, ey + m * 2, m * 3, m * 3, m * 0.9)
    ctx.fill()
  }
}

/**
 * La tarjeta, como el diseño del evento: "MIS XV AÑOS" y el nombre en dorado y letra fina
 * entre estrellas; en el sobre, para quién es y cuántos pases; abajo, poco: la fecha y el QR
 * con puntos azules, integrado al fondo. Las frases del layout (`tarjeta_frase`,
 * `tarjeta_texto`) son opcionales y van entre la estrella y la fecha.
 */
export function drawShareCard(
  ctx: CardContext,
  art: CardArt,
  text: ShareCardText,
  style: CardStyle,
): void {
  if (art.design === 'papeleria') {
    drawStationeryCard(ctx, art, text, style)
    return
  }
  if (art.design === 'alberca') {
    drawPoolCard(ctx, art, text, style)
    return
  }
  if (art.frame) {
    drawFramedCard(ctx, { ...art, frame: art.frame }, text, style)
    return
  }
  const W = CARD_WIDTH
  const H = CARD_HEIGHT
  const cx = W / 2
  const engraved = (size: number, weight = 400) =>
    `${weight} ${size}px ${family(style.engraved, 'Georgia, serif')}`
  const script = (size: number) => `400 ${size}px ${family(style.script, 'cursive')}`
  const serif = (size: number, italic = false) =>
    `${italic ? 'italic ' : ''}400 ${size}px ${family(style.serif, 'Georgia, serif')}`
  const env = { top: H * ENVELOPE.top, bottom: H * ENVELOPE.bottom }

  // Fondo: el del evento (ya trae el sobre) o el papel del tema con un recuadro y el lacre.
  ctx.fillStyle = style.bg
  ctx.fillRect(0, 0, W, H)
  if (art.background) {
    cover(ctx, art.background, 0, 0, W, H)
  } else {
    if (art.paper) cover(ctx, art.paper, 0, 0, W, H)
    // En un fondo oscuro, el sobre apenas se aclara y su filo es del color principal (plata).
    ctx.fillStyle = style.dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.6)'
    ctx.fillRect(166, env.top, W - 332, env.bottom - env.top)
    ctx.strokeStyle = style.dark ? style.primary : style.primarySoft
    ctx.lineWidth = 2
    ctx.strokeRect(180, env.top + 14, W - 360, env.bottom - env.top - 28)
    if (art.seal) {
      const w = 150
      const h = (w * art.seal.height) / art.seal.width
      ctx.drawImage(
        art.seal.image,
        0,
        0,
        art.seal.width,
        art.seal.height,
        cx - w / 2,
        H * ENVELOPE.seal - h / 2,
        w,
        h,
      )
    }
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // Arriba, lo principal: estrella, "MIS XV AÑOS", el nombre grande en dorado, estrella.
  divider(ctx, cx, 170, style.primary)
  if (text.kicker) {
    ctx.fillStyle = style.primary
    ctx.font = engraved(48, 500)
    spaced(ctx, upper(text.kicker), cx, 262, 16)
  }
  const name = upper(text.name)
  // Una mayúscula con acento (SOFÍA) sube más: un poco más chica para no tocar la línea de arriba.
  const nameMax = /[ÁÉÍÓÚÜ]/.test(name) ? 215 : 250
  const nameSpacing = 10
  const nameWidth = W - 280
  let nameSize = fitFont(ctx, name, (s) => engraved(s), nameMax, nameWidth)
  // Con el espacio entre letras, un nombre largo («ALEXA & CARLOS») se salía de la hoja.
  while (nameSize > 20 && ctx.measureText(name).width + nameSpacing * (name.length - 1) > nameWidth) {
    nameSize -= 2
    ctx.font = engraved(nameSize)
  }
  const gold = ctx.createLinearGradient(0, 470 - nameSize * 0.65, 0, 470)
  gold.addColorStop(0, style.primarySoft)
  gold.addColorStop(0.6, style.primary)
  gold.addColorStop(1, style.primary)
  ctx.save()
  ctx.shadowColor = 'rgba(70, 50, 10, 0.18)'
  ctx.shadowBlur = 2
  ctx.shadowOffsetY = 2
  ctx.fillStyle = gold
  spaced(ctx, name, cx, 470, nameSpacing)
  ctx.restore()
  divider(ctx, cx, 525, style.primary)

  // En el sobre, como si estuviera rotulado: arriba del lacre para quién es (un nombre
  // largo, en dos renglones) y abajo cuántos pases.
  ctx.fillStyle = style.text
  ctx.save()
  ctx.shadowColor = style.dark ? 'rgba(0, 0, 0, 0.5)' : 'rgba(255, 255, 255, 0.45)'
  ctx.shadowOffsetY = 1
  const guest = text.guest ?? 'Tu invitación'
  const lines = addressLines(ctx, guest, script, 88, W - 480)
  let gy = env.top + (lines.lines.length > 1 ? 52 : 70)
  if (text.guest) {
    ctx.font = engraved(26, 500)
    spaced(ctx, 'PARA', cx, gy, 8)
  }
  ctx.font = script(lines.size)
  lines.lines.forEach((line, i) => {
    gy += lines.size * (i === 0 ? 0.95 : 0.9)
    ctx.fillText(line, cx, gy)
  })
  // En cursiva y con números de texto: en mayúsculas el "1" puede parecer una "I".
  ctx.font = serif(34, true)
  ctx.fillText(text.passes, cx, H * ENVELOPE.passes)
  ctx.restore()

  // Abajo, sin ruido: estrella, las frases del layout (si hay), la fecha y el QR.
  let y = env.bottom + 58
  divider(ctx, cx, y, style.primary)
  y += 30
  ctx.fillStyle = style.primary
  if (text.phrase) {
    const size = fitFont(ctx, text.phrase, script, 64, W - 240)
    y += size * 0.6
    ctx.fillText(text.phrase, cx, y)
    y += 54 // la letra de pluma baja mucho (la "j")
  }
  if (text.text) {
    ctx.font = engraved(26, 500)
    spaced(ctx, upper(text.text), cx, y, 8)
    y += 40
  }
  if (text.date) {
    y += text.phrase || text.text ? 0 : 32
    ctx.fillStyle = style.primary
    fitFont(ctx, text.date, (s) => serif(s, true), 32, W - 240)
    ctx.fillText(text.date, cx, y)
  }

  // Con las dos frases del layout, el QR se achica para no pegarse a la fecha (no menos
  // de 150 px: así se sigue leyendo desde otro celular).
  const qrY = y + 40
  const side = Math.max(150, Math.min(190, H - 110 - qrY))
  if (style.dark) drawQr(ctx, art.qr, cx - side / 2, qrY, side, style.bg, style.primarySoft)
  else drawQr(ctx, art.qr, cx - side / 2, qrY, side, style.accent)
  ctx.fillStyle = style.primary
  ctx.font = serif(24, true)
  ctx.fillText('toca o escanea para abrir', cx, qrY + side + 44)
}

/** Papel interior de un marco típico de encaje (% de la imagen que queda fuera). */
const FRAME_ZONE = { top: 8.5, right: 18, bottom: 18.7, left: 18.9 }
/** Adorno de la esquina inferior derecha del marco (flores): desde ahí el QR se aparta. */
const FRAME_CORNER = { x: 0.66, y: 0.62 }

/** Un color #rrggbb llevado 22 % hacia el papel: el QR se lee, pero sin pesar en la tarjeta. */
function softTone(color: string): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1]
  if (!hex) return color
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16)
    return Math.round(c + (240 - c) * 0.22)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(2)}${channel(4)}`
}

/**
 * La tarjeta enmarcada (`tarjeta_marco`): el papel del evento a toda la hoja, el marco grande
 * al centro y, dentro de su papel, de arriba abajo: el sello, el subtítulo, el nombre del
 * invitado, sus pases, un filete, la fecha y el QR directo sobre el papel (sin halo). El
 * espacio se reparte según lo que haya; el nombre largo baja de tamaño o parte en dos renglones.
 */
function drawFramedCard(
  ctx: CardContext,
  art: CardArt & { frame: CardImage },
  text: ShareCardText,
  style: CardStyle,
): void {
  const W = CARD_WIDTH
  const H = CARD_HEIGHT
  const frame = art.frame
  const engraved = (size: number, weight = 400) =>
    `${weight} ${size}px ${family(style.engraved, 'Georgia, serif')}`
  const script = (size: number) => `400 ${size}px ${family(style.script, 'cursive')}`
  const serif = (size: number) => `italic 400 ${size}px ${family(style.serif, 'Georgia, serif')}`
  // Sobre un papel claro: con una paleta oscura, la tinta es el fondo oscuro de la invitación.
  const ink = style.dark ? style.bg : style.text
  const gold = style.dark ? style.bg : style.accent

  ctx.fillStyle = style.bg
  ctx.fillRect(0, 0, W, H)
  if (art.background) cover(ctx, art.background, 0, 0, W, H)
  else if (art.paper) cover(ctx, art.paper, 0, 0, W, H)

  // El marco: lo más grande que cabe, centrado.
  const ratio = frame.width / frame.height
  let fw = W
  let fh = fw / ratio
  if (fh > H - 60) {
    fh = H - 60
    fw = fh * ratio
  }
  const fx = (W - fw) / 2
  const fy = (H - fh) / 2
  ctx.drawImage(frame.image, 0, 0, frame.width, frame.height, fx, fy, fw, fh)

  const z = { ...FRAME_ZONE, ...art.frameZone }
  const px = fx + (fw * z.left) / 100
  const pw = fw * (1 - (z.left + z.right) / 100)
  const py = fy + (fh * z.top) / 100
  const ph = fh * (1 - (z.top + z.bottom) / 100)
  const cx = px + pw / 2
  const cw = pw * 0.84
  const top = py + ph * 0.045
  const room = ph * 0.91

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // Alturas de cada bloque (el texto se mide al dibujarlo: aquí solo cuánto ocupa).
  const guest = text.guest ?? 'Tu invitación'
  const lines = addressLines(ctx, guest, script, 100, cw)
  const guestH = lines.size * (0.95 + 0.9 * (lines.lines.length - 1)) + lines.size * 0.3
  // El QR es discreto: pequeño y en un tono suave (se abre también con un toque).
  const qrSide = 150
  const hintH = 24
  const fixed =
    (text.kicker ? 26 : 0) + guestH + 32 + 12 + (text.date ? 32 : 0) + qrSide + 14 + hintH
  let crestH = Math.min(ph * 0.22, 230)
  const blocks = 6 + (text.kicker ? 1 : 0) + (text.date ? 1 : 0)
  const minGap = 14
  crestH = Math.max(110, Math.min(crestH, room - fixed - minGap * (blocks - 1)))
  const crestW = art.crest ? Math.min(cw * 0.55, (crestH * art.crest.width) / art.crest.height) : 0
  if (art.crest) crestH = (crestW * art.crest.height) / art.crest.width
  const top0 = art.crest ? crestH : 0
  const count = blocks - (art.crest ? 0 : 1)
  const slack = room - fixed - top0
  const gap = Math.max(minGap, Math.min(58, slack / Math.max(1, count - 1)))
  const used = fixed + top0 + gap * (count - 1)
  let y = top + Math.max(0, (room - used) / 2)

  if (art.crest) {
    ctx.drawImage(art.crest.image, 0, 0, art.crest.width, art.crest.height, cx - crestW / 2, y, crestW, crestH)
    y += crestH + gap
  }
  if (text.kicker) {
    ctx.fillStyle = gold
    ctx.font = engraved(26, 500)
    y += 22
    spaced(ctx, upper(text.kicker), cx, y, 10)
    y += 4 + gap
  }
  // El nombre de quien recibe, en letra de pluma grande.
  ctx.fillStyle = ink
  ctx.font = script(lines.size)
  lines.lines.forEach((line, i) => {
    y += lines.size * (i === 0 ? 0.95 : 0.9)
    ctx.fillText(line, cx, y)
  })
  y += lines.size * 0.3 + gap * 0.4
  ctx.font = serif(32)
  y += 28
  ctx.fillText(text.passes, cx, y)
  y += 4 + gap
  // Filete fino dorado.
  ctx.fillStyle = gold
  ctx.fillRect(cx - cw * 0.22, y, cw * 0.44, 1.5)
  y += 12 + gap
  if (text.date) {
    ctx.fillStyle = gold
    const size = fitFont(ctx, text.date, serif, 32, cw)
    ctx.font = serif(size)
    y += size * 0.8
    ctx.fillText(text.date, cx, y)
    y += size * 0.2 + gap
  }

  // El QR, directo sobre el papel; si choca con las flores de la esquina, se aparta a la izquierda.
  const flowerX = fx + fw * FRAME_CORNER.x
  const flowerY = fy + fh * FRAME_CORNER.y
  const hint = 'toca o escanea para abrir'
  const hintSize = fitFont(ctx, hint, serif, 20, cw)
  ctx.font = serif(hintSize)
  const hintW = ctx.measureText(hint).width
  const blockW = Math.max(qrSide, hintW)
  let qx = cx
  if (y + qrSide + 14 + hintH > flowerY && qx + blockW / 2 > flowerX - 14) qx = flowerX - 14 - blockW / 2
  drawQr(ctx, art.qr, qx - qrSide / 2, y, qrSide, softTone(gold), undefined, false, 0.49)
  ctx.fillStyle = gold
  ctx.font = serif(hintSize)
  ctx.fillText(hint, qx, y + qrSide + 14 + hintH * 0.8)
}

/**
 * La tarjeta de papelería, en px del lienzo: la tarjeta (con su muesca y su filete), el
 * lacre que la prende arriba y el QR de abajo, que va como medallón de puntos.
 */
export const STATIONERY = {
  x: 140,
  y: 200,
  w: 800,
  h: 1300,
  notch: 48,
  inset: 20,
  seal: 150,
  /**
   * Lado del QR y radio de sus puntos (en módulos); el anillo de perlas va a `ring` módulos.
   * Puntos de medio módulo (se tocan): separados, jsQR (el lector de la recepción) fallaba con
   * uno de cada tres tokens al ver el QR grande. Con 170 px y corrección L (`QR_LEVEL`), el
   * enlace de producción sale en versión 3 (29 × 29) y se lee 20 de 20 tokens hasta a 0.30 de
   * escala en un cuadro de 640 px (la tarjeta de siempre: 0 de 20).
   */
  qr: 170,
  dot: 0.5,
  ring: 1.8,
}

/**
 * Silueta con muesca: las cuatro esquinas recortadas en cóncavo (arcos con centro en cada
 * esquina). Con `inset`, la misma silueta hacia dentro (el filete), con los arcos del mismo
 * centro: así la línea sigue a la orilla, como `.paper-notched[data-fillet]`.
 */
export function notchedPath(
  ctx: CardContext,
  x: number,
  y: number,
  w: number,
  h: number,
  notch: number,
  inset = 0,
): void {
  const d = inset
  const r = notch + d
  const a = Math.sqrt(r * r - d * d)
  ctx.beginPath()
  ctx.moveTo(x + a, y + d)
  ctx.lineTo(x + w - a, y + d)
  ctx.arc(x + w, y, r, Math.atan2(d, -a), Math.atan2(a, -d), true)
  ctx.lineTo(x + w - d, y + h - a)
  ctx.arc(x + w, y + h, r, Math.atan2(-a, -d), Math.atan2(-d, -a), true)
  ctx.lineTo(x + a, y + h - d)
  ctx.arc(x, y + h, r, Math.atan2(-d, a), Math.atan2(-a, d), true)
  ctx.lineTo(x + d, y + a)
  ctx.arc(x, y, r, Math.atan2(a, d), Math.atan2(d, a), true)
  ctx.closePath()
}

/** Repite una baldosa (la textura del papel) sobre el rectángulo; lo que sobra lo recorta el clip. */
function tile(ctx: CardContext, img: CardImage, x: number, y: number, w: number, h: number, size: number) {
  const th = (size * img.height) / img.width
  for (let ty = y; ty < y + h; ty += th) {
    for (let tx = x; tx < x + w; tx += size) {
      ctx.drawImage(img.image, 0, 0, img.width, img.height, tx, ty, size, th)
    }
  }
}

/** Filete fino con un rombo al centro (el del monograma fino de la invitación). */
function diamondRule(ctx: CardContext, cx: number, y: number, half: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(cx - half, y - 0.75, half - 18, 1.5)
  ctx.fillRect(cx + 18, y - 0.75, half - 18, 1.5)
  ctx.beginPath()
  ctx.moveTo(cx, y - 7)
  ctx.lineTo(cx + 7, y)
  ctx.lineTo(cx, y + 7)
  ctx.lineTo(cx - 7, y)
  ctx.closePath()
  ctx.fill()
}

/** Ancho de un texto con letras separadas (el lienzo no lo cuenta en measureText). */
function spacedWidth(ctx: CardContext, text: string, spacing: number) {
  return ctx.measureText(text).width + spacing * Math.max(0, [...text].length - 1)
}

/** Versalitas separadas que caben en `maxWidth` (de `max` hacia abajo). */
function fitSpaced(
  ctx: CardContext,
  text: string,
  font: (size: number) => string,
  max: number,
  maxWidth: number,
  spacing: (size: number) => number,
): number {
  let size = max
  ctx.font = font(size)
  while (size > max * 0.55 && spacedWidth(ctx, text, spacing(size)) > maxWidth) {
    size -= 1
    ctx.font = font(size)
  }
  return size
}

/**
 * La tarjeta de papelería (`tarjeta_diseno=papeleria`), como la tarjeta de respuesta de la
 * invitación: sobre el fondo del evento (`tarjeta_fondo`; si no, el papel de la paleta), una
 * tarjeta de papel de algodón con las esquinas recortadas y su filete, prendida arriba con el
 * lacre (`tarjeta_sello`; si no, el del tema). Dentro: el subtítulo en versalitas, el nombre
 * en caligrafía con el degradado del oro, para quién es y sus pases, la fecha y el lugar. El
 * QR no parece QR: puntos redondos y ojos de anillo en el mismo oro, sin recuadro ni halo,
 * dentro de un borde de perlas: un medallón en espejo del lacre de arriba (se abre también
 * tocando la tarjeta). El espacio se reparte según lo que haya.
 */
function drawStationeryCard(
  ctx: CardContext,
  art: CardArt,
  text: ShareCardText,
  style: CardStyle,
): void {
  const W = CARD_WIDTH
  const H = CARD_HEIGHT
  const cx = W / 2
  const S = STATIONERY
  const capsFamily = family(style.caps ?? style.engraved, 'Georgia, serif')
  const caps = (size: number, weight = 400) => `${weight} ${size}px ${capsFamily}`
  const script = (size: number) => `400 ${size}px ${family(style.script, 'cursive')}`
  const italic = (size: number) => `italic 400 ${size}px ${family(style.serif, 'Georgia, serif')}`
  // Sobre papel claro: con una paleta oscura, la tinta es el fondo oscuro de la invitación.
  const paper = style.dark ? '#f7f3ee' : (style.paper ?? '#fbf8f3')
  const ink = style.dark ? style.bg : style.text
  const fillet = style.dark ? style.bg : (style.fillet ?? style.accent)
  const strong = style.dark ? style.bg : (style.primaryStrong ?? style.primary)
  const soft = style.dark ? style.text : style.primary

  // El fondo: el del evento (flores, papel) o el papel de la paleta con sus fibras.
  ctx.fillStyle = style.bg
  ctx.fillRect(0, 0, W, H)
  if (art.background) cover(ctx, art.background, 0, 0, W, H)
  else if (art.texture) tile(ctx, art.texture, 0, 0, W, H, 420)

  // La tarjeta: la sombra larga y suave, una corta debajo, el papel con sus fibras y el filete.
  ctx.save()
  ctx.fillStyle = paper
  ctx.shadowColor = 'rgba(59, 42, 46, 0.22)'
  ctx.shadowBlur = 44
  ctx.shadowOffsetY = 22
  notchedPath(ctx, S.x, S.y, S.w, S.h, S.notch)
  ctx.fill()
  ctx.shadowColor = 'rgba(59, 42, 46, 0.16)'
  ctx.shadowBlur = 4
  ctx.shadowOffsetY = 2
  ctx.fill()
  ctx.restore()
  if (art.texture && ctx.clip) {
    ctx.save()
    notchedPath(ctx, S.x, S.y, S.w, S.h, S.notch)
    ctx.clip()
    tile(ctx, art.texture, S.x, S.y, S.w, S.h, 560)
    ctx.restore()
  }
  ctx.strokeStyle = fillet
  ctx.lineWidth = 2
  notchedPath(ctx, S.x, S.y, S.w, S.h, S.notch, S.inset)
  ctx.stroke()

  // El lacre, prendido a la orilla de arriba.
  const seal = art.crest ?? art.seal
  if (seal) {
    const sw = S.seal
    const sh = (sw * seal.height) / seal.width
    ctx.save()
    ctx.shadowColor = 'rgba(60, 30, 40, 0.32)'
    ctx.shadowBlur = 14
    ctx.shadowOffsetY = 6
    ctx.drawImage(seal.image, 0, 0, seal.width, seal.height, cx - sw / 2, S.y - sh / 2, sw, sh)
    ctx.restore()
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const cw = S.w - 2 * (S.inset + 70)
  const top = S.y + S.seal / 2 + 54
  const room = S.y + S.h - 64 - top

  // Lo que va, con su alto y cuánto aire lleva antes (en unidades de espacio).
  const kicker = upper(text.kicker)
  const kickerSize = kicker ? fitSpaced(ctx, kicker, caps, 30, cw, (z) => z * 0.42) : 0
  const nameSize = fitFont(ctx, text.name, script, 176, cw, 90)
  const guest = text.guest ?? 'Tu invitación'
  const guestLines = addressLines(ctx, guest, italic, 62, cw)
  // Una frase del layout igual al subtítulo («Mis XV») no se repite.
  const phrase =
    text.phrase && text.phrase.trim().toLowerCase() !== text.kicker.trim().toLowerCase()
      ? text.phrase
      : ''
  const date = upper(text.date)
  const dateSize = date ? fitSpaced(ctx, date, caps, 27, cw, (z) => z * 0.22) : 0
  const venue = upper(text.venue)
  const venueSize = venue ? fitSpaced(ctx, venue, caps, 21, cw, (z) => z * 0.22) : 0
  const n = art.qr.size
  const module = S.qr / n
  const ring = S.qr / Math.SQRT2 + module * S.ring
  const hint = 'toca para abrir tu invitación'

  type Item = { h: number; gap: number; draw: (y: number) => void }
  const items: Item[] = []
  if (kicker) {
    items.push({
      h: kickerSize,
      gap: 0,
      draw: (y) => {
        ctx.fillStyle = fillet
        ctx.font = caps(kickerSize, 500)
        spaced(ctx, kicker, cx, y + kickerSize * 0.86, kickerSize * 0.42)
      },
    })
  }
  // Un nombre con trazos largos hacia abajo (la "z" caligráfica) aparta lo que sigue.
  ctx.font = script(nameSize)
  const descent = ctx.measureText(text.name).actualBoundingBoxDescent ?? 0
  items.push({
    h: nameSize * 0.84 + Math.max(0, descent - nameSize * 0.12),
    gap: 0.7,
    draw: (y) => {
      const base = y + nameSize * 0.74
      const foil = ctx.createLinearGradient(cx - cw / 2, base - nameSize * 0.7, cx + cw / 2, base)
      foil.addColorStop(0, strong)
      foil.addColorStop(0.42, soft)
      // En paleta oscura el claro del tema no se lee sobre el papel: brilla con el principal.
      foil.addColorStop(0.5, style.dark ? style.primary : style.primarySoft)
      foil.addColorStop(0.6, soft)
      foil.addColorStop(1, strong)
      ctx.save()
      ctx.shadowColor = 'rgba(70, 40, 40, 0.16)'
      ctx.shadowBlur = 2
      ctx.shadowOffsetY = 2
      ctx.fillStyle = foil
      ctx.font = script(nameSize)
      ctx.fillText(text.name, cx, base)
      ctx.restore()
    },
  })
  if (phrase) {
    const size = fitFont(ctx, phrase, italic, 40, cw)
    items.push({
      h: size,
      gap: 0.4,
      draw: (y) => {
        ctx.fillStyle = soft
        ctx.font = italic(size)
        ctx.fillText(phrase, cx, y + size * 0.8)
      },
    })
  }
  items.push({ h: 14, gap: 0.8, draw: (y) => diamondRule(ctx, cx, y + 7, 170, soft) })
  if (text.guest) {
    items.push({
      h: 21,
      gap: 1.5,
      draw: (y) => {
        ctx.fillStyle = soft
        ctx.font = caps(21, 500)
        spaced(ctx, 'PARA', cx, y + 18, 9)
      },
    })
  }
  const guestH = guestLines.size * (1.05 + 1.08 * (guestLines.lines.length - 1))
  items.push({
    h: guestH,
    gap: text.guest ? 0.5 : 1.5,
    draw: (y) => {
      ctx.fillStyle = ink
      ctx.font = italic(guestLines.size)
      guestLines.lines.forEach((line, i) => {
        ctx.fillText(line, cx, y + guestLines.size * (0.82 + 1.08 * i))
      })
    },
  })
  items.push({
    h: 26,
    gap: 0.5,
    draw: (y) => {
      ctx.fillStyle = strong
      ctx.font = caps(22, 500)
      spaced(ctx, upper(text.passes), cx, y + 21, 7)
    },
  })
  items.push({ h: 14, gap: 1, draw: (y) => diamondRule(ctx, cx, y + 7, 110, soft) })
  if (text.text) {
    const size = fitFont(ctx, text.text, script, 64, cw)
    items.push({
      h: size * 0.72,
      gap: 1,
      draw: (y) => {
        ctx.fillStyle = soft
        ctx.font = script(size)
        ctx.fillText(text.text, cx, y + size * 0.66)
      },
    })
  }
  if (date) {
    items.push({
      h: dateSize,
      gap: text.text ? 0.45 : 1,
      draw: (y) => {
        ctx.fillStyle = ink
        ctx.font = caps(dateSize, 500)
        spaced(ctx, date, cx, y + dateSize * 0.86, dateSize * 0.22)
      },
    })
  }
  if (venue) {
    items.push({
      h: venueSize,
      gap: 0.45,
      draw: (y) => {
        ctx.fillStyle = soft
        ctx.font = caps(venueSize, 500)
        spaced(ctx, venue, cx, y + venueSize * 0.86, venueSize * 0.22)
      },
    })
  }
  if (text.city) {
    items.push({
      h: 26,
      gap: 0.25,
      draw: (y) => {
        ctx.fillStyle = soft
        ctx.font = italic(26)
        ctx.fillText(text.city, cx, y + 21)
      },
    })
  }
  items.push({
    h: ring * 2 + 6,
    gap: 1.3,
    draw: (y) => drawMedallion(ctx, art.qr, cx, y + ring + 3, S.qr, ring, strong, soft),
  })
  items.push({
    h: 24,
    gap: 0.35,
    draw: (y) => {
      ctx.fillStyle = soft
      ctx.font = italic(23)
      ctx.fillText(hint, cx, y + 19)
    },
  })

  const fixed = items.reduce((sum, item) => sum + item.h, 0)
  const weights = items.reduce((sum, item) => sum + item.gap, 0)
  const unit = Math.max(10, Math.min(56, (room - fixed) / Math.max(1, weights)))
  const used = fixed + unit * weights
  let y = top + Math.max(0, (room - used) / 2)
  for (const item of items) {
    y += item.gap * unit
    item.draw(y)
    y += item.h
  }
}

/**
 * El QR como medallón: puntos redondos y ojos de anillo en el degradado del oro (más claro al
 * centro, como el foil del nombre), sin recuadro ni halo, rodeado de un borde de perlas. El
 * borde va fuera del código (a casi dos módulos de sus esquinas): el lector no lo toma en cuenta.
 */
function drawMedallion(
  ctx: CardContext,
  qr: QrMatrix,
  cx: number,
  cy: number,
  side: number,
  ring: number,
  strong: string,
  soft: string,
) {
  // El brillo del centro llega solo a medio camino del oro claro: un reflejo en la pantalla
  // cae justo ahí, y con el tono claro completo el lector perdía contraste.
  const a = normalizeHex(strong)
  const b = normalizeHex(soft)
  const foil = ctx.createLinearGradient(cx - ring, cy - ring, cx + ring, cy + ring)
  foil.addColorStop(0, strong)
  foil.addColorStop(0.5, a && b ? mix(a, b, 0.5) : soft)
  foil.addColorStop(1, strong)
  drawQr(ctx, qr, cx - side / 2, cy - side / 2, side, foil, undefined, false, STATIONERY.dot, 'round')
  // Perlas: una cada ~10 px, chicas, sobre el anillo.
  const count = Math.round((2 * Math.PI * ring) / 10)
  ctx.fillStyle = foil
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(cx + Math.cos(t) * ring, cy + Math.sin(t) * ring, 2.4, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** Medidas de la tarjeta de alberca: la orilla del agua y el flotador que lleva el QR. */
export const POOL_CARD = { water: 1040, floatY: 1412, floatR: 182, plateR: 150, qr: 192, dot: 0.46 }

/** La frase en dos renglones parejos ("¡Vamos a / la alberca!"); una sola palabra va entera. */
export function twoLines(phrase: string): string[] {
  const words = phrase.trim().split(/\s+/).filter(Boolean)
  if (words.length < 2) return words
  let best: string[] = []
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const longest = Math.max(...lines.map((l) => l.length))
    if (!best.length || longest < Math.max(...best.map((l) => l.length))) best = lines
  }
  return best
}

/**
 * La tarjeta de pool party (`alberca`): papel rosa con palmeras a los lados, la frase en
 * manuscrita, el nombre, la edad y la fecha; abajo, la alberca con su orilla, la escalerilla,
 * la pelota y el flamenco, con el lugar y para quién es en blanco sobre el agua. El QR va en
 * el centro de un flotador (puntos sobre blanco, para que el lector tenga contraste).
 */
function drawPoolCard(ctx: CardContext, art: CardArt, text: ShareCardText, style: CardStyle): void {
  const W = CARD_WIDTH
  const H = CARD_HEIGHT
  const cx = W / 2
  const P = POOL_CARD
  const script = (size: number) => `400 ${size}px ${family(style.script, 'cursive')}`
  const sans = (size: number, weight = 600) =>
    `${weight} ${size}px ${family(style.serif, 'sans-serif')}`
  const strong = style.primaryStrong ?? style.primary
  // El QR, en un fucsia más hondo que los títulos: el lector de un celular pide contraste.
  const a = normalizeHex(style.primary)
  const b = normalizeHex(style.text)
  const ink = a && b ? mix(a, b, 0.5) : strong
  const image = (img: CardImage | null | undefined, x: number, y: number, w: number) => {
    if (!img) return
    const h = (w * img.height) / img.width
    ctx.drawImage(img.image, 0, 0, img.width, img.height, x, y, w, h)
  }
  const line = (
    value: string,
    y: number,
    font: (size: number) => string,
    size: number,
    color: string,
    width = 640,
  ) => {
    if (!value) return
    ctx.font = font(fitFont(ctx, value, font, size, width))
    ctx.fillStyle = color
    ctx.fillText(value, cx, y)
  }

  ctx.fillStyle = style.bg
  ctx.fillRect(0, 0, W, H)

  // Palmeras: la alta y clara detrás, la fucsia delante, y en la derecha las mismas.
  const art2 = art.pool ?? {}
  for (const [img, w, x, bottom] of [
    [art2.palmLight, 330, -110, P.water - 130],
    [art2.palm, 250, -70, P.water + 10],
    [art2.palmLight, 330, W - 220, P.water - 130],
    [art2.palm, 250, W - 180, P.water + 10],
  ] as const) {
    if (img) image(img, x, bottom - (w * img.height) / img.width, w)
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = style.primarySoft
  for (const [x, y, r] of [
    [268, 150, 20],
    [236, 205, 11],
    [818, 262, 22],
    [854, 214, 12],
  ] as const) {
    star(ctx, x, y, r)
  }
  const title = twoLines(text.phrase || '¡Pool party!')
  title.forEach((t, i) => line(t, 190 + i * 150, script, 138, strong, 700))
  let y = title.length > 1 ? 440 : 300
  line(text.text, y, (s) => sans(s), 38, style.text, 560)
  y += 175
  line(text.name, y, script, 150, style.primary, 600)
  y += 90
  line(upper(text.kicker), y, (s) => sans(s, 700), 44, style.text, 560)
  y += 105
  line(text.date, y, script, 52, strong, 620)

  // La alberca: la orilla fucsia con su filo blanco, el agua en dos tonos y sus brillos.
  const water = ctx.createLinearGradient(0, P.water, 0, H)
  water.addColorStop(0, '#59c6d1')
  water.addColorStop(1, '#2a9db3')
  ctx.fillStyle = water
  ctx.fillRect(0, P.water, W, H - P.water)
  ctx.fillStyle = style.primary
  ctx.fillRect(0, P.water - 8, W, 26)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, P.water - 16, W, 10)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
  for (const [x, ly, w] of [
    [70, 1250, 170],
    [820, 1180, 190],
    [120, 1580, 230],
    [760, 1596, 150],
  ] as const) {
    roundedRect(ctx, x, ly, w, 12, 6)
    ctx.fill()
  }
  image(art2.ladder, 55, P.water - 100, 140)

  line(text.venue, 1108, (s) => sans(s, 700), 44, '#ffffff', 640)
  line(text.city, 1152, (s) => sans(s), 32, '#ffffff', 640)
  const guest = [text.guest, text.passes].filter(Boolean).join(' · ')
  line(guest, 1206, script, 40, '#ffffff', 700)

  image(art2.ball, 80, 1370, 190)
  image(art2.flamingo, 740, 1300, 320)

  // El flotador: aro rosa con cuatro gajos blancos y, en medio, el QR sobre blanco.
  const circle = (r: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(cx, P.floatY, r, 0, Math.PI * 2)
    ctx.fill()
  }
  circle(P.floatR, style.primary)
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = P.floatR - P.plateR
  for (let i = 0; i < 4; i++) {
    const from = (i * Math.PI) / 2 + Math.PI / 4 - 0.2
    ctx.beginPath()
    ctx.arc(cx, P.floatY, (P.floatR + P.plateR) / 2, from, from + 0.4)
    ctx.stroke()
  }
  circle(P.plateR, '#ffffff')
  drawQr(
    ctx,
    art.qr,
    cx - P.qr / 2,
    P.floatY - P.qr / 2,
    P.qr,
    ink,
    undefined,
    false,
    P.dot,
    'round',
  )
}

/**
 * El texto que acompaña al PDF: "¡Hola, Familia Pérez! Te compartimos tu invitación (2 pases)"
 * y, debajo, el recordatorio de confirmar con el enlace suelto en su línea (por si el PDF no
 * abre en su teléfono: hay Android y iOS con visores que no siguen el enlace oculto).
 */
export function shareMessage(invitation: Pick<PanelInvitation, 'message' | 'url'>): string {
  const text = invitation.message
    .replace(invitation.url, '')
    .replace(/[\s:·,-]+$/u, '')
    .trim()
  return `${text}\n\nNo olvides confirmar tu asistencia 🤍\n${invitation.url}`
}

/**
 * Cómo mandar la imagen: desde el celular (y los navegadores que lo permiten), con el menú
 * de compartir, que deja elegir WhatsApp y el chat. Si no, se descarga y se abre WhatsApp
 * con el mensaje para adjuntarla.
 */
export function shareRoute(
  nav: { canShare?: (data: ShareData) => boolean } | undefined,
  file: File,
): 'share' | 'download' {
  try {
    return nav?.canShare?.({ files: [file] }) ? 'share' : 'download'
  } catch {
    return 'download'
  }
}

/** "Invitacion-Familia-Perez.pdf": sin acentos ni espacios, para que cualquier app lo acepte. */
export function shareFileName(
  invitation: Pick<PanelInvitation, 'id' | 'label'>,
  extension: 'pdf' | 'jpg' = 'pdf',
): string {
  const base = (invitation.label ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `Invitacion-${base || invitation.id}.${extension}`
}
