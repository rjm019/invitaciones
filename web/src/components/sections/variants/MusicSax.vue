<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import FxText from '@/components/ui/FxText.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { useMusic } from '@/composables/useMusic'
import { vReveal } from '@/directives/reveal'
import { formatTime } from '@/services/audioService'
import { decorOr } from '@/services/decorService'
import { spotifyEmbed as spotifyEmbedFor } from '@/services/spotifyService'
import type { ResolvedSection } from '@/types/event'

/**
 * Música en talón de boleto ("saxofon"): un talón de papel (`paper-card`: con `tarjeta=perforado`
 * lleva sus perforaciones y su filete) con una línea de corte punteada; de un lado asoma el saxofón
 * dorado (ranura `saxofon`, `imagen_saxofon`; sin ella, `saxofon.webp` de la media o de los adornos
 * compartidos, y si no existe el talón queda centrado, sin hueco). El botón ES el lacre de oro con el
 * signo de reproducir o pausar (ranuras `lacre_play` y `lacre_pausa`: una foto para cada estado). Debajo, el avance con sus tiempos y atrás/adelante de 10 s.
 * Es la misma canción que inicia el sobre (el mini-reproductor la sigue entre secciones). Con la
 * música en Spotify, su reproductor está presente (es el que suena) pero no se ve; en su lugar, un
 * enlace fino a la lista. Quieto aparte del avance (transform) y sus efectos: `lacre_estampado` (el
 * lacre cae y rebota) y `destello` (reflejo sobre el lacre en foto). Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const music = useMusic()

const state = computed(() => music?.state.value)
const available = computed(() => !!state.value?.available)
const playing = computed(() => !!state.value?.playing)
const title = computed(() => props.section.title ?? 'Nuestra canción')
const progress = computed(() =>
  state.value?.duration ? Math.min(1, state.value.current / state.value.duration) : 0,
)
const sax = computed(() =>
  decorOr(props.section.decor, 'saxophone', resolveAsset.value('saxofon.webp')),
)

const sealImage = computed(() =>
  decorOr(props.section.decor, playing.value ? 'seal_pause' : 'seal_play', null),
)
const has = (effect: string) => props.section.effects.includes(effect)
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })
// La foto del otro estado se pide desde el principio: al tocar no parpadea.
onMounted(() => {
  for (const slot of ['seal_play', 'seal_pause']) {
    const src = decorOr(props.section.decor, slot, null)
    if (src) new Image().src = src
  }
})

const root = ref<HTMLElement | null>(null)
const inView = useInView(root, { once: false, threshold: 0, rootMargin: '0px' })
watch(inView, (v) => music && (music.playerInView.value = v), { immediate: true })

const hostsSpotify = computed(() => music?.spotifyHost() === 'music-player')
// La lista en Spotify (si la hay y no tiene su propia sección): un enlace, no la caja.
const spotifyLink = computed(() => {
  const hasPlaylist = event.value.sections.some((s) => s.type === 'spotify' && s.visible !== false)
  return !hasPlaylist && spotifyEmbedFor(event.value.music.spotify_url)
    ? event.value.music.spotify_url
    : null
})
const spotifyHost = ref<HTMLElement | null>(null)
onMounted(() => {
  if (hostsSpotify.value && spotifyHost.value) music?.attachSpotify(spotifyHost.value, 152)
})
</script>

<template>
  <div ref="root" class="mx" :class="{ 'is-playing': playing, 'is-off': !available, 'has-sax': !!sax }">
    <div class="mx__frame">
      <div class="mx__ticket paper-card">
        <span v-if="sax" class="mx__tear" aria-hidden="true" />
        <div class="mx__body">
          <h2 class="mx__title" data-text="title"><FxText :text="title" :effects="section.effects" /></h2>

          <button
            type="button"
            class="mx__seal"
            :disabled="!available"
            :aria-label="playing ? 'Pausar la música' : 'Reproducir la música'"
            :aria-pressed="playing"
            @click="music?.toggle()"
          >
            <span v-reveal="has('seal-stamp')" class="mx__press" data-fx-stamp>
              <WaxSeal
                tone="gold"
                size="100%"
                seed="saxofon"
                :icon="playing ? 'pause' : 'play'"
                :image="sealImage"
              />
              <span v-if="sealImage && has('metal-glint')" class="fx-glint" :style="glint(sealImage)" />
            </span>
          </button>

          <p class="mx__state" aria-live="polite">{{ playing ? 'Sonando' : 'Toca el sello para escuchar' }}</p>

          <div class="mx__progress">
            <span class="mx__track" aria-hidden="true">
              <span class="mx__fill" :style="{ transform: `scaleX(${progress})` }" />
            </span>
            <button
              type="button"
              class="mx__skip mx__skip--back"
              :disabled="!available"
              aria-label="Regresar 10 segundos"
              @click="music?.skip(-10)"
            >
              − 10
            </button>
            <span class="mx__time">{{ formatTime(state?.current ?? 0) }} · {{ formatTime(state?.duration ?? 0) }}</span>
            <button
              type="button"
              class="mx__skip mx__skip--next"
              :disabled="!available"
              aria-label="Adelantar 10 segundos"
              @click="music?.skip(10)"
            >
              + 10
            </button>
          </div>

          <p v-if="state?.error" class="mx__error" role="status">{{ state.error }}</p>

          <a v-if="spotifyLink" :href="spotifyLink" class="mx__link" target="_blank" rel="noopener">
            Escuchar la lista completa
          </a>
        </div>
      </div>
    </div>
    <img v-if="sax" :src="sax" alt="" class="mx__sax" draggable="false" loading="lazy" decoding="async" />
    <div v-if="hostsSpotify" ref="spotifyHost" class="mx__spotify-host" aria-hidden="true" />
  </div>
</template>

<style scoped>
.mx {
  container-type: inline-size;
  position: relative;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 0.9rem;
  text-align: center;
}
.mx__frame {
  /* la máscara del boleto recorta la sombra de afuera: va en este envoltorio */
  filter: drop-shadow(0 1px 1px rgb(20 0 4 / 0.22)) drop-shadow(0 14px 18px rgb(20 0 4 / 0.34));
}
.mx__ticket {
  --_stub: 0rem;
  display: grid;
  padding: 1.9rem 1.3rem 1.8rem;
  color: var(--color-text);
  background: var(--color-paper, var(--color-surface));
}
.has-sax .mx__ticket {
  --_stub: 29cqi;
  padding-left: calc(var(--_stub) + 0.8rem);
}
/* La línea de corte del talón. */
.mx__tear {
  position: absolute;
  top: 1.3rem;
  bottom: 1.3rem;
  left: var(--_stub);
  border-left: 2px dotted color-mix(in srgb, var(--color-oro, var(--color-accent)) 75%, transparent);
}
.mx__body {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  min-width: 0;
}
.mx__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.78rem * var(--t-title-size, 1));
  line-height: 1.6;
  letter-spacing: 0.28em;
  text-indent: 0.28em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
