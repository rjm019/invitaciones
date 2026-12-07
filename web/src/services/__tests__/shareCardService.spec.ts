import { describe, expect, it } from 'vitest'
import {
  CARD_HEIGHT,
  POOL_CARD,
  QR_LEVEL,
  twoLines,
  addressLines,
  cardStyle,
  drawQr,
  drawShareCard,
  fitFont,
  notchedPath,
  shareCardDesign,
  shareCardText,
  shareFileName,
  shareMessage,
  shareRoute,
  type CardContext,
  type CardStyle,
} from '../shareCardService'
import type { PanelBrand } from '@/types/panel'

const brand: PanelBrand = {
  title: 'XV de Nat',
  theme: 'jardin-azul',
  palette: {},
  fonts: {},
  subtitle: 'mis xv años',
  celebrant: { full_name: 'Nat', short_name: 'Nat' },
  starts_at: '2026-11-28T17:00:00-06:00',
  timezone: 'America/Mexico_City',
  venue: { name: 'Salón de Eventos Centala', city: 'Pachuca, Hidalgo' },
  card: { background: 'fondo.webp', phrase: 'Celebremos juntos', text: 'esta etapa tan especial' },
}
const invitation = {
  id: '1',
  label: 'Familia Pérez',
  passes: 2,
  url: 'https://x.dev/i/Tok3nDePrueba',
}

/**
 * Contexto falso: guarda lo que se escribe y las imágenes que se pintan; cada letra mide
 * 10 px por cada 20 px de fuente. Con `spacing`, el lienzo separa letras por sí mismo.
 */
function fakeContext({ spacing = true } = {}) {
  const texts: { text: string; font: string; x: number }[] = []
  const images: unknown[] = []
  const dots: string[] = []
  const fills: unknown[] = []
  let strokes = 0
  const ctx: Record<string, unknown> = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    textAlign: 'start',
    textBaseline: 'alphabetic',
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetY: 0,
    save() {},
    restore() {},
    clip() {},
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc() {
      dots.push(this.fillStyle as string)
    },
    closePath() {},
    fill() {
      fills.push(this.fillStyle)
    },
    stroke() {
      strokes++
    },
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    drawImage(image: unknown) {
      images.push(image)
    },
    fillText(text: string, x: number) {
      texts.push({ text, font: this.font as string, x })
    },
    measureText(text: string) {
      const size = Number(/(\d+)px/.exec(this.font as string)?.[1] ?? 20)
      return { width: (text.length * size) / 2 }
    },
  }
  if (spacing) ctx.letterSpacing = '0px'
  return {
    ctx: ctx as unknown as CardContext,
    texts,
    images,
    dots,
    fills,
    strokes: () => strokes,
  }
}

const style: CardStyle = {
  bg: '#f3f1ec',
  text: '#523c0b',
  primary: '#96792c',
  primarySoft: '#e2c77a',
  accent: '#4a7194',
  script: 'Pinyon Script',
  serif: 'EB Garamond',
  engraved: 'Cormorant Garamond',
}

