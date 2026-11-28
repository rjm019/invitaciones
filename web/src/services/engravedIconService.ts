/**
 * Íconos de grabado: dibujos de línea (copa, anillos, plato, pastel…) para el itinerario
 * `grabado`. Lógica pura, sin Vue ni DOM: elige el dibujo de un momento por el nombre de su
 * ícono (los de Font Awesome del editor) o, si no trae, por las palabras de su actividad.
 * Cada dibujo es el interior de un <svg viewBox="0 0 48 48"> con trazo (fill none), así que
 * toma el color del texto. Son constantes del código: nunca llevan datos del evento.
 */

export type EngravedIconKey =
  | 'copa'
  | 'anillos'
  | 'plato'
  | 'pastel'
  | 'musica'
  | 'iglesia'
  | 'camara'
  | 'corazon'
  | 'flor'
  | 'pareja'
  | 'luna'
  | 'auto'
  | 'tiara'
  | 'vestido'
  | 'traje'
  | 'zapatilla'
  | 'bola_disco'
  | 'pin'
  | 'calendario'
  | 'parroquia'
  | 'sombrero'
  | 'bota'
  | 'paliacate'
  | 'herradura'

export const ENGRAVED_ICONS: Record<EngravedIconKey, string> = {
  copa:
    '<g transform="translate(17 25) rotate(-14)"><path d="M-5-15H5V-1a5 5 0 0 1-10 0Z"/><path d="M0 4V16M-6 17H6"/><path d="M-5-8H5" stroke-width="0.9"/></g>' +
    '<g transform="translate(31 25) rotate(14)"><path d="M-5-15H5V-1a5 5 0 0 1-10 0Z"/><path d="M0 4V16M-6 17H6"/><path d="M-5-8H5" stroke-width="0.9"/></g>' +
    '<path d="M24 8v3M21.5 5.5l1.5 2M26.5 5.5l-1.5 2" stroke-width="1"/>',
  anillos:
    '<circle cx="17" cy="29" r="10"/><circle cx="31" cy="29" r="10"/>' +
    '<path d="M13 15l4-6 4 6-4 5Z"/><path d="M13 15h8" stroke-width="0.9"/><path d="M36 9l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" stroke-width="0.9"/>',
  plato:
    '<circle cx="24" cy="26" r="11"/><circle cx="24" cy="26" r="7" stroke-width="0.9"/>' +
    '<path d="M5 8v8a3 3 0 0 0 6 0V8M8 8v10M8 19v21"/><path d="M43 8c-4 3-4 12-1 18v14"/>',
  pastel:
    '<path d="M7 41h34M9 41V31h30v10"/><path d="M13 31V23h22v8"/><path d="M18 23v-7h12v7"/>' +
    '<path d="M9 31q3.8 4 7.5 0t7.5 0t7.5 0t7.5 0" stroke-width="0.9"/><path d="M24 16v-6"/>' +
    '<path d="M24 3c2.6 2.4 2.6 5 0 7c-2.6-2-2.6-4.6 0-7Z"/>',
  musica:
    '<ellipse cx="13" cy="35" rx="5.5" ry="4" transform="rotate(-18 13 35)"/>' +
    '<ellipse cx="32" cy="31" rx="5.5" ry="4" transform="rotate(-18 32 31)"/>' +
    '<path d="M18 34V12L37 7v23"/><path d="M18 19l19-5" stroke-width="2"/>',
  iglesia:
    '<path d="M9 41V25L24 14l15 11v16Z"/><path d="M19 41v-9a5 5 0 0 1 10 0v9"/>' +
    '<path d="M24 14V4M20 8h8"/><circle cx="24" cy="23" r="2.6"/><path d="M5 41h38"/>',
  camara:
    '<path d="M6 16h8l3-5h14l3 5h8v22H6Z"/><circle cx="24" cy="27" r="7"/><circle cx="24" cy="27" r="3" stroke-width="0.9"/>' +
    '<path d="M36 21h3" stroke-width="1.2"/>',
  corazon:
    '<path d="M24 39C10 29 7 19 13 13.5C17.5 9.5 23 11.5 24 17C25 11.5 30.5 9.5 35 13.5C41 19 38 29 24 39Z"/>' +
    '<path d="M16 17c1-2 3-2.600 4.500-1.800" stroke-width="0.9"/>',
  flor:
    '<g transform="translate(24 19)"><ellipse rx="4" ry="8" cy="-6"/><ellipse rx="4" ry="8" cy="-6" transform="rotate(72)"/><ellipse rx="4" ry="8" cy="-6" transform="rotate(144)"/><ellipse rx="4" ry="8" cy="-6" transform="rotate(216)"/><ellipse rx="4" ry="8" cy="-6" transform="rotate(288)"/><circle r="2.500"/></g>' +
    '<path d="M24 28v15"/><path d="M24 38c-6-1-9-4-10-8c6 0 9 3 10 8Z"/>',
  // Los de momentDrawing (itinerario `sello`): la pareja que baila, la luna con fuegos y el auto.
  pareja:
    '<circle cx="18" cy="9" r="3.4"/><circle cx="30" cy="8" r="3.4"/>' +
    '<path d="M30 12v14M30 26l-3.500 15M30 26l3.500 15"/><path d="M30 15l-6 5"/>' +
    '<path d="M18 13l-1 9"/><path d="M17 22c-4 6-7 12-8 19h17c-2-6-5-12-9-19Z"/>' +
    '<path d="M18 15l6 5M18 15.500l-5-5.500"/><path d="M6 12q-2 3 0 6M42 13q2 3 0 6" stroke-width="0.9"/>',
  luna:
    '<path d="M30 5A17 17 0 1 0 43 31A13 13 0 1 1 30 5Z"/>' +
    '<path d="M11 8l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" stroke-width="0.9"/>' +
    '<path d="M40 11l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" stroke-width="0.8"/>' +
    '<path d="M13 37v-3M13 41v3M9 39H6M17 39h3M10.200 36.200l-2-2M15.800 41.800l2 2M15.800 36.200l2-2M10.200 41.800l-2 2" stroke-width="1"/>',
  auto:
    '<path d="M5 32h38v-6l-5-2-4-8H17l-5 8-7 2Z"/><path d="M18 17.500v6.500h6v-7M27 17.500v6.500h6l-3.500-6.500" stroke-width="1"/>' +
    '<circle cx="14" cy="33" r="4"/><circle cx="34" cy="33" r="4"/><path d="M2 40h44" stroke-width="0.9"/>',
  // Los de XV (itinerario `sello` y vestimenta `cintas`): tiara, vestido de gala, traje con
  // moño, zapatilla y bola disco. Sin figura humana; de 4 a 5 piezas en orden de trazo.
  tiara:
    '<path d="M8 37Q24 30.500 40 37L39.200 40.500Q24 34.500 8.800 40.500Z"/>' +
    '<path d="M9.500 36.300Q9.800 29.500 11.500 26.500Q15.500 28.500 17.500 19Q21.500 26.500 24 11.500Q26.500 26.500 30.500 19Q32.500 28.500 36.500 26.500Q38.200 29.500 38.500 36.300"/>' +
    '<path d="M24 5l1.600 2.700-1.600 2.700-1.600-2.700ZM24 21.500c1.600 1.800 1.600 3.600 0 4.800c-1.600-1.200-1.600-3-0-4.800Z"/>' +
    '<g stroke-width="0.9"><circle cx="17.500" cy="17.500" r="1.200"/><circle cx="30.500" cy="17.500" r="1.200"/><circle cx="11.500" cy="25" r="1"/><circle cx="36.500" cy="25" r="1"/></g>' +
    '<g stroke-width="0.8"><circle cx="14" cy="36.800" r="0.7"/><circle cx="19" cy="35.900" r="0.7"/><circle cx="24" cy="35.600" r="0.7"/><circle cx="29" cy="35.900" r="0.7"/><circle cx="34" cy="36.800" r="0.7"/></g>',
  vestido:
    '<path d="M18.500 11Q21.300 9 24 12Q26.700 9 29.500 11C29 15 27.800 18.500 27.300 21.500H20.700C20.200 18.500 19 15 18.500 11Z"/>' +
    '<path d="M20.700 21.500C16 27.500 10.500 34 7 41.500Q24 45.500 41 41.500C37.500 34 32 27.500 27.300 21.500"/>' +
    '<path d="M24 22.500V43.400M22 22.500C19.200 28.500 16.600 35 15.500 42.800M26 22.500C28.800 28.500 31.400 35 32.500 42.800" stroke-width="0.9"/>' +
    '<path d="M20.700 21.500Q24 23 27.300 21.500"/>' +
    '<path d="M11 30l.6 1.600 1.600.6-1.600.6-.6 1.600-.6-1.600-1.600-.6 1.600-.6ZM37 30l.6 1.600 1.600.6-1.600.6-.6 1.600-.6-1.600-1.600-.6 1.600-.6Z" stroke-width="0.8"/>',
  traje:
    '<path d="M16.500 8.500L9 11.500Q7 12.300 7 14.500L8 41.500H40L41 14.500Q41 12.300 39 11.500L31.500 8.500"/>' +
    '<path d="M16.500 8.500L19.500 17.500 16.500 20 24 31 31.500 20 28.500 17.500 31.500 8.500"/>' +
    '<path d="M19.500 9Q24 11 28.500 9M19.500 9L22.500 13.500M28.500 9L25.500 13.500" stroke-width="0.9"/>' +
    '<path d="M23 14.300L19.500 12.400V16.200ZM25 14.300L28.500 12.400V16.200Z"/>' +
    '<g stroke-width="0.9"><circle cx="24" cy="14.300" r="1"/><circle cx="24" cy="35" r="0.9"/><circle cx="24" cy="38.500" r="0.9"/><path d="M30.500 27h5M24 41.500V31"/></g>',
  zapatilla:
    '<path d="M5 35.500C5 31.500 9 29.500 14 29.500C18 29.500 20 30.500 22.500 30.500C28 30.500 32.500 23 35.500 18C37.500 15 41 15 41.500 18.500L41 24"/>' +
    '<path d="M5 35.500C5 37.500 7 38 10 38C16 38 20.500 36.500 25.500 33.500C30 30.500 34 27 37 25.500L41 24"/>' +
    '<path d="M37.500 25.300L38 41.500H40L40.500 24.300"/>' +
    '<path d="M16 30.200l-3.200-2.400v4.600ZM16 30.200l3.200-2.400v4.600Z" stroke-width="0.9"/>',
  bola_disco:
    '<path d="M24 3v9M20.500 3h7"/>' +
    '<circle cx="24" cy="26" r="14"/>' +
    '<g stroke-width="0.8"><path d="M14.700 15.500Q24 17.500 33.300 15.500M11 20.800Q24 23.500 37 20.800M10 26Q24 29 38 26M11 31.300Q24 34 37 31.300M14.700 36.500Q24 38.500 33.300 36.500"/><path d="M24 12V40"/><ellipse cx="24" cy="26" rx="5.500" ry="14"/><ellipse cx="24" cy="26" rx="10.500" ry="14"/></g>' +
    '<path d="M40 6l.9 2.400 2.400.9-2.400.9-.9 2.400-.9-2.400-2.400-.9 2.400-.9ZM7.500 10l.6 1.600 1.600.6-1.600.6-.6 1.600-.6-1.600-1.600-.6 1.600-.6ZM42 37l.6 1.600 1.600.6-1.600.6-.6 1.600-.6-1.600-1.600-.6 1.600-.6Z" stroke-width="0.9"/>',
  pin:
    '<path d="M24 41C18 33 12 26.500 12 19a12 12 0 0 1 24 0c0 7.500-6 14-12 22Z"/><circle cx="24" cy="19" r="4.500"/>' +
    '<path d="M16 41.500Q24 45 32 41.500" stroke-width="0.9"/>',
  calendario:
    '<rect x="8" y="11" width="32" height="29" rx="3"/><path d="M8 19H40M16 7V14M32 7V14"/>' +
    '<path d="M24 34.500c-4-2.700-6-4.700-6-7a3.100 3.100 0 0 1 6-1.200 3.100 3.100 0 0 1 6 1.200c0 2.300-2 4.300-6 7Z"/>',
  // Fachada de parroquia con dos campanarios: para lucir grande (en lugar de una foto).
  parroquia:
    '<path d="M3 43h42"/>' +
    '<path d="M8 43V18h7v25M33 43V18h7v25"/><path d="M8 18q3.5-5 7 0M33 18q3.5-5 7 0"/>' +
    '<path d="M11.5 13.6V9.5M10.2 11h2.6M36.5 13.6V9.5M35.2 11h2.6" stroke-width="0.9"/>' +
    '<path d="M10 25v-2.6a1.5 1.5 0 0 1 3 0V25ZM35 25v-2.6a1.5 1.5 0 0 1 3 0V25Z" stroke-width="0.9"/>' +
    '<path d="M10.5 31h2v4h-2ZM35.5 31h2v4h-2Z" stroke-width="0.8"/>' +
    '<path d="M15 43V26l9-7 9 7v17"/><path d="M24 19v-6.5M21.6 14.6h4.8"/>' +
    '<circle cx="24" cy="26.3" r="2.4" stroke-width="0.9"/><circle cx="24" cy="26.3" r="0.8" stroke-width="0.7"/>' +
    '<path d="M15 30.2h18" stroke-width="0.7"/>' +
    '<path d="M19.5 43v-7a4.5 4.5 0 0 1 9 0v7"/><path d="M24 31.6V43" stroke-width="0.7"/>' +
    '<path d="M17.5 41h13" stroke-width="0.7"/>' +
    '<path d="M2.5 43c.8-3 4.2-3.4 5.2 0M40.3 43c1-3.4 4.4-3 5.2 0" stroke-width="0.8"/>',
  // Sombrero vaquero: copa con el pellizco al centro, cinta y el ala que sube a los lados.
  sombrero:
    '<path d="M13.5 30C13.5 22 15 15.5 18 13.6c2-1.2 4 .6 6 1.6c2-1 4-2.8 6-1.6c3 1.9 4.5 8.4 4.5 16.4"/>' +
    '<path d="M3 26.5c1.8 5 8.2 9.5 21 9.5s19.2-4.5 21-9.5c-2.4 2.3-6.4 3.8-11 4.3c-3 .3-6.4.5-10 .5s-7-.2-10-.5c-4.6-.5-8.6-2-11-4.3Z"/>' +
    '<path d="M13.8 26.4q10.2 2.6 20.4 0M13.6 28.6q10.4 2.6 20.8 0" stroke-width="0.8"/>' +
    '<path d="M24 15.2v5" stroke-width="0.8"/><path d="M33 27.4l1.6-.4" stroke-width="0.8"/>',
  // Bota vaquera con pespuntes en la caña, tacón y espuela.
  bota:
    '<path d="M14 5q6.5 2 13 0l-.6 21.5c5 1.6 10.6 2.6 13.6 3.6c3 1 4.5 3 4.5 5.4V38H23l-1.6 3.4h-5.6l-1-4.4Z"/>' +
    '<path d="M15.8 38H44.5" stroke-width="0.8"/>' +
    '<path d="M17 11.5c2 3 5.5 3 7 0M17 17.5c2 3 5.5 3 7 0M16.8 23.5c2 2.6 5.4 2.6 7 0" stroke-width="0.8"/>' +
    '<path d="M27.8 29.6c2.6 1 3.6 2.6 3 4.4" stroke-width="0.8"/>' +
    '<path d="M15.2 35.5H10"/><circle cx="7.6" cy="35.5" r="2.4"/>' +
    '<path d="M7.6 31.6v1.4M7.6 38v1.4M3.7 35.5h1.4" stroke-width="0.8"/>',
  // Paliacate doblado en triángulo, con sus puntas para anudar y el estampado de gotas.
  paliacate:
    '<path d="M7 12h34L24 40Z"/><path d="M11 14.5h26L24 35.3Z" stroke-width="0.8"/>' +
    '<path d="M7 12L3 8.5M7 12l-4.6 1.2M41 12l4-3.5M41 12l4.6 1.2"/>' +
    '<path d="M18.6 18.2c2-1 3.4.8 2.4 2.4c-1 1.3-3.2.6-2.4-2.4ZM27 18.2c2-1 3.4.8 2.4 2.4c-1 1.3-3.2.6-2.4-2.4ZM22.8 25c2-1 3.4.8 2.4 2.4c-1 1.3-3.2.6-2.4-2.4Z" stroke-width="0.8"/>' +
    '<circle cx="24" cy="18.6" r="0.7" stroke-width="0.7"/><circle cx="20" cy="25" r="0.7" stroke-width="0.7"/><circle cx="28" cy="25" r="0.7" stroke-width="0.7"/><circle cx="24" cy="31" r="0.7" stroke-width="0.7"/>',
  // Herradura con sus clavos.
  herradura:
    '<path d="M13 41V23a11 11 0 0 1 22 0v18h-5.5V23a5.5 5.5 0 0 0-11 0v18Z"/>' +
    '<path d="M12 41h7.5M28.5 41H36" stroke-width="0.9"/>' +
    '<g stroke-width="0.7"><circle cx="15.8" cy="34" r="0.8"/><circle cx="15.8" cy="27.5" r="0.8"/><circle cx="17.4" cy="19.5" r="0.8"/><circle cx="32.2" cy="34" r="0.8"/><circle cx="32.2" cy="27.5" r="0.8"/><circle cx="30.6" cy="19.5" r="0.8"/></g>' +
    '<path d="M24 9V6M20.5 9.5l-1-2.6M27.5 9.5l1-2.6" stroke-width="0.8"/>',
}

