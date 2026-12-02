<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import ButterflyFlight from '@/components/ui/ButterflyFlight.vue'
import CelebrationBurst from '@/components/ui/CelebrationBurst.vue'
import DemoRibbon from '@/components/ui/DemoRibbon.vue'
import FloatingDecor from '@/components/ui/FloatingDecor.vue'
import FoilConfetti from '@/components/ui/FoilConfetti.vue'
import PetalDrift from '@/components/ui/PetalDrift.vue'
import InvitationFooter from '@/components/ui/InvitationFooter.vue'
import InvitationNotices from '@/components/ui/InvitationNotices.vue'
import MiniPlayer from '@/components/ui/MiniPlayer.vue'
import PaperSheetGroup from '@/components/ui/PaperSheetGroup.vue'
import PageLoader from '@/components/ui/PageLoader.vue'
import RibbonThread from '@/components/ui/RibbonThread.vue'
import SectionShell from '@/components/ui/SectionShell.vue'
import { sectionRegistry } from '@/components/sectionRegistry'
import { READY_TIMEOUT_MS, useAssetsReady } from '@/composables/useAssetsReady'
import { spriteBaker, whenSpritesSettled } from '@/composables/useArtSprites'
import { provideCelebration } from '@/composables/useCelebration'
import { provideEvent } from '@/composables/useEvent'
import { provideMusic } from '@/composables/useMusic'
import { providePreview, type PreviewOptions } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useSectionComponents } from '@/composables/useSectionComponents'
import { useSteadyScroll } from '@/composables/useSteadyScroll'
import { createAssetResolver } from '@/services/assetService'
import { pixelSize, pixelsPerUnit, spriteKey } from '@/services/artSpriteService'
import { backgroundVars } from '@/services/backgroundService'
import { criticalImages, fontFamilies } from '@/services/preloadService'
import {
  placeOnDesktop,
  resolveSections,
  withContent,
  withEdges,
  withPanels,
} from '@/services/sectionService'
import { groupSheets } from '@/services/sheetService'
import { spotifyEmbed } from '@/services/spotifyService'
import {
  applyTheme,
  extraFonts,
  fontVars,
  googleFontsUrl,
  paletteVars,
  resolveFonts,
} from '@/services/themeService'
import { loadTheme, themeAssets } from '@/themes'
import type { ThemeManifest } from '@/themes/types'
import type { EventConfig, ResolvedSection, SectionBackground } from '@/types/event'

/**
 * Arma la invitación: tema + paleta + fuentes del layout, y cada sección en su orden.
 * No se muestra a medias: mientras cargan las fuentes y las imágenes de la portada se ve
 * la pantalla de espera, y luego aparece completa. El resto de las secciones (y Spotify)
 * se monta justo después, mientras el invitado ve el sobre.
 */
// Medidor para el celular: solo se descarga con `?medir=1` en la dirección.
const measuring = new URLSearchParams(location.search).has('medir')
const PerfMeter = measuring ? defineAsyncComponent(() => import('@/components/ui/PerfMeter.vue')) : null

const props = defineProps<{
  event: EventConfig
  /** Solo en el editor del gestor: sobre abierto o cerrado, y sin sonido. */
  preview?: PreviewOptions
}>()
providePreview(() => props.preview)

const theme = shallowRef<ThemeManifest | null>(null)
const themeMissing = shallowRef(false)
let revert: (() => void) | null = null

