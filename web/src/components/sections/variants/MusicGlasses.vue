<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { useMusic } from '@/composables/useMusic'
import { formatTime } from '@/services/audioService'
import { spotifyEmbed as spotifyEmbedFor } from '@/services/spotifyService'
import type { ResolvedSection } from '@/types/event'

/**
 * Música de lentes de corazón (`lentes`): unos lentes grandes de corazón y debajo del puente el
 * botón de play. Al sonar, los lentes brincan al ritmo; en pausa quedan quietos. Luego el
 * título, la canción y la barra de avance. Con la música en Spotify el reproductor está
 * presente pero no se ve, y en su lugar hay un enlace. Sirve en cualquier tema.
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
const glasses = computed(() => resolveAsset.value('lentes-corazon.svg'))

const root = ref<HTMLElement | null>(null)
const inView = useInView(root, { once: false, threshold: 0, rootMargin: '0px' })
watch(inView, (v) => music && (music.playerInView.value = v), { immediate: true })

const hostsSpotify = computed(() => music?.spotifyHost() === 'music-player')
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
  <div ref="root" class="ml" :class="{ 'is-playing': playing, 'is-off': !available }">
    <img v-if="glasses" :src="glasses" alt="" class="ml__glasses" />
    <button
      type="button"
      class="ml__play inv-btn"
      :disabled="!available"
      :aria-label="playing ? 'Pausar' : 'Reproducir'"
      :aria-pressed="playing"
      @click="music?.toggle()"
    >
      <AppIcon :name="playing ? 'pause' : 'play'" />
    </button>

    <h2 class="ml__title" data-text="title">{{ title }}</h2>
    <p v-if="section.text" class="ml__song" data-text="text">{{ section.text }}</p>
    <p v-if="available" class="ml__state" aria-live="polite">
      {{ playing ? 'Sonando' : 'Toca el botón para escuchar' }}
    </p>

    <div class="ml__progress">
      <span class="ml__time">{{ formatTime(state?.current ?? 0) }}</span>
      <span class="ml__track" aria-hidden="true">
        <span class="ml__fill" :style="{ transform: `scaleX(${progress})` }" />
      </span>
      <span class="ml__time">{{ formatTime(state?.duration ?? 0) }}</span>
    </div>

    <p v-if="state?.error" class="ml__error" role="status">{{ state.error }}</p>
    <a v-if="spotifyLink" :href="spotifyLink" class="ml__link" target="_blank" rel="noopener">
      {{ spotifyLink.includes('/track/') ? 'Escuchar en Spotify' : 'Escuchar la lista completa' }}
    </a>
    <div v-if="hostsSpotify" ref="spotifyHost" class="ml__spotify-host" aria-hidden="true" />
  </div>
</template>

<style scoped>
.ml {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.ml__glasses {
  width: min(78%, 17rem);
  height: auto;
}
.ml.is-playing .ml__glasses {
  animation: ml-bounce calc(0.55s * var(--motion-scale)) ease-in-out infinite alternate;
}
.ml__play {
  background: var(--btn-bg, var(--button-gradient));
  color: var(--t-button-color, var(--btn-color, var(--color-on-button)));
  font-family: var(--t-button-font, var(--font-button));
  font-weight: 700;
  text-decoration: none;
  border: var(--btn-border, 0);
  border-radius: var(--btn-radius, 999px);
  box-shadow: var(--btn-shadow, none);
  display: grid;
  place-items: center;
  width: 3.6rem;
  height: 3.6rem;
  margin-top: -0.6rem;
  padding: 0;
  border-radius: 50%;
  font-size: 1.2rem;
  cursor: pointer;
}
.ml__play:disabled {
  opacity: 0.5;
}
.ml__title {
  margin: 0.9rem 0 0;
}
.ml__song {
  margin: 0.2rem 0 0;
  color: var(--t-text-color, var(--color-text));
  font-size: calc(1rem * var(--t-text-size, 1));
}
.ml__state {
  margin: 0.4rem 0 0;
  font-size: 0.75rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-primary-strong);
}
.ml__progress {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: min(100%, 16rem);
  margin-top: 0.8rem;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
.ml__track {
  flex: 1;
  height: 0.45rem;
  overflow: hidden;
  border-radius: 999px;
  background: var(--color-primary-soft);
}
.ml__fill {
  display: block;
  height: 100%;
  transform-origin: 0 50%;
  background: var(--color-primary);
}
.ml__link {
  margin-top: 0.8rem;
  color: var(--color-primary-strong);
}
.ml__spotify-host {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
}
@keyframes ml-bounce {
  to {
    translate: 0 -0.5rem;
    rotate: 3deg;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ml.is-playing .ml__glasses {
    animation: none;
  }
}
</style>
