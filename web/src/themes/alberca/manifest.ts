import type { ThemeManifest } from '../types'

/**
 * Tema "Pool party rosa": una fiesta de alberca en rosa chicle y aqua, con palmeras rosas,
 * flamenco inflable, pelota de playa, lentes de corazón y globos. Como rodeo y Nueva York, sin
 * tarjetas: franjas difuminadas sobre rosa pálido, con orilla de ola. Pacifico para el nombre
 * y los títulos, Quicksand para lo demás; los botones son de plástico inflable.
 *
 * Cada sección tiene diseño propio (portada de tarjeta con alberca, música en lentes, fecha en
 * toalla, letrero con escalerilla, tendedero, arco de globos con fotos en capas, pelotas y
 * pulsera; la frase puede ir en letrero de spa), todos
 * globales: cualquier otro tema puede usarlos (los dibujos están en `_shared/assets`).
 */
const theme: ThemeManifest = {
  id: 'alberca',
  label: 'Pool party rosa',
  fonts: {
    script: { family: 'Pacifico' },
    'script-mono': { family: 'Pacifico' },
    serif: { family: 'Quicksand', weights: [400, 500, 600, 700] },
    caps: { family: 'Quicksand', weights: [600, 700] },
    display: { family: 'Pacifico' },
    button: { family: 'Quicksand', weights: [600, 700] },
    engraved: { family: 'Quicksand', weights: [600, 700] },
  },
  page: { color: 'bg' },
  blend: true,
  edges: { default: 'wave' },
  buttons: 'inflatable',
  corners: 'none',
  panels: [{ color: 'paper' }],
  shareCard: 'alberca',
  petals: 'stars',
  fallingStars: ['dona-inflable.svg', 'lentes-corazon.svg', 'lazo-rosa.svg', 'pelota-playa.svg', 'concha.svg', 'estrella-mar.svg'],
  sections: {
    'hero-envelope': {
      panel: false,
      background: { color: 'paper' },
      variant: 'sobre-alberca',
      effects: [],
    },
    'music-player': {
      variant: 'lentes',
      effects: ['reveal-zoom', 'ink', 'music-notes', 'water-light', 'beach-sun', 'beach-stickers', 'shine'],
    },
    'save-the-date': {
      background: { color: 'panel-alt' },
      variant: 'toalla',
      effects: ['reveal-slide', 'ink', 'palm-trees', 'beach-sun', 'beach-stickers', 'shine'],
    },
    location: {
      variant: 'escalerilla',
      effects: ['reveal-slide', 'ink', 'pool-strip', 'beach-stickers', 'shine'],
    },
    'dress-code': {
      background: { color: 'panel-alt' },
      variant: 'traje-bano',
      effects: ['reveal-zoom', 'ink', 'pool-icons', 'convertible', 'shine'],
    },
    gallery: { variant: 'capas-globos', effects: ['reveal-zoom', 'ink', 'bubbles', 'beach-stickers', 'shine'] },
    countdown: {
      background: { color: 'panel-alt' },
      variant: 'pelotas',
      effects: ['reveal-zoom', 'ink', 'palm-trees', 'pool-strip', 'beach-sun', 'convertible', 'shine'],
    },
    rsvp: { variant: 'pulsera', effects: ['reveal-slide', 'ink', 'balloons', 'beach-stickers', 'shine'] },
    dedications: { effects: ['reveal-tilt', 'ink', 'water-light', 'shine'] },
    quote: { effects: ['reveal-tilt', 'ink', 'beach-stickers', 'shine'] },
    'photo-arch': { effects: ['reveal-slide', 'ink', 'bubbles', 'shine'] },
    closing: {
      effects: ['reveal-tilt', 'ink', 'palm-trees', 'pool-strip', 'beach-sun', 'convertible', 'shine'],
    },
    layer: { panel: false },
  },
}

export default theme