const resolveAsset = computed(() =>
  createAssetResolver(props.event.assets, themeAssets(props.event.theme)),
)
provideEvent({
  event: computed(() => props.event),
  resolveAsset,
  // perezosa: `sections` se arma más abajo
  sections: computed<ResolvedSection[]>(() => sections.value),
})
// Una sola canción para toda la invitación (la inicia el sobre; la controlan los reproductores).
// Con la música en Spotify suena la playlist, en la sección de playlist o, si no hay, en la
// del reproductor.
// En la vista previa del gestor la canción no suena sola (el audio se crea en silencio).
const mutedAudio = () => Object.assign(new Audio(), { muted: true })
const music = provideMusic(
  () => resolveAsset.value(props.event.music.audio_url),
  props.preview?.muted ? mutedAudio : undefined,
  {
    uri: () =>
      props.event.music.source === 'spotify'
        ? (spotifyEmbed(props.event.music.spotify_url)?.uri ?? null)
        : null,
    host: () =>
      props.event.sections.some((s) => s.type === 'spotify' && s.visible !== false)
        ? 'spotify'
        : 'music-player',
  },
  () => (props.event.music.source === 'spotify' ? 0 : (props.event.music.start ?? 0)),
)
// Al cambiar de canción, Spotify mueve su lista y arrastraría la página hasta el
// reproductor: la vista se queda donde el invitado la tiene.
useSteadyScroll((hold) => music.onTrackChange(hold))

// Estrellitas al abrir el sobre; pétalos y confeti al confirmar (nada con "menos movimiento").
const reduced = useReducedMotion()
provideCelebration(() => reduced.value)

const isDev = import.meta.env.DEV

// Solo se acomodan las secciones que se pintan (en producción se saltan las que aún no
// existen) y que tienen algo que mostrar (playlist con enlace, clima antes del evento).
// Los fondos de los paneles se turnan sobre esa lista final: nunca dos iguales seguidos.
// Las franjas de las secciones difuminadas toman su orilla (sección → página → tema).
const sections = computed(() =>
  theme.value
    ? placeOnDesktop(
        withEdges(
          withPanels(
            withContent(
              resolveSections(props.event, theme.value, resolveAsset.value),
              props.event,
              Date.now(),
            ).filter((s) => sectionRegistry[s.type] || isDev),
            theme.value.panels,
          ),
          props.event.page?.edge,
          theme.value.edges,
        ),
      )
    : [],
)
// El papel de la página: el del tema, o el que trae la invitación.
// `image: ''` (fondo `ninguna`) quita el papel del tema y deja solo el color.
const page = computed<SectionBackground | undefined>(() => {
  const own = props.event.page?.image
  if (own === '') return { ...theme.value?.page, image: undefined }
  return own ? { ...theme.value?.page, image: own } : theme.value?.page
})
const pageStyle = computed(() => {
  const vars: Record<string, string> = backgroundVars(page.value, resolveAsset.value, '--page')
  // Papel en mosaico (opción de la invitación): se repite a ese ancho en vez de estirarse.
  const tile = props.event.page?.background_tile
  if (tile) {
    vars['--page-tile'] = `${tile}px auto`
    vars['--page-tile-repeat'] = 'repeat'
  }
  // La ramita de flores (adorno): la de la media de la invitación; `none` la quita por CSS.
  const sprig = props.event.page?.sprig
  if (sprig && sprig !== 'none') {
    const url = resolveAsset.value(sprig)
    if (url) vars['--sprig-image'] = `url("${url.replace(/"/g, '%22')}")`
  }
  return vars
})
// Las mariposas que flotan y cruzan (o el confeti): del tema, salvo que la invitación las apague.
const decorOn = computed(() => props.event.page?.decor !== false)
// El confeti: el del tema, o el que la invitación enciende o apaga en su página.
const confettiOn = computed(() => props.event.page?.confetti ?? !!theme.value?.confetti)
// Pétalos sutiles que caen por toda la invitación (solo si la página los enciende).
// La invitación manda; sin elección, lo que ponga el tema.
const petals = computed(() => props.event.page?.petals ?? theme.value?.petals)
const petalsOn = computed(() => !!petals.value)
const petalShape = computed(() => (petals.value === 'stars' ? 'stars' : 'petals'))
const starImages = computed(() =>
  (theme.value?.fallingStars ?? []).flatMap((file) => resolveAsset.value(file) ?? []),
)
/**
 * Detalles de diseño de toda la invitación (lo que elige la página o, si no, lo del tema),
 * como data-* en .invitation: el estilo de los botones (effects/buttons.css), los títulos
 * con brillo de metal y las esquinas de los paneles (effects/options.css).
 */
