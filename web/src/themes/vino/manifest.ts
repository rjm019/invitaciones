import type { ThemeManifest } from '../types'

/**
 * Tema "Vino": papelería borgoña, marfil y oro. La página es un papel de algodón borgoña
 * (textura y viñeta quietas, en theme.css) y encima flotan boletos de papel marfil
 * (`card: 'perforado'`). Caligrafía (Pinyon Script) con serif Cormorant Garamond, botones
 * finos en oro y versalitas (Cormorant SC). La portada es el sobre con forro (`sobre-forro`)
 * con estrellas doradas, forro de estrellas, encabezado arriba y la foto en la tarjeta que
 * sale del sobre (`photo_card`), que al final se ve entera con los textos debajo
 * (`full_photo`). La música es un talón con saxofón (`saxofon`), la bendición una
 * tarjeta coronada con una tiara (`corona`), la fecha un sobre con estrellas (`sobre-celeste`) y
 * cada lugar un boleto (`boleto`); el itinerario es una constelación que remata en tiara
 * (`constelacion`), la vestimenta una polaroid con la tiara sobre terciopelo y nota con clip
 * (`nota-clip`), la cuenta regresiva cuatro lacres (`lacres`), la foto un arco con marco dorado y
 * estrellas (`marco-oro`) y la galería polaroids con clip (`clip`): van sin panel, cada diseño
 * dibuja su pieza sobre el borgoña. La mesa de regalos es un estuche con el título en arco
 * (`estuche`) y el cierre la foto de despedida coronada sobre un sobre marfil con lacre
 * (`sobre-marfil`). Hospedaje, confirmación y lluvia de sobres son boletos (piel `perforado`) y
 * la dedicatoria una carta (`carta`). El clima va sin íconos de luna.
 *
 * Con mucho movimiento, pero repartido: estrellas fugaces y un estallido al abrir el sobre y al
 * llegar al cierre, destellos sobre lacres y joyas, y cada pieza entra a su modo (lacres que se
 * estampan, tiara que desciende, boletos de un lado y de otro, polaroids que caen, chispas en el
 * programa, sobre que flota y fotos que se acercan). Todo son efectos de sección globales.
 *
 * Las piezas son fotos (themes/_shared/assets) puestas en ranuras de decoración: el sobre y sus
 * solapas, los lacres, la tiara, el estuche, los clips y las estrellas (las mismas que caen por
 * toda la invitación, `fallingStars`). Cada ranura se cambia o se quita por sección con
 * `imagen_<adorno>`; sin ella, el diseño se dibuja como siempre. Las fotos del sobre ya traen
 * su color: no siguen a `colores,,sobre`.
 *
 * Todo es global: la tarjeta perforada, las opciones del sobre, las estrellitas que caen
 * (`pagina,,petalos,estrellas`), los efectos y los adornos los puede pedir cualquier tema; este
 * solo les pone valor.
 */
const SEAL = 'lacre-oro-liso.webp'
const STARS = { star: 'estrella-oro.webp', star_five: 'estrella5-oro.webp' }
const CROWN = 'tiara-oro.webp'

