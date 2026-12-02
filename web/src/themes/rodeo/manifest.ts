import type { ThemeManifest } from '../types'

/**
 * Tema "Rodeo rosa": una fiesta de rancho en rosa, con sombreros, botas y herraduras con
 * moño (nada de vaquitas). La página es de vichy rosa pálido; sobre ella, todas las secciones
 * son un mismo panel de papel crema con vichy que se desvanece arriba y una orilla de festón,
 * con letra de cuero. Caligrafía (Great Vibes) para el nombre y los títulos, Quicksand para el
 * texto y los botones y Rye en los acentos de rancho. Los botones son de cuero con pespunte.
 *
 * Cada sección tiene diseño propio: portada de sobre rosa con la foto y el sombrero, música
 * en una herradura, letrero de rancho para el lugar, herraduras en una reata para el
 * itinerario, sombrero y botas colgando para la vestimenta, carteles de madera para las fotos
 * y banderines de feria para la cuenta regresiva. Todos son diseños globales: cualquier otro
 * tema puede usarlos (los dibujos están en `_shared/assets`).
 *
 * Vida: por toda la invitación caen despacio sombreros, moños, estrellas de sheriff y
 * herraduras (`petals: 'stars'` con `fallingStars`); los paneles llevan pespunte de cuero
 * (`fillet: 'stitch'`) y cada sección suma un efecto de rodeo: guirnalda de banderines,
 * caballito mecedor, dibujos a los costados o en hilera, globos, listones y notas.
 */
const theme: ThemeManifest = {
  id: 'rodeo',
  label: 'Rodeo rosa',
  fonts: {
    script: { family: 'Great Vibes' },
    'script-mono': { family: 'Great Vibes' },
    serif: { family: 'Quicksand', weights: [400, 500, 600] },
    caps: { family: 'Rye' },
    display: { family: 'Great Vibes' },
    button: { family: 'Quicksand', weights: [500, 600, 700] },
    engraved: { family: 'Rye' },
  },
  page: { color: 'bg' },
  edges: { default: 'scallop' },
  buttons: 'leather',
  corners: 'none',
  texture: 'watercolor',
  pattern: 'gingham',
  panels: [{ color: 'paper' }],
  sectionPattern: 'gingham-top',
  fillet: 'stitch',
  petals: 'stars',
  fallingStars: [
    'sombrero-rosa.svg',
    'lazo-rosa.svg',
    'estrella-sheriff.svg',
    'herradura-rosa.svg',
    'bota-vaquera.svg',
  ],
  sections: {
    'hero-envelope': {
      panel: false,
      variant: 'sobre-vaquero',
      effects: ['pennants', 'star-burst', 'shine'],
    },
    'music-player': {
      variant: 'herradura',
      effects: ['reveal-zoom', 'ink', 'music-notes', 'rodeo-icons', 'shine'],
    },
    'save-the-date': {
      desktop: 'half',
      variant: 'calendario',
      effects: ['reveal-slide', 'ink', 'sparkle', 'pennants', 'shine'],
    },
    location: {
      desktop: 'half',
      variant: 'letrero',
      effects: ['reveal-slide', 'ink', 'rocking-horse', 'shine'],
    },
    itinerary: {
      desktop: 'half',
      variant: 'reata',
      effects: ['cascade', 'timeline-fill', 'ink', 'sparkle', 'rodeo-strip', 'shine'],
    },
    'dress-code': { variant: 'botas', effects: ['reveal-zoom', 'ink', 'pennants', 'shine'] },
    gallery: { variant: 'cartel', effects: ['reveal-zoom', 'ink', 'balloons', 'shine'] },
    countdown: {
      variant: 'banderines',
      effects: ['reveal-zoom', 'ink', 'sparkle', 'ribbon-curls', 'balloons', 'shine'],
    },
    quote: { effects: ['reveal-tilt', 'ink', 'rodeo-icons', 'shine'] },
    'photo-arch': { effects: ['reveal-slide', 'ink', 'pennants', 'shine'] },
    closing: { effects: ['reveal-tilt', 'ink', 'rodeo-strip', 'shine'] },
    layer: { panel: false },
  },
}

export default theme