const designAttrs = computed(() => {
  const p = props.event.page
  const buttons = p?.buttons ?? theme.value?.buttons
  const corners = p?.corners ?? theme.value?.corners
  const texture = p?.texture ?? theme.value?.texture
  const silhouette = p?.silhouette ?? theme.value?.silhouette
  const fillet = p?.fillet ?? theme.value?.fillet
  const card = p?.card ?? theme.value?.card
  const pattern = p?.pattern ?? theme.value?.pattern
  return {
    'data-buttons': buttons || undefined,
    'data-metal': (p?.metal ?? theme.value?.metallic) ? '' : undefined,
    'data-corners': corners && corners !== 'none' ? corners : undefined,
    'data-texture': texture && texture !== 'none' ? texture : undefined,
    'data-silhouette': silhouette && silhouette !== 'none' ? silhouette : undefined,
    'data-fillet': fillet && fillet !== 'none' ? fillet : undefined,
    'data-card': card && card !== 'none' ? card : undefined,
    'data-pattern': pattern && pattern !== 'none' ? pattern : undefined,
    'data-straight': p?.straight ? '' : undefined,
    'data-sprig': p?.sprig === 'none' ? 'none' : undefined,
    'data-relief': (p?.relief ?? theme.value?.relief) ? '' : undefined,
  }
})
const fonts = computed(() =>
  theme.value ? resolveFonts(theme.value.fonts, props.event.fonts) : null,
)

// El diseño de cada sección: el de siempre o el alterno que pide (se descarga aparte).
const { ready: designsReady, componentFor } = useSectionComponents(() => sections.value)

// Lista cuando cargaron el papel, la portada, las fuentes y los diseños de las secciones
// (o pasó el tiempo máximo).
const assetsReady = useAssetsReady(() =>
  theme.value && fonts.value
    ? {
        images: criticalImages(sections.value[0], [
          resolveAsset.value(page.value?.image),
          resolveAsset.value(sections.value[0]?.background?.image),
        ]),
        fonts: fontFamilies(fonts.value),
      }
    : null,
)
// Las estampas de la guirnalda de la portada también se esperan, con el mismo tope de tiempo. Se
// empieza a esperar cuando lo demás está listo: para entonces la portada ya pidió las suyas.
const spritesReady = ref(false)
let spritesTimer: ReturnType<typeof setTimeout> | undefined
const stopSprites = watch(
  () => assetsReady.value && designsReady.value,
  async (both) => {
    if (!both || spritesTimer) return
    spritesTimer = setTimeout(() => (spritesReady.value = true), READY_TIMEOUT_MS)
    await nextTick()
    await whenSpritesSettled()
    spritesReady.value = true
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  stopSprites()
  clearTimeout(spritesTimer)
})
const ready = computed(() => assetsReady.value && designsReady.value && spritesReady.value)
// Ya visible la portada, en el siguiente cuadro se monta todo lo demás.
const complete = shallowRef(false)
watch(ready, (isReady) => {
  if (isReady) requestAnimationFrame(() => (complete.value = true))
})
const shown = computed(() => (complete.value ? sections.value : sections.value.slice(0, 1)))
// Tramos: pliegos con sus secciones seguidas, o secciones sueltas (sin pliegos, una por tramo).
// Hilo conductor: un listón por toda la rejilla (page.thread = 'ribbon'), ya con la invitación completa.
const threadOn = computed(() => complete.value && props.event.page?.thread === 'ribbon')
const heroInitials = computed(() => sections.value.find((s) => s.type === 'hero')?.initials)
const runs = computed(() => groupSheets(shown.value, props.event.page?.sheets))