/** Nombres de Font Awesome (los del editor) → dibujo de grabado. */
const BY_ICON: Record<string, EngravedIconKey> = {
  'champagne-glasses': 'copa',
  'glass-cheers': 'copa',
  'martini-glass': 'copa',
  'martini-glass-citrus': 'copa',
  'wine-glass': 'copa',
  'wine-glass-empty': 'copa',
  'wine-bottle': 'copa',
  ring: 'anillos',
  rings: 'anillos',
  gem: 'anillos',
  'hands-holding-circle': 'anillos',
  utensils: 'plato',
  'bowl-food': 'plato',
  'plate-wheat': 'plato',
  burger: 'plato',
  'cake-candles': 'pastel',
  'birthday-cake': 'pastel',
  cake: 'pastel',
  cookie: 'pastel',
  music: 'musica',
  guitar: 'musica',
  'record-vinyl': 'musica',
  'compact-disc': 'musica',
  'disco-ball': 'musica',
  microphone: 'musica',
  church: 'iglesia',
  'place-of-worship': 'iglesia',
  cross: 'iglesia',
  'hands-praying': 'iglesia',
  camera: 'camara',
  'camera-retro': 'camara',
  images: 'camara',
  heart: 'corazon',
  'heart-pulse': 'corazon',
  'hand-holding-heart': 'corazon',
  spa: 'flor',
  leaf: 'flor',
  seedling: 'flor',
  fan: 'flor',
}