describe('shareCardService', () => {
  it('arma los textos con la fecha en la zona del evento y la frase del layout', () => {
    expect(shareCardText(brand, invitation)).toEqual({
      kicker: 'mis xv años',
      name: 'Nat',
      guest: 'Familia Pérez',
      passes: '2 invitados',
      date: 'Sábado 28 de noviembre · 5:00 pm',
      phrase: 'Celebremos juntos',
      text: 'esta etapa tan especial',
      venue: 'Salón de Eventos Centala',
      city: 'Pachuca, Hidalgo',
    })
    expect(
      shareCardText({ ...brand, card: undefined }, { ...invitation, label: null, passes: 1 }),
    ).toMatchObject({ guest: null, passes: '1 invitado', phrase: '', text: '' })
  })

  it('toma los colores y las letras de la invitación; lo que falta, del tema base', () => {
    const style = cardStyle(
      { bg: '#ffffff', primary: '#112233', 'accent-strong': '#445566', text: '' },
      { script: { family: 'Great Vibes' }, caps: { family: 'Cinzel' } },
    )
    expect(style).toMatchObject({
      bg: '#ffffff',
      primary: '#112233',
      accent: '#445566',
      text: '#523c0b',
      primarySoft: '#e2c77a',
      script: 'Great Vibes',
      serif: 'Georgia',
      engraved: 'Cinzel',
    })
  })

  it('achica la letra hasta que el texto cabe', () => {
    const { ctx } = fakeContext()
    expect(fitFont(ctx, 'abcdefghij', (s) => `${s}px x`, 40, 1000)).toBe(40)
    expect(fitFont(ctx, 'abcdefghij', (s) => `${s}px x`, 40, 150)).toBe(30)
    expect(fitFont(ctx, 'abcdefghij', (s) => `${s}px x`, 40, 10)).toBe(20) // nunca menos de la mitad
  })

  /** QR de mentira de 21 × 21 (versión 1), todo oscuro: así se cuentan los puntos. */
  const qr = { size: 21, data: new Array(21 * 21).fill(1) }
  const background = {
    image: { fondo: true } as unknown as CanvasImageSource,
    width: 1024,
    height: 1536,
  }
  const seal = { image: { lacre: true } as unknown as CanvasImageSource, width: 800, height: 788 }

  it('la imagen lleva el nombre, para quién es, la frase y la fecha; el enlace no se ve', () => {
    const { ctx, texts } = fakeContext()
    drawShareCard(ctx, { background, qr }, shareCardText(brand, invitation), style)

    const written = texts.map((t) => t.text)
    expect(written).toEqual([
      'MIS XV AÑOS',
      'NAT',
      'PARA',
      'Familia Pérez',
      '2 invitados',
      'Celebremos juntos',
      'ESTA ETAPA TAN ESPECIAL',
      'Sábado 28 de noviembre · 5:00 pm',
      'toca o escanea para abrir',
    ])
    expect(written.some((t) => t.includes('Tok3nDePrueba'))).toBe(false)
    expect(texts.find((t) => t.text === 'NAT')?.font).toBe(
      '400 250px "Cormorant Garamond", Georgia, serif',
    )
    expect(texts.find((t) => t.text === 'MIS XV AÑOS')?.font).toContain('"Cormorant Garamond"')
    expect(texts.find((t) => t.text === 'Familia Pérez')?.font).toContain('"Pinyon Script"')
  })

  it('un nombre con acento en mayúscula va un poco más chico (la tilde no toca la frase)', () => {
    const { ctx, texts } = fakeContext()
    const sofia = { ...brand, celebrant: { full_name: 'Sofía', short_name: 'Sofía' } }
    drawShareCard(ctx, { qr }, shareCardText(sofia, invitation), style)
    expect(texts.find((t) => t.text === 'SOFÍA')?.font).toContain('215px')
  })


  it('con marco: fondo, marco y sello; adentro nos casamos, invitado, pases, fecha y QR, sin halo', () => {
    const frame = { image: { id: 'marco' } as unknown as CanvasImageSource, width: 1185, height: 1543 }
    const crest = { image: { id: 'sello' } as unknown as CanvasImageSource, width: 560, height: 700 }
    const framed = fakeContext()
    drawShareCard(
      framed.ctx,
      { background, frame, crest, qr },
      shareCardText({ ...brand, card: undefined }, { ...invitation, label: 'Los Paz' }),
      style,
    )
    expect(framed.images).toEqual([background.image, frame.image, crest.image])
    expect(framed.texts.map((t) => t.text)).toEqual([
      'MIS XV AÑOS',
      'Los Paz',
      '2 invitados',
      'Sábado 28 de noviembre · 5:00 pm',
      'toca o escanea para abrir',
    ])
    // Todo cae dentro del papel del marco (18.9 %–82 % del ancho, centrado en la hoja).
    for (const t of framed.texts) expect(t.x).toBeGreaterThan(200)
    expect(framed.texts.every((t) => t.x < 880)).toBe(true)
    // Sin óvalo cae sin sello; el QR no lleva halo (no pide degradado radial).
    const bare = fakeContext()
    let halos = 0
    ;(bare.ctx as unknown as { createRadialGradient: () => unknown }).createRadialGradient = () => {
      halos++
      return { addColorStop() {} }
    }
    drawShareCard(bare.ctx, { background, frame, qr }, shareCardText(brand, invitation), style)
    expect(bare.images).toEqual([background.image, frame.image])
    expect(halos).toBe(0)
  })

  it('con marco, un nombre largo baja de tamaño o se parte en dos renglones y cabe en el papel', () => {
    const frame = { image: {} as CanvasImageSource, width: 1185, height: 1543 }
    const { ctx, texts } = fakeContext()
    const long = { ...invitation, label: 'Familia Hernández Rodríguez' }
    drawShareCard(ctx, { background, frame, qr }, shareCardText(brand, long), style)
    const lines = texts.filter((t) => t.font.includes('Pinyon Script')).map((t) => t.text)
    expect(lines.join(' ')).toBe('Familia Hernández Rodríguez')
    expect(lines.length).toBeGreaterThanOrEqual(1)
  })

  it('sin marco el diseño de siempre; un nombre largo ya no se sale de la hoja', () => {
    const { ctx, texts } = fakeContext()
    const couple = { ...brand, celebrant: { full_name: 'Alexa & Carlos', short_name: 'Alexa & Carlos' } }
    drawShareCard(ctx, { background, qr }, shareCardText(couple, invitation), style)
    const name = texts.find((t) => t.text === 'ALEXA & CARLOS')
    const size = Number(/(\d+)px/.exec(name?.font ?? '')?.[1])
    // 14 letras de size/2 px + 13 espacios de 10 px caben en el ancho útil.
    expect((14 * size) / 2 + 13 * 10).toBeLessThanOrEqual(1080 - 280)
    // Los nombres que ya cabían no cambian.
    const nat = fakeContext()
    drawShareCard(nat.ctx, { background, qr }, shareCardText(brand, invitation), style)
    expect(nat.texts.find((t) => t.text === 'NAT')?.font).toContain('250px')
  })

  it('sin nombre en la invitación, el sobre dice "Tu invitación"', () => {
    const { ctx, texts } = fakeContext()
    drawShareCard(ctx, { qr }, shareCardText(brand, { ...invitation, label: null }), style)
    const written = texts.map((t) => t.text)
    expect(written).toContain('Tu invitación')
    expect(written).not.toContain('PARA')
  })

  it('usa el fondo del evento; si no hay, el papel del tema con el lacre', () => {
    const own = fakeContext()
    drawShareCard(own.ctx, { background, seal, qr }, shareCardText(brand, invitation), style)
    expect(own.images).toEqual([background.image])

    const fallback = fakeContext()
    drawShareCard(fallback.ctx, { seal, qr }, shareCardText(brand, invitation), style)
    expect(fallback.images).toEqual([seal.image])
  })

  it('sin las frases del layout, abajo solo van la fecha y el QR', () => {
    const { ctx, texts } = fakeContext()
    drawShareCard(ctx, { qr }, shareCardText({ ...brand, card: undefined }, invitation), style)
    expect(texts.map((t) => t.text).slice(-2)).toEqual([
      'Sábado 28 de noviembre · 5:00 pm',
      'toca o escanea para abrir',
    ])
  })

  it('el QR va en puntos del color de la invitación, con sus tres esquinas completas', () => {
    const { ctx, dots, strokes } = fakeContext()
    drawQr(ctx, qr, 0, 0, 210, '#4a7194')
    // 21 × 21 módulos menos las tres esquinas de 7 × 7 (esas se dibujan aparte).
    expect(dots).toHaveLength(21 * 21 - 3 * 49)
    expect(new Set(dots)).toEqual(new Set(['#4a7194']))
    expect(strokes()).toBe(3) // el marco de cada esquina
  })

  it('en una invitación oscura el QR va en una placa clara, con puntos del color del fondo', () => {
    const dark = cardStyle({ bg: '#0b0b0c', text: '#f3f3f1', 'primary-soft': '#f4f5f7' }, {})
    expect(dark.dark).toBe(true)
    expect(cardStyle({ bg: '#f3f1ec' }, {}).dark).toBe(false)

    const { ctx, dots, fills } = fakeContext()
    drawQr(ctx, qr, 0, 0, 210, '#0b0b0c', '#f4f5f7')
    expect(fills[0]).toBe('#f4f5f7') // la placa, antes que los puntos
    expect(new Set(dots)).toEqual(new Set(['#0b0b0c']))

    const card = fakeContext()
    drawShareCard(card.ctx, { qr }, shareCardText(brand, invitation), dark)
    expect(card.fills).toContain('#f4f5f7')
    expect(new Set(card.dots)).toEqual(new Set(['#0b0b0c']))
  })

  it('un nombre largo va en dos renglones parejos; uno corto, en uno', () => {
    const { ctx } = fakeContext()
    const font = (s: number) => `${s}px x`
    expect(addressLines(ctx, 'Familia Pérez', font, 40, 400)).toEqual({
      lines: ['Familia Pérez'],
      size: 40,
    })
    // 27 letras a 20 px = 540 px: no cabe en 400; se parte donde los renglones quedan más iguales.
    expect(addressLines(ctx, 'Familia Hernández Rodríguez', font, 40, 400)).toEqual({
      lines: ['Familia Hernández', 'Rodríguez'],
      size: 31,
    })
    // Una sola palabra larga no se parte: se achica.
    expect(addressLines(ctx, 'Hernández-Rodríguez', font, 40, 300).lines).toHaveLength(1)
  })

  it('si el lienzo no separa letras, las escribe una por una, centradas', () => {
    const { ctx, texts } = fakeContext({ spacing: false })
    drawShareCard(ctx, { qr }, shareCardText(brand, invitation), style)
    const para = texts.filter((t) => t.font.includes('26px')).slice(0, 4)
    expect(para.map((t) => t.text).join('')).toBe('PARA')
    // 4 letras de 13 px y 3 espacios de 8 px: empieza 38 px a la izquierda del centro.
    expect(para[0]!.x).toBeCloseTo(540 - 38)
  })

  it('el diseño de la tarjeta: el del evento, si no el del tema, si no el de siempre', () => {
    expect(shareCardDesign('papeleria', undefined)).toBe('papeleria')
    expect(shareCardDesign(undefined, 'papeleria')).toBe('papeleria')
    expect(shareCardDesign('sobre', 'papeleria')).toBe('sobre')
    expect(shareCardDesign('acuarela', undefined)).toBe('sobre')
    expect(shareCardDesign(null, null)).toBe('sobre')
  })

  const texture = { image: { fibras: true } as unknown as CanvasImageSource, width: 320, height: 320 }
  const crest = { image: { lacre: 'evento' } as unknown as CanvasImageSource, width: 240, height: 240 }
  const annie: PanelBrand = {
    ...brand,
    subtitle: 'Mis XV',
    celebrant: { short_name: 'Annie' },
    card: { background: 'peonias.webp', phrase: 'Mis XV', text: 'Te espero' },
  }

  it('papelería: fondo del evento, tarjeta con fibras, su lacre y los textos en orden; el enlace no se ve', () => {
    const { ctx, texts, images } = fakeContext()
    drawShareCard(
      ctx,
      { background, texture, crest, seal, qr, design: 'papeleria' },
      shareCardText(annie, invitation),
      style,
    )
    expect(images[0]).toBe(background.image)
    expect(images).toContain(texture.image) // las fibras de la tarjeta
    expect(images).toContain(crest.image) // el lacre del evento gana al del tema
    expect(images).not.toContain(seal.image)
    // «Mis XV» de la frase es el subtítulo: no se repite.
    expect(texts.map((t) => t.text)).toEqual([
      'MIS XV',
      'Annie',
      'PARA',
      'Familia Pérez',
      '2 INVITADOS',
      'Te espero',
      'SÁBADO 28 DE NOVIEMBRE · 5:00 PM',
      'SALÓN DE EVENTOS CENTALA',
      'Pachuca, Hidalgo',
      'toca para abrir tu invitación',
    ])
    expect(texts.some((t) => t.text.includes('Tok3nDePrueba'))).toBe(false)
    expect(texts.find((t) => t.text === 'Annie')?.font).toContain('"Pinyon Script"')
    // Todo dentro de la tarjeta (800 px de ancho, centrada).
    for (const t of texts) expect(Math.abs(t.x - 540)).toBeLessThan(400)
  })

  it('papelería sin fondo ni lacre del evento: fibras en toda la hoja y el lacre del tema', () => {
    const { ctx, images, texts } = fakeContext()
    drawShareCard(
      ctx,
      { texture, seal, qr, design: 'papeleria' },
      shareCardText({ ...brand, card: undefined }, { ...invitation, label: null }),
      style,
    )
    expect(images.filter((i) => i === texture.image).length).toBeGreaterThan(6)
    expect(images).toContain(seal.image)
    const written = texts.map((t) => t.text)
    expect(written).toContain('Tu invitación')
    expect(written).not.toContain('PARA')
    // Una frase distinta del subtítulo sí va, debajo del nombre.
    const own = fakeContext()
    drawShareCard(own.ctx, { qr, design: 'papeleria' }, shareCardText(brand, invitation), style)
    const order = own.texts.map((t) => t.text)
    expect(order.indexOf('Celebremos juntos')).toBe(order.indexOf('Nat') + 1)
  })

  it('papelería: un nombre con trazos largos hacia abajo aparta la frase', () => {
    const phraseY = (descent: number) => {
      const { ctx } = fakeContext()
      let y = 0
      const measure = ctx.measureText.bind(ctx)
      ctx.measureText = (t) => ({ ...measure(t), actualBoundingBoxDescent: descent })
      ctx.fillText = (t, _x, at) => {
        if (t === 'Celebremos juntos') y = at - base
        if (t === 'Nat') base = at
      }
      let base = 0
      drawShareCard(ctx, { qr, design: 'papeleria' }, shareCardText(brand, invitation), style)
      return y
    }
    expect(phraseY(65)).toBeGreaterThan(phraseY(0) + 20)
  })

  it('papelería: el QR va como medallón, sin halo ni placa', () => {
    const card = fakeContext()
    let halos = 0
    ;(card.ctx as unknown as { createRadialGradient: () => unknown }).createRadialGradient = () => {
      halos++
      return { addColorStop() {} }
    }
    drawShareCard(card.ctx, { qr, design: 'papeleria' }, shareCardText(brand, invitation), style)
    expect(halos).toBe(0)
  })

  it('el QR con ojos redondos: un anillo y un punto por ojo en vez de cuadros', () => {
    const { ctx, dots, strokes } = fakeContext()
    drawQr(ctx, qr, 0, 0, 210, '#4a7194', undefined, false, 0.5, 'round')
    // Los módulos de datos más dos arcos por ojo (anillo y punto).
    expect(dots).toHaveLength(21 * 21 - 3 * 49 + 6)
    expect(strokes()).toBe(3)
  })

  it('la silueta con muesca: arcos cóncavos con centro en cada esquina; el filete, con los mismos centros', () => {
    const calls: unknown[][] = []
    const ctx = {
      beginPath() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      arc: (...a: unknown[]) => calls.push(a),
    } as unknown as CardContext
    notchedPath(ctx, 100, 200, 800, 1300, 48)
    expect(calls.map((c) => c.slice(0, 3))).toEqual([
      [900, 200, 48],
      [900, 1500, 48],
      [100, 1500, 48],
      [100, 200, 48],
    ])
    expect(calls.every((c) => c[5] === true)).toBe(true)
    calls.length = 0
    notchedPath(ctx, 100, 200, 800, 1300, 48, 20)
    expect(calls.map((c) => c[2])).toEqual([68, 68, 68, 68])
  })

  it('comparte desde el celular; si el navegador no puede, se descarga', () => {
    const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' })
    expect(shareRoute({ canShare: () => true }, file)).toBe('share')
    expect(shareRoute({ canShare: () => false }, file)).toBe('download')
    expect(shareRoute({}, file)).toBe('download')
    expect(
      shareRoute(
        {
          canShare: () => {
            throw new TypeError('sin archivos')
          },
        },
        file,
      ),
    ).toBe('download')
  })

  it('el archivo se llama como la invitación, sin acentos ni espacios', () => {
    expect(shareFileName({ id: '7', label: 'Familia Pérez Núñez' })).toBe(
      'Invitacion-Familia-Perez-Nunez.pdf',
    )
    expect(shareFileName({ id: '7', label: null }, 'jpg')).toBe('Invitacion-7.jpg')
  })

  it('el mensaje que acompaña al PDF no lleva el enlace (va oculto en la invitación)', () => {
    const url = 'https://x.dev/i/Abc'
    expect(
      shareMessage({
        url,
        message: `¡Hola, Familia Pérez! Te compartimos tu invitación (2 pases): ${url}`,
      }),
    ).toBe(
      `¡Hola, Familia Pérez! Te compartimos tu invitación (2 pases)\n\nNo olvides confirmar tu asistencia 🤍\n${url}`,
    )
    expect(shareMessage({ url, message: `Tu invitación: ${url} ¡te esperamos!` })).toBe(
      `Tu invitación:  ¡te esperamos!\n\nNo olvides confirmar tu asistencia 🤍\n${url}`,
    )
  })
})

describe('tarjeta de alberca', () => {
  it('se elige por evento o por tema y parte la frase en dos renglones parejos', () => {
    expect(shareCardDesign(undefined, 'alberca')).toBe('alberca')
    expect(QR_LEVEL.alberca).toBe('L')
    expect(twoLines('¡Vamos a la alberca!')).toEqual(['¡Vamos a', 'la alberca!'])
    expect(twoLines('Fiesta')).toEqual(['Fiesta'])
  })

  it('el flotador cabe en la hoja, bajo la orilla del agua, y rodea al QR', () => {
    const { water, floatY, floatR, plateR, qr } = POOL_CARD
    expect(floatY - floatR).toBeGreaterThan(water)
    expect(floatY + floatR).toBeLessThan(CARD_HEIGHT)
    expect((qr / 2) * Math.SQRT2).toBeLessThan(plateR)
  })
})