.mx__seal {
  display: block;
  width: 5.2rem;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  cursor: pointer;
}
.mx__press {
  position: relative;
  display: block;
}
.mx__press :deep(.seal) {
  display: block;
  width: 100%;
}
.mx__seal:disabled {
  cursor: default;
  opacity: 0.7;
}
.mx__seal:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: 5px;
}
.mx__state {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 0.95rem;
  line-height: 1.35;
  color: color-mix(in srgb, var(--color-text) 78%, transparent);
}
.mx__progress {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.35rem 0.5rem;
  width: 100%;
  max-width: 15rem;
}
.mx__track {
  grid-column: 1 / -1;
  position: relative;
  height: 1px;
  background: color-mix(in srgb, var(--color-text) 25%, transparent);
  overflow: hidden;
}
.mx__fill {
  position: absolute;
  inset: 0;
  background: var(--color-oro, var(--color-accent));
  transform-origin: 0 50%;
}
.mx__time,
.mx__skip {
  font-family: var(--font-caps);
  font-size: 0.74rem;
  letter-spacing: 0.1em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: color-mix(in srgb, var(--color-text) 72%, transparent);
}
.mx__skip {
  padding: 0.35rem 0.15rem;
  border: 0;
  background: none;
  cursor: pointer;
}
.mx__skip:focus-visible {
  outline: 1px solid currentColor;
}
.mx__error {
  margin: 0;
  font-size: var(--text-small);
}
.mx__link {
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 0.95rem;
  color: var(--color-text);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
  text-decoration-color: color-mix(in srgb, var(--color-text) 40%, transparent);
}
.mx__link:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: 3px;
}
/* El saxofón, quieto, sobresale por arriba y por abajo del talón. */
.mx__sax {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -4cqi;
  width: 40cqi;
  height: 100%;
  object-fit: contain;
  transform: rotate(calc(-6deg * var(--tilt-scale, 1)));
  filter: drop-shadow(0 8px 8px rgb(20 0 4 / 0.35));
  pointer-events: none;
}
/* El reproductor de Spotify suena, pero no se ve (sigue en la página con su tamaño). */
.mx__spotify-host {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 300px;
  height: 152px;
  opacity: 0;
  pointer-events: none;
  clip-path: inset(50%);
}
</style>