const theme: ThemeManifest = {
  id: 'vino',
  label: 'Vino',
  fonts: {
    script: { family: 'Pinyon Script' },
    'script-mono': { family: 'Pinyon Script' },
    serif: { family: 'Cormorant Garamond', weights: [400, 500, 600, 700] },
    caps: { family: 'Cormorant Garamond', weights: [500, 600, 700] },
    display: { family: 'Cormorant Garamond', weights: [400, 500, 600, 700] },
    button: { family: 'Cormorant SC', weights: [500, 600, 700] },
    engraved: { family: 'Cormorant Garamond', weights: [400, 500, 600] },
  },
  // El borgoña quieto detrás de todo; las tarjetas flotan encima.
  page: { color: 'bg' },
  card: 'perforado',
  buttons: 'fine',
  // Caen estrellas doradas, las mismas fotos del resto del diseño (ya sobre la portada cerrada).
  petals: 'stars',
  fallingStars: Object.values(STARS),
  texture: 'cotton',
  // El brillo de metal, solo en los títulos que van sobre el borgoña (theme.css lo quita del marfil).
  metallic: true,
  // La imagen para WhatsApp: tarjeta de papel con muesca, filete y lacre.
  shareCard: 'papeleria',
  panels: [{ color: 'paper' }],
  sections: {
    'hero-envelope': {
      panel: false,
      variant: 'sobre-forro',
      stitching: 'dots',
      ornaments: 'celestial',
      lining_pattern: 'stars',
      heading: 'above',
      photo_card: true,
      full_photo: true,
      effects: ['shooting-stars', 'star-burst', 'seal-stamp', 'metal-glint', 'gold-leaf'],
      decor: {
        envelope_pocket: 'sobre-vino-bolsa.webp',
        envelope_flap: 'sobre-vino-solapa.webp',
        envelope_flap_lining: 'sobre-vino-forro.webp',
        envelope_inside: 'sobre-vino-interior.webp',
        seal: SEAL,
        ...STARS,
      },
    },
    'music-player': {
      panel: false,
      variant: 'saxofon',
      effects: ['reveal-zoom', 'calligraphy', 'seal-stamp', 'metal-glint', 'light-dust'],
      decor: { seal_play: 'lacre-oro-play.webp', seal_pause: 'lacre-oro-pausa.webp' },
    },
    blessing: {
      panel: false,
      variant: 'corona',
      effects: ['reveal', 'gold-leaf', 'crown-drop', 'seal-stamp', 'metal-glint', 'sparkle'],
      decor: { crown: CROWN, seal: SEAL, ...STARS },
    },
    story: { effects: ['reveal'] },
    'save-the-date': {
      panel: false,
      variant: 'sobre-celeste',
      effects: ['reveal', 'float', 'calligraphy', 'gold-leaf', 'seal-stamp', 'metal-glint'],
      decor: { envelope_closed: 'sobre-vino-cerrado.webp', seal: SEAL, ...STARS },
    },
    location: { panel: false, variant: 'boleto', effects: ['reveal', 'calligraphy', 'slide-alternate'] },
    countdown: {
      panel: false,
      variant: 'lacres',
      effects: ['reveal', 'calligraphy', 'seal-stamp', 'metal-glint', 'shooting-stars', 'city-lights'],
      decor: { seal: SEAL, ...STARS },
    },
    itinerary: {
      panel: false,
      variant: 'constelacion',
      effects: [
        'reveal',
        'timeline-fill',
        'calligraphy',
        'star-pop',
        'crown-drop',
        'metal-glint',
        'shooting-stars',
      ],
      decor: { ...STARS, crown: CROWN },
    },
    'dress-code': {
      panel: false,
      variant: 'nota-clip',
      effects: ['reveal-tilt', 'calligraphy', 'crown-drop', 'metal-glint'],
      decor: { clip: 'clip-oro.webp', jewel: CROWN },
    },
    hotels: { panel: false, variant: 'perforado', effects: ['reveal', 'slide-alternate'] },
    gallery: {
      panel: false,
      variant: 'clip',
      effects: ['reveal', 'calligraphy', 'drop-in', 'sparkle'],
      decor: { clip: 'clip-oro.webp' },
    },
    gifts: {
      panel: false,
      variant: 'estuche',
      effects: ['reveal', 'seal-stamp', 'metal-glint', 'sparkle'],
      decor: {
        envelope_closed: 'sobre-vino-cerrado.webp',
        seal: SEAL,
        gift_case: 'estuche-regalo.webp',
        ...STARS,
      },
    },
    faq: { effects: ['reveal'] },
    trivia: { effects: ['reveal'] },
    rsvp: { variant: 'perforado', effects: ['reveal', 'seal-stamp'] },
    dedications: {
      panel: false,
      variant: 'carta',
      effects: ['reveal', 'seal-stamp', 'light-dust'],
    },
    'guest-album': { effects: ['reveal'] },
    closing: {
      panel: false,
      variant: 'sobre-marfil',
      effects: [
        'reveal',
        'calligraphy',
        'gold-leaf',
        'ken-burns',
        'crown-drop',
        'seal-stamp',
        'metal-glint',
        'star-burst',
        'shooting-stars',
      ],
      decor: { envelope_closed: 'sobre-marfil.webp', seal: SEAL, crown: CROWN, ...STARS },
    },
    quote: { effects: ['reveal'] },
    'photo-arch': {
      panel: false,
      variant: 'marco-oro',
      effects: ['reveal-zoom', 'ken-burns', 'sparkle', 'light-dust', 'metal-glint'],
      decor: { ...STARS },
    },
    'no-kids': { effects: ['reveal'] },
    weather: { effects: ['reveal'], no_moon: true },
    spotify: { effects: ['reveal'] },
    'envelope-rain': { variant: 'perforado', effects: ['reveal', 'seal-stamp'] },
    video: { effects: ['reveal'] },
    'social-post': { effects: ['reveal'] },
    layer: { panel: false },
  },
}

export default theme