// Papel de acuarela (textura=acuarela): la loseta de grano (tres feTurbulence) se pinta una vez, en
// la misma cola de estampas y ya con la portada a la vista, y entra por `--texture-baked`; mientras
// no esté (o si falla) los paneles usan el SVG de siempre (effects/options.css).
const TEXTURE_TILE = 320
const textureKey = ref('')
watch(
  () => complete.value && designAttrs.value['data-texture'] === 'watercolor',
  async (on, _old, onCleanup) => {
    textureKey.value = ''
    if (!on) return
    let stale = false
    let release = () => {}
    onCleanup(() => {
      stale = true
      release()
    })
    const svg = (await import('@/effects/assets/textura-acuarela.svg?raw')).default
    if (stale) return
    const perUnit = pixelsPerUnit(TEXTURE_TILE, TEXTURE_TILE, globalThis.devicePixelRatio ?? 1)
    const key = spriteKey('texture', 'watercolor', '', perUnit)
    const { width, height } = pixelSize(TEXTURE_TILE, TEXTURE_TILE, perUnit)
    const baker = spriteBaker()
    baker.claim(key, () => ({ svg, width, height }))
    release = baker.use(key)
    textureKey.value = key
  },
  { immediate: true },
)
const textureStyle = computed(() => {
  const state = textureKey.value ? spriteBaker().stateOf(textureKey.value) : undefined
  return state?.status === 'ready' && state.url ? { '--texture-baked': `url("${state.url}")` } : undefined
})

watch(
  () => props.event.theme,
  async (id) => {
    const manifest = await loadTheme(id)
    themeMissing.value = manifest === null
    theme.value = manifest
  },
  { immediate: true },
)

// Paleta y fuentes de la invitación sobre los tokens del tema.
watch(
  [theme, () => props.event.palette, () => props.event.fonts, () => props.event.extra_fonts],
  () => {
    revert?.()
    if (!theme.value || !fonts.value) return
    revert = applyTheme(
      document.documentElement,
      theme.value.id,
      { ...paletteVars(props.event.palette), ...fontVars(fonts.value) },
      // Las fuentes de la invitación y las que eligió para algún texto, en una sola hoja.
      googleFontsUrl([...Object.values(fonts.value), ...extraFonts(props.event.extra_fonts)]),
    )
  },
  { immediate: true },
)
onBeforeUnmount(() => revert?.())
</script>

<template>
  <p v-if="themeMissing" class="invitation-error">El tema «{{ event.theme }}» no existe.</p>
  <template v-else>
    <Transition name="invitation-loader">
      <PageLoader v-if="!ready" class="invitation__loader" />
    </Transition>
    <div class="invitation" :class="{ 'is-ready': ready }" :style="[pageStyle, textureStyle]" v-bind="designAttrs">
      <div class="invitation__paper" aria-hidden="true" />
      <FloatingDecor
        v-if="complete && decorOn && theme?.floating?.length"
        :items="theme.floating"
      />
      <ButterflyFlight
        v-if="complete && decorOn && theme?.flights?.length"
        :items="theme.flights"
      />
      <FoilConfetti
        v-if="complete && decorOn && confettiOn"
        :count="theme?.confetti?.count"
        :seed="event.slug"
      />
      <PetalDrift
        v-if="complete && decorOn && petalsOn && !reduced"
        :seed="event.slug"
        :shape="petalShape"
        :images="starImages"
      />
      <main class="invitation__grid" :class="{ 'invitation__grid--thread': threadOn }">
        <RibbonThread v-if="threadOn" :initials="heroInitials" />
        <template v-for="(run, r) in runs" :key="run.sections[0].id">
          <PaperSheetGroup v-if="run.sheet" :sheet="run.sheet" :sections="run.sections" :order="r">
            <template #default="{ section }">
              <SectionShell :section="section" :class="`invitation__slot--${section.slot}`">
                <component :is="componentFor(section)" v-if="componentFor(section)" :section="section" />
                <p v-else class="invitation__pending">Sección «{{ section.type }}» en construcción</p>
              </SectionShell>
            </template>
          </PaperSheetGroup>
          <SectionShell v-else :section="run.sections[0]" :class="`invitation__slot--${run.sections[0].slot}`">
            <component :is="componentFor(run.sections[0])" v-if="componentFor(run.sections[0])" :section="run.sections[0]" />
            <p v-else class="invitation__pending">Sección «{{ run.sections[0].type }}» en construcción</p>
          </SectionShell>
        </template>
      </main>
      <InvitationNotices v-if="ready && !preview" />
      <InvitationFooter v-if="complete" />
      <component :is="PerfMeter" v-if="PerfMeter && ready" />
      <template v-if="complete">
        <MiniPlayer />
        <CelebrationBurst />
        <!-- Las muestras de la landing invitan a cotizar (en el gestor no estorba). -->
        <DemoRibbon v-if="event.demo && !preview" />
      </template>
    </div>
  </template>