/** Palabras de la actividad → dibujo, en orden: la primera que coincide gana. */
const BY_WORD: [RegExp, EngravedIconKey][] = [
  [/anillo|civil|promesa|votos|boda/, 'anillos'],
  [/brindis|copa|coctel|cocktail|recepcion|bienvenida|champ/, 'copa'],
  [/cena|comida|banquete|buffet|plato|desayuno|brunch/, 'plato'],
  [/pastel|torta|cake/, 'pastel'],
  [/baile|vals|fiesta|musica|banda|dj|show|karaoke/, 'musica'],
  [/misa|iglesia|ceremonia|religios|templo|capilla/, 'iglesia'],
  [/foto|camara|sesion|album/, 'camara'],
  [/ramo|flor|jardin|liga/, 'flor'],
]

const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * El dibujo de un momento del itinerario: primero por su ícono, luego por las palabras de su
 * actividad y, si nada coincide, el corazón.
 */
export function engravedIcon(icon: string | undefined | null, label = ''): EngravedIconKey {
  const byIcon = icon ? BY_ICON[icon.trim().toLowerCase()] : undefined
  if (byIcon) return byIcon
  const words = plain(label)
  for (const [pattern, key] of BY_WORD) {
    if (pattern.test(words)) return key
  }
  return 'corazon'
}

