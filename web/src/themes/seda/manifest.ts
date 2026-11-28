import type { ThemeManifest } from '../types'

/**
 * Tema "Seda": satén rosa viejo de fondo (dibujado en SVG, `assets/satin.svg`; una foto de
 * satén con el mismo nombre en la media de la invitación lo sustituye) y, encima, cada
 * sección como una tarjeta de papel rosa muy claro con la orilla de barba (`card: 'deckle'`).
 * Tinta ciruela, títulos en serif didona (Playfair Display), caligrafía (Pinyon Script) en
 * oro rosa y rótulos en versalitas con mucho tracking (Jost). Botones de píldora ciruela.
 *
 * Todo es global: la tarjeta de barba, el adorno `gypsophila.svg` y la piel `deckle` de la
 * confirmación los puede pedir cualquier tema; este solo les pone valor. Diseños propios hasta
 * ahora: portada `sobre-liston`, bendición `vellum`, fecha `tarjeta-cuenta`, galería `mazo`,
 * ubicación `bolsillo`, foto `expandir`, vestimenta `cintas`, regalos `joyero`, cierre `liston` e
 * itinerario `hilo`; sin niños, cuenta regresiva, hospedaje, dedicatoria y lluvia de sobres llevan la piel `deckle`
 * (ramita, título en serif y filete), y el clima y la playlist la toman de la tarjeta de barba.
 */
const theme: ThemeManifest = {
  id: 'seda',
  label: 'Seda',
  fonts: {
    script: { family: 'Pinyon Script' },
    'script-mono': { family: 'Pinyon Script' },
    serif: { family: 'Playfair Display', weights: [400, 500, 600, 700] },
    caps: { family: 'Jost', weights: [400, 500, 600] },
    display: { family: 'Playfair Display', weights: [400, 500, 600, 700] },
    button: { family: 'Jost', weights: [400, 500, 600] },
    engraved: { family: 'Playfair Display', weights: [400, 500, 600] },
  },
  // El satén quieto detrás de todo; las tarjetas flotan encima.
  page: { image: 'satin.svg', color: 'bg' },
  card: 'deckle',
  // La imagen para WhatsApp, como la tarjeta de respuesta: papel con muesca, filete y lacre.
  shareCard: 'papeleria',
  buttons: 'solid',
  panels: [{ color: 'paper' }],
  sections: {
    // El sobre vertical con listón que se desata (`sobre-liston`).
    'hero-envelope': { panel: false, variant: 'sobre-liston' },
    'music-player': { effects: ['reveal-slide'] },
    // Las que traen su propia tarjeta de barba (o ninguna) van sin panel: el diseño la dibuja.
    blessing: { panel: false, variant: 'vellum', effects: ['reveal-slide'] },
    story: { effects: ['reveal-slide'] },
    'save-the-date': { panel: false, variant: 'tarjeta-cuenta', effects: ['reveal-slide'] },
    location: { panel: false, variant: 'bolsillo' },
    countdown: { variant: 'deckle', effects: ['reveal-slide'] },
    itinerary: { variant: 'hilo', effects: ['reveal-slide'] },
    'dress-code': { panel: false, variant: 'cintas', effects: ['reveal-slide'] },
    hotels: { variant: 'deckle', effects: ['reveal-slide'] },
    gallery: { panel: false, variant: 'mazo' },
    // El joyero es su propia seda con sus tarjetas de barba: sin panel.
    gifts: { panel: false, variant: 'joyero' },
    faq: { effects: ['reveal-slide'] },
    trivia: { effects: ['reveal-slide'] },
    rsvp: { variant: 'deckle', effects: ['reveal-slide'] },
    dedications: { variant: 'deckle', effects: ['reveal-slide'] },
    'guest-album': { effects: ['reveal-slide'] },
    // El cierre es una foto a sangre con el listón que baja: sin panel.
    closing: { panel: false, variant: 'liston' },
    quote: { effects: ['reveal-slide'] },
    'photo-arch': { panel: false, variant: 'expandir' },
    'no-kids': { variant: 'deckle', effects: ['reveal-slide'] },
    weather: { effects: ['reveal-slide'] },
    spotify: { effects: ['reveal-slide'] },
    'envelope-rain': { variant: 'deckle', effects: ['reveal-slide'] },
    video: { effects: ['reveal-slide'] },
    'social-post': { effects: ['reveal-slide'] },
    layer: { panel: false },
  },
}

export default theme