</template>

<style scoped>
/*
 * Celular primero: una sola columna de paneles. En pantallas grandes (≥ 64rem, laptop o
 * tablet acostada) la página se vuelve horizontal: las secciones "half" van en pares.
 * Entre panel y panel, y a las orillas, siempre el mismo espacio (--section-gap).
 */
.invitation {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  color: var(--color-text);
  font-family: var(--font-serif);
  background-color: var(--page-bg-color, var(--color-bg));
  /* Oculta hasta que la portada esté completa (ver useAssetsReady). */
  opacity: 0;
}
.invitation.is-ready {
  opacity: 1;
  transition: opacity calc(0.45s * var(--motion-scale)) ease-out;
}
/* La pantalla de espera encima, y se desvanece cuando aparece la invitación. */
.invitation__loader {
  position: fixed;
  inset: 0;
  z-index: 50;
}
.invitation-loader-leave-active {
  transition: opacity calc(0.45s * var(--motion-scale)) ease-out;
}
.invitation-loader-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .invitation.is-ready,
  .invitation-loader-leave-active {
    transition: none;
  }
}
/* El papel se queda quieto detrás de todo: sin costuras de mosaico a ningún ancho. */
.invitation__paper {
  position: fixed;
  inset: 0 0 auto;
  height: 100vh;
  height: 100lvh;
  z-index: -1;
  background-image: var(--page-bg-image, none);
  background-size: var(--page-tile, cover);
  background-repeat: var(--page-tile-repeat, no-repeat);
  background-position: center top;
  pointer-events: none;
}
.invitation__grid--thread {
  position: relative;
}
/* Una franja difuminada hasta arriba (la portada de vichy de `rodeo`) llega al borde de la
   pantalla: sin el espacio de arriba ni la forma de su orilla superior. */
.invitation__grid > .section--blend.section--has-bg:first-of-type {
  margin-top: calc(-1 * var(--section-gap));
  --blend-top: linear-gradient(#000 0 0);
}
.invitation__grid {
  display: grid;
  gap: var(--section-gap);
  padding: var(--section-gap);
  overflow-x: clip;
}
@media (min-width: 64rem) {
  .invitation__grid {
    --section-gap: var(--space-3);
    --section-padding-block: var(--space-5);
    --section-padding-inline: var(--space-3);
    grid-template-columns: repeat(2, minmax(0, 1fr));
    max-width: calc(var(--page-max-width) + 2 * var(--section-gap));
    margin-inline: auto;
  }
  .invitation__slot--full {
    grid-column: 1 / -1;
    --section-content-width: var(--page-max-width);
  }
}
.invitation__pending {
  margin: 0;
  padding: var(--space-3);
  border: 1px dashed var(--color-primary);
  text-align: center;
  font-family: system-ui, sans-serif;
  font-size: 0.85rem;
  opacity: 0.6;
}
.invitation-error {
  padding: var(--space-4);
  text-align: center;
}
</style>