/** Íconos del editor que solo entiende momentDrawing (el grabado de siempre no los cambia). */
const MOMENT_BY_ICON: Record<string, EngravedIconKey> = {
  car: 'auto',
  'car-side': 'auto',
  bus: 'auto',
  'van-shuttle': 'auto',
  'shuttle-van': 'auto',
  moon: 'luna',
  star: 'luna',
  'wand-magic-sparkles': 'luna',
  'people-pulling': 'pareja',
  'person-dress': 'pareja',
  crown: 'tiara',
  dress: 'vestido',
  tuxedo: 'traje',
  shoe: 'zapatilla',
  disco: 'bola_disco',
}

/**
 * Palabras que momentDrawing revisa antes que las del grabado: el baile, la noche, el traslado
 * y los momentos de XV (coronación, cambio de zapatilla, vestido, bola disco).
 */
const MOMENT_BY_WORD: [RegExp, EngravedIconKey][] = [
  [/baile|vals|bailar/, 'pareja'],
  [/tornaboda|fuegos|pirotecnia|despedida|luna/, 'luna'],
  [/traslado|transporte|camion|autobus|auto\b|coche|salida|llegada/, 'auto'],
  [/tiara|corona|coronacion/, 'tiara'],
  [/zapatilla/, 'zapatilla'],
  [/vestido/, 'vestido'],
  [/bola disco|discoteca/, 'bola_disco'],
]

