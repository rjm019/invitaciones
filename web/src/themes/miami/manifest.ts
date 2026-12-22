import type { ThemeManifest } from '../types'

/**
 * Tema "Miami rosa": fiesta rosa elegante (perla, frambuesa, plata y champaña) sobre la base de
 * `seda`: tarjetas de barba, mismos diseños de sección y portada `sobre-forro`. Secciones en
 * franjas fundidas con orilla de ola, confeti metálico y brillantina (`glitter`).
 */
const theme: ThemeManifest = {
  id: 'miami',
  label: 'Miami rosa',
  fonts: {
    script: { family: 'Pinyon Script' },
    'script-mono': { family: 'Pinyon Script' },
    serif: { family: 'Cormorant Garamond', weights: [400, 500, 600, 700] },
    caps: { family: 'Jost', weights: [400, 500, 600] },
    display: { family: 'Cormorant Garamond', weights: [400, 500, 600, 700] },
    button: { family: 'Jost', weights: [400, 500, 600] },
    engraved: { family: 'Cormorant Garamond', weights: [400, 500, 600] },
  },
  // Papel perla quieto detrás de todo; el evento puede poner su propio fondo.
  page: { image: 'papel-perla.webp', color: 'bg' },
  blend: true,
  edges: { default: 'wave' },
  petals: false,
  confetti: { count: 14 },
  card: 'deckle',
  // La imagen para WhatsApp, como la tarjeta de respuesta: papel con muesca, filete y lacre.
  shareCard: 'papeleria',
  buttons: 'solid',
  panels: [{ color: 'paper' }],
  sections: {
    // El sobre apaisado de papel con forro (`sobre-forro`).
    'hero-envelope': { panel: false, variant: 'sobre-forro' },
    'music-player': { effects: ['reveal-slide'] },
    // Las que traen su propia tarjeta de barba (o ninguna) van sin panel: el diseño la dibuja.
    blessing: { panel: false, variant: 'vellum', effects: ['reveal-slide'] },
    story: { effects: ['reveal-slide'] },
    'save-the-date': { panel: false, variant: 'bola-espejos', effects: ['reveal-slide', 'glitter', 'disco-lights'] },
    location: { panel: false, variant: 'bolsillo', effects: ['palm-trees'] },
    countdown: { panel: false, variant: 'arco', effects: ['reveal-slide', 'glitter'] },
    itinerary: { variant: 'hilo', effects: ['reveal-slide', 'glitter'] },
    'dress-code': { panel: false, variant: 'cintas', effects: ['reveal-slide'] },
    hotels: { variant: 'deckle', effects: ['reveal-slide'] },
    gallery: { panel: false, variant: 'mazo' },
    // El joyero es su propia seda con sus tarjetas de barba: sin panel.
    gifts: { panel: false, variant: 'joyero' },
    faq: { effects: ['reveal-slide'] },
    trivia: { effects: ['reveal-slide'] },
    rsvp: { variant: 'deckle', effects: ['reveal-slide', 'glitter'] },
    dedications: { variant: 'deckle', effects: ['reveal-slide'] },
    'guest-album': { effects: ['reveal-slide'] },
    // El cierre es una foto a sangre con una bola colgando y el título en neón: sin panel.
    closing: { panel: false, variant: 'neon', effects: ['disco-lights', 'glitter'] },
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
