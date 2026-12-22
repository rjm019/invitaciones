import type { Component } from 'vue'

type Loader = () => Promise<{ default: Component }>

/**
 * Diseños alternos de cada sección: tipo → variante (la de `variante` en la invitación o
 * la que pone el tema) → componente. Cualquier tema los puede usar, con sus colores y sus
 * letras: nacieron para Nueva York, pero el boleto, el letrero del metro o el tablero son
 * de todos. Cada uno se descarga solo si alguna sección lo pide (la invitación espera a
 * tenerlo antes de mostrarse). Una variante que no está aquí se pinta con el componente de
 * siempre (sectionRegistry), o con una piel de CSS sobre él (variants/skins.css).
 */
export const sectionVariants: Record<string, Record<string, Loader>> = {
  'hero-envelope': {
    elevador: () => import('./sections/variants/HeroElevator.vue'),
    estatua: () => import('./sections/variants/HeroStatue.vue'),
    telon: () => import('./sections/variants/HeroCurtain.vue'),
    'sobre-central': () => import('./sections/variants/HeroCenterEnvelope.vue'),
    'sobre-lacre': () => import('./sections/variants/HeroSealedEnvelope.vue'),
    'sobre-liston': () => import('./sections/variants/HeroRibbonEnvelope.vue'),
    'sobre-forro': () => import('./sections/variants/HeroLinedEnvelope.vue'),
    'papel-picado': () => import('./sections/variants/HeroPapelPicado.vue'),
    lazo: () => import('./sections/variants/HeroBow.vue'),
    'sobre-vaquero': () => import('./sections/variants/HeroRodeoEnvelope.vue'),
    flotador: () => import('./sections/variants/HeroPoolFloat.vue'),
    'sobre-alberca': () => import('./sections/variants/HeroPoolEnvelope.vue'),
  },
  'music-player': {
    vinilo: () => import('./sections/variants/MusicVinyl.vue'),
    lacre: () => import('./sections/variants/MusicSeal.vue'),
    mariachi: () => import('./sections/variants/MusicMariachi.vue'),
    movil: () => import('./sections/variants/MusicMobile.vue'),
    saxofon: () => import('./sections/variants/MusicSax.vue'),
    herradura: () => import('./sections/variants/MusicHorseshoe.vue'),
    lentes: () => import('./sections/variants/MusicGlasses.vue'),
  },
  blessing: {
    programa: () => import('./sections/variants/BlessingPlaybill.vue'),
    editorial: () => import('./sections/variants/BlessingEditorial.vue'),
    retablo: () => import('./sections/variants/BlessingRetablo.vue'),
    medallon: () => import('./sections/variants/BlessingMedallion.vue'),
    vellum: () => import('./sections/variants/BlessingVellum.vue'),
    corona: () => import('./sections/variants/BlessingCrown.vue'),
  },
  'save-the-date': {
    boleto: () => import('./sections/variants/SaveTheDateTicket.vue'),
    calendario: () => import('./sections/variants/SaveTheDateEnvelope.vue'),
    editorial: () => import('./sections/variants/SaveTheDateEditorial.vue'),
    loteria: () => import('./sections/variants/SaveTheDateLoteria.vue'),
    globos: () => import('./sections/variants/SaveTheDateBalloons.vue'),
    'tarjeta-cuenta': () => import('./sections/variants/SaveTheDateCard.vue'),
    'bola-espejos': () => import('./sections/variants/SaveTheDateDisco.vue'),
    'sobre-celeste': () => import('./sections/variants/SaveTheDateCelestial.vue'),
    toalla: () => import('./sections/variants/SaveTheDateTowel.vue'),
  },
  'photo-arch': {
    ventana: () => import('./sections/variants/PhotoTower.vue'),
    camafeo: () => import('./sections/variants/PhotoCameo.vue'),
    nicho: () => import('./sections/variants/PhotoNicho.vue'),
    retrato: () => import('./sections/variants/PhotoPortrait.vue'),
    expandir: () => import('./sections/variants/PhotoExpand.vue'),
    'marco-oro': () => import('./sections/variants/PhotoGilded.vue'),
  },
  location: {
    metro: () => import('./sections/variants/LocationMetro.vue'),
    grabado: () => import('./sections/variants/LocationEngraving.vue'),
    papeleria: () => import('./sections/variants/LocationStationery.vue'),
    placa: () => import('./sections/variants/LocationPlaque.vue'),
    caminito: () => import('./sections/variants/LocationPath.vue'),
    bolsillo: () => import('./sections/variants/LocationPocket.vue'),
    boleto: () => import('./sections/variants/LocationTicket.vue'),
    letrero: () => import('./sections/variants/LocationSignpost.vue'),
    escalerilla: () => import('./sections/variants/LocationPoolSign.vue'),
  },
  quote: {
    neon: () => import('./sections/variants/QuoteNeon.vue'),
    lamina: () => import('./sections/variants/QuoteSheet.vue'),
    picado: () => import('./sections/variants/QuotePicado.vue'),
    nube: () => import('./sections/variants/QuoteCloud.vue'),
    spa: () => import('./sections/variants/QuoteSpaSign.vue'),
  },
  itinerary: {
    avenida: () => import('./sections/variants/ItineraryAvenue.vue'),
    grabado: () => import('./sections/variants/ItineraryEngraving.vue'),
    minuto: () => import('./sections/variants/ItineraryMinute.vue'),
    sello: () => import('./sections/variants/ItinerarySeal.vue'),
    tendedero: () => import('./sections/variants/ItineraryBunting.vue'),
    ropita: () => import('./sections/variants/ItineraryClothesline.vue'),
    hilo: () => import('./sections/variants/ItineraryThread.vue'),
    constelacion: () => import('./sections/variants/ItineraryConstellation.vue'),
    reata: () => import('./sections/variants/ItineraryRope.vue'),
  },
  'dress-code': {
    vitrinas: () => import('./sections/variants/DressCodeWindows.vue'),
    muestrario: () => import('./sections/variants/DressCodeSwatches.vue'),
    editorial: () => import('./sections/variants/DressCodeEditorial.vue'),
    sarape: () => import('./sections/variants/DressCodeSarape.vue'),
    lazos: () => import('./sections/variants/DressCodeBows.vue'),
    cintas: () => import('./sections/variants/DressCodeRibbons.vue'),
    'nota-clip': () => import('./sections/variants/DressCodeClipped.vue'),
    botas: () => import('./sections/variants/DressCodeBoots.vue'),
    'traje-bano': () => import('./sections/variants/DressCodeSwim.vue'),
  },
  'no-kids': { cordon: () => import('./sections/variants/NoKidsRope.vue') },
  countdown: {
    tablero: () => import('./sections/variants/CountdownBoard.vue'),
    arco: () => import('./sections/variants/CountdownArc.vue'),
    corazon: () => import('./sections/variants/CountdownHeart.vue'),
    banda: () => import('./sections/variants/CountdownBand.vue'),
    azulejos: () => import('./sections/variants/CountdownTiles.vue'),
    cubos: () => import('./sections/variants/CountdownBlocks.vue'),
    lacres: () => import('./sections/variants/CountdownSeals.vue'),
    banderines: () => import('./sections/variants/CountdownBunting.vue'),
    pelotas: () => import('./sections/variants/CountdownBeachBalls.vue'),
  },
  'envelope-rain': {
    sobre: () => import('./sections/variants/EnvelopeRainShower.vue'),
    lamina: () => import('./sections/variants/EnvelopeRainSheet.vue'),
    'sobre-imagen': () => import('./sections/variants/EnvelopeRainPull.vue'),
  },
  gallery: {
    marcos: () => import('./sections/variants/GalleryFrames.vue'),
    carrusel: () => import('./sections/variants/GalleryCarousel.vue'),
    diapositivas: () => import('./sections/variants/GallerySlideshow.vue'),
    bastidor: () => import('./sections/variants/GalleryHoops.vue'),
    editorial: () => import('./sections/variants/GalleryEditorial.vue'),
    collage: () => import('./sections/variants/GalleryCollage.vue'),
    medallones: () => import('./sections/variants/GalleryMedallions.vue'),
    mazo: () => import('./sections/variants/GalleryDeck.vue'),
    clip: () => import('./sections/variants/GalleryClip.vue'),
    cartel: () => import('./sections/variants/GalleryPosters.vue'),
    'arco-globos': () => import('./sections/variants/GalleryPoolBalloons.vue'),
    'capas-globos': () => import('./sections/variants/GalleryPoolLayers.vue'),
  },
  hotels: {
    colgantes: () => import('./sections/variants/HotelsHangers.vue'),
    papeleria: () => import('./sections/variants/HotelsStationery.vue'),
  },
  gifts: {
    bolsas: () => import('./sections/variants/GiftsBags.vue'),
    etiqueta: () => import('./sections/variants/GiftsTags.vue'),
    sobre: () => import('./sections/variants/GiftsEnvelope.vue'),
    volteo: () => import('./sections/variants/GiftsFlip.vue'),
    pinata: () => import('./sections/variants/GiftsPinata.vue'),
    cajas: () => import('./sections/variants/GiftsBoxes.vue'),
    joyero: () => import('./sections/variants/GiftsJewelBox.vue'),
    estuche: () => import('./sections/variants/GiftsCase.vue'),
  },
  story: {
    editorial: () => import('./sections/variants/StoryEditorial.vue'),
    cronologia: () => import('./sections/variants/StoryTimeline.vue'),
  },
  rsvp: { 'tarjeta-rsvp': () => import('./sections/variants/RsvpReplyCard.vue') },
  'guest-album': { papeleria: () => import('./sections/variants/AlbumStationery.vue') },
  closing: {
    marquesina: () => import('./sections/variants/ClosingMarquee.vue'),
    bordado: () => import('./sections/variants/ClosingEmbroidery.vue'),
    lacre: () => import('./sections/variants/ClosingSeal.vue'),
    serenata: () => import('./sections/variants/ClosingSerenade.vue'),
    paseo: () => import('./sections/variants/ClosingStroll.vue'),
    liston: () => import('./sections/variants/ClosingRibbon.vue'),
    'sobre-marfil': () => import('./sections/variants/ClosingIvoryEnvelope.vue'),
    neon: () => import('./sections/variants/ClosingNeon.vue'),
    retrato: () => import('./sections/variants/ClosingPortrait.vue'),
  },
}

/**
 * Diseños que son solo una piel de CSS sobre el componente de siempre (variants/skins.css,
 * `.section--<tipo>--<variante>`): no se descargan, pero cuentan como registrados.
 */
export const skinVariants: Record<string, string[]> = {
  rsvp: ['pase', 'carpeta', 'vichy', 'deckle', 'perforado', 'pulsera'],
  dedications: ['postal', 'muro', 'exvoto', 'deseos', 'deckle', 'carta'],
  hotels: ['azulejo', 'deckle', 'perforado'],
  'no-kids': ['deckle'],
  countdown: ['deckle'],
  'envelope-rain': ['deckle', 'perforado'],
  trivia: ['tarjetas', 'papeleria', 'juego'],
  faq: ['editorial'],
  video: ['encaje'],
  'social-post': ['encaje'],
}