/**
 * El dibujo de un momento con el repertorio completo (el del itinerario `sello`): además de
 * los del grabado, la pareja que baila (primer baile, vals), la luna con fuegos (tornaboda,
 * fin de la noche) y el auto (traslado). El ícono elegido gana; luego las palabras nuevas y
 * al final las del grabado. `engravedIcon` no cambia: los itinerarios en grabado se ven igual.
 */
export function momentDrawing(icon: string | undefined | null, label = ''): EngravedIconKey {
  const key = icon?.trim().toLowerCase() ?? ''
  if (key && BY_ICON[key]) return BY_ICON[key]
  if (key && MOMENT_BY_ICON[key]) return MOMENT_BY_ICON[key]
  const words = plain(label)
  for (const [pattern, drawing] of MOMENT_BY_WORD) {
    if (pattern.test(words)) return drawing
  }
  return engravedIcon(null, label)
}

/**
 * Los dibujos de una lista escrita a mano («sombrero bota paliacate»): solo los que existen,
 * sin repetir y en su orden. Sirve para los adornos de un bloque (p. ej. el accesorio de la
 * vestimenta).
 */
export function engravedKeys(words: string | string[] | null | undefined, max = 4): EngravedIconKey[] {
  const list = Array.isArray(words) ? words : (words ?? '').split(/[\s,]+/)
  const out: EngravedIconKey[] = []
  for (const w of list) {
    const key = plain(w.trim()) as EngravedIconKey
    if (key in ENGRAVED_ICONS && !out.includes(key)) out.push(key)
    if (out.length >= max) break
  }
  return out
}

/** El dibujo grande de un lugar sin foto: la parroquia para lo religioso; si no, el de su ícono o nombre. */
export function placeDrawing(kind: string | undefined | null, icon?: string | null, label = ''): EngravedIconKey {
  if (kind === 'religious') return 'parroquia'
  const key = engravedIcon(icon, label)
  return key === 'iglesia' ? 'parroquia' : key
}
