import type { ThemeManifest } from '../types'

/**
 * Tema "Buganvilia": la papelería de `lacre` en arena, beige y marfil, con el oro antiguo como
 * detalle y el azul pizarra y el fiusha como acentos (ver theme.css). Un sobre pizarra con forro
 * de damasco y lacre pizarra con el monograma en oro; adentro, una tarjeta marfil con las
 * esquinas recortadas. Las secciones se turnan entre papel marfil, paneles de lino arena, una
 * banda pizarra (la cuenta regresiva) y secciones que son solo tipografía sobre la piedra.
 *
 * Lo propio son las buganvilias de Blender: una guirnalda sobre algunas divisiones
 * (`adorno_arriba`), una rama en las esquinas de los paneles (`esquinas`) y la que asoma tras
 * el sobre. Todo es global: los diseños de sección, los adornos y las opciones los puede pedir
 * cualquier tema; este solo les pone valor.
 */
const theme: ThemeManifest = {
  id: 'buganvilia',
  label: 'Buganvilia',
  fonts: {
    script: { family: 'Pinyon Script' },
    'script-mono': { family: 'Cormorant Garamond', weights: [400, 500, 600] },
    serif: { family: 'Cormorant Garamond', weights: [400, 500, 600] },
    caps: { family: 'Cormorant Garamond', weights: [500, 600, 700] },
    display: { family: 'Forum' },
    button: { family: 'Cormorant Garamond', weights: [600, 700] },
    engraved: { family: 'Cormorant Garamond', weights: [400, 500] },
  },
  // La piedra beige: manchas suaves, quieta detrás de todo.
  page: { image: 'piedra.svg', color: 'bg' },
  // La banda borgoña llega a las orillas con corte recto.
  edges: { default: 'straight' },
  buttons: 'fine',
  corners: 'bougainvillea',
  petals: true,
  texture: 'cotton',
  relief: true,
  // Sin rotación: cada sección dice su fondo (papel, lino olivo, banda o piedra).
  panels: [{ color: 'paper' }],
  sections: {
    'hero-envelope': {
      panel: false,
      variant: 'sobre-lacre',
      effects: ['typewriter-title', 'stamp', 'calligraphy'],
    },
    'music-player': { panel: false, variant: 'lacre', effects: ['reveal', 'gold-leaf'] },
    blessing: {
      variant: 'editorial',
      background: { color: 'paper' },
      effects: ['paper-in', 'ink-dry'],
      decor: { divider: 'filigrana.svg' },
    },
    story: { panel: false, variant: 'cronologia', effects: ['reveal'] },
    'save-the-date': {
      panel: false,
      desktop: 'half',
      variant: 'editorial',
      effects: ['paper-in', 'stamp'],
    },
    location: {
      desktop: 'half',
      variant: 'papeleria',
      background: { color: 'arena' },
      effects: ['reveal', 'living-drawing'],
      decor: { estate: 'hacienda.svg', church: 'iglesia.svg' },
    },
    countdown: {
      variant: 'banda',
      background: { color: 'marino' },
      effects: ['blend', 'reveal', 'typewriter-title'],
    },
    itinerary: { panel: false, desktop: 'half', variant: 'sello', effects: ['timeline-fill'] },
    'dress-code': {
      desktop: 'half',
      variant: 'editorial',
      background: { color: 'paper' },
      effects: ['reveal-tilt', 'ink-dry'],
    },
    hotels: {
      variant: 'papeleria',
      background: { color: 'arena' },
      effects: ['cascade'],
    },
    gallery: { panel: false, variant: 'editorial', effects: ['reveal', 'calligraphy'] },
    gifts: { panel: false, desktop: 'half', variant: 'volteo', effects: ['paper-in'] },
    faq: {
      desktop: 'half',
      variant: 'editorial',
      background: { color: 'paper' },
      effects: ['reveal', 'letterpress'],
      decor: { divider: 'filigrana.svg' },
    },
    trivia: {
      variant: 'papeleria',
      background: { color: 'arena' },
      effects: ['reveal-zoom', 'letterpress'],
    },
    rsvp: { panel: false, desktop: 'half', variant: 'tarjeta-rsvp', effects: ['paper-in', 'letterpress'] },
    dedications: {
      panel: false,
      desktop: 'half',
      variant: 'muro',
      effects: ['ink'],
      decor: { divider: 'filigrana.svg' },
    },
    'guest-album': { panel: false, variant: 'papeleria', effects: ['reveal', 'letterpress'] },
    closing: { panel: false, variant: 'lacre', effects: ['raking-light', 'gold-leaf'] },
    // Las que el tema no usa en su boda de ejemplo también se ven de papel.
    quote: { panel: false, effects: ['ink'], decor: { divider: 'filigrana.svg' } },
    'photo-arch': { background: { color: 'paper' }, effects: ['reveal'] },
    'no-kids': { background: { color: 'paper' }, effects: ['reveal'] },
    weather: { background: { color: 'paper' }, effects: ['reveal'] },
    spotify: { background: { color: 'paper' }, effects: ['reveal'] },
    'envelope-rain': { background: { color: 'paper' }, effects: ['reveal'] },
    video: { background: { color: 'paper' }, effects: ['reveal'] },
    'social-post': { background: { color: 'paper' }, effects: ['reveal'] },
    layer: { panel: false, effects: ['ink-dry'] },
  },
}

export default theme
