import type { ThemeManifest } from '../types'

/**
 * Tema "Cabina": papelería vintage para un save the date. Marfil liso y mucho aire, sin
 * tarjetas, barras ni adornos que caigan; un solo foco por pantalla. Los objetos (marco
 * dorado, moños de satén, óvalo plisado, alcatraces, relicario) son fotografías recortadas, con sombra
 * suave y el texto va en caligrafía fina. Tres acentos: dorado en los objetos, oliva en los
 * botones y vino en el contador (`contador`).
 *
 * Diseños propios, que cualquier tema puede usar: portada `cabina` (una tira de fotos sale
 * del marco como de una cabina y, al entrar, se arma el collage), ubicación `caligrafia`,
 * fecha `hoja` (el mes con un corazón relleno en el día), cuenta `odometro`, galería `tiras`
 * y cierre `querubines`.
 */
const theme: ThemeManifest = {
  id: 'cabina',
  label: 'Cabina vintage',
  fonts: {
    script: { family: 'Pinyon Script' },
    'script-mono': { family: 'Pinyon Script' },
    serif: { family: 'Playfair Display', weights: [400, 500, 600] },
    caps: { family: 'Playfair Display', weights: [400, 500, 600] },
    display: { family: 'Forum' },
    button: { family: 'Lato', weights: [400, 700] },
    engraved: { family: 'Forum' },
  },
  page: { color: 'bg' },
  blend: true,
  petals: false,
  buttons: 'solid',
  corners: 'none',
  texture: 'paper',
  sections: {
    'hero-envelope': {
      panel: false,
      variant: 'cabina',
      decor: {
        frame: 'marco-barroco.webp',
        bow: 'mono-marfil.webp',
        long_bow: 'mono-marfil.webp',
        oval: 'ovalo-perlas-marfil.webp',
        ribbon: 'liston-saten-marfil.webp',
        lily: 'alcatraces-crema.webp',
        locket: 'relicario-oro.webp',
      },
    },
    'music-player': { panel: false, effects: ['reveal-slide'] },
    location: { panel: false, variant: 'caligrafia', effects: ['reveal-slide'] },
    'save-the-date': {
      panel: false,
      variant: 'hoja',
      effects: ['reveal-slide'],
      decor: { bow: 'mono-marfil.webp' },
    },
    countdown: { panel: false, variant: 'odometro', effects: ['reveal-slide'] },
    gallery: { panel: false, variant: 'tiras', effects: ['reveal-slide'] },
    quote: { panel: false, variant: 'carta', effects: ['reveal-slide'] },
    closing: {
      panel: false,
      variant: 'querubines',
      effects: ['reveal-slide'],
      decor: { cherubs: 'querubines.svg' },
    },
    layer: { panel: false },
  },
}

export default theme
