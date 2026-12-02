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
 * Música de herradura (`herradura`): el reproductor es una herradura grande con un moño en la
 * punta; en medio, el botón de play/pausa. Al sonar, la herradura se mece como colgada de un
 * clavo y su moño late; en pausa queda quieta. Debajo, el título y el texto de la canción, un
 * renglón de estado y la barra de avance. Es la misma canción que inicia la portada. Con la
 * música en Spotify el reproductor está presente pero no se ve, y en su lugar hay un enlace.
 * Solo transform y opacity; con "menos movimiento" no hay balanceo. Sirve en cualquier tema.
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
const shoe = computed(() => resolveAsset.value('herradura-rosa.svg'))
const bow = computed(() => resolveAsset.value('lazo-rosa.svg'))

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
  <div ref="root" class="mh" :class="{ 'is-playing': playing, 'is-off': !available }">
    <div class="mh__stage">
      <div class="mh__swing">
        <img v-if="shoe" :src="shoe" alt="" class="mh__shoe" />
        <img v-if="bow" :src="bow" alt="" class="mh__bow" />
        <button
          type="button"
          class="mh__play"
          :disabled="!available"
          :aria-label="playing ? 'Pausar' : 'Reproducir'"
          :aria-pressed="playing"
          @click="music?.toggle()"
        >
          <AppIcon :name="playing ? 'pause' : 'play'" />
        </button>
      </div>
    </div>

    <h2 class="mh__title" data-text="title">{{ title }}</h2>
    <p v-if="section.text" class="mh__song" data-text="text">{{ section.text }}</p>
    <p v-if="available" class="mh__state" aria-live="polite">
      {{ playing ? 'Sonando' : 'Toca la herradura para escuchar' }}
    </p>

    <div class="mh__progress">
      <span class="mh__time">{{ formatTime(state?.current ?? 0) }}</span>
      <span class="mh__track" aria-hidden="true">
        <span class="mh__fill" :style="{ transform: `scaleX(${progress})` }" />
      </span>
      <span class="mh__time">{{ formatTime(state?.duration ?? 0) }}</span>
    </div>

    <p v-if="state?.error" class="mh__error" role="status">{{ state.error }}</p>
    <a v-if="spotifyLink" :href="spotifyLink" class="mh__link" target="_blank" rel="noopener">
      {{ spotifyLink.includes('/track/') ? 'Escuchar en Spotify' : 'Escuchar la lista completa' }}
    </a>
    <div v-if="hostsSpotify" ref="spotifyHost" class="mh__spotify-host" aria-hidden="true" />
  </div>
</template>

<style scoped>
.mh {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  text-align: center;
}
.mh__stage {
  display: grid;
  place-items: center;
  width: min(62cqi, 15rem);
}
.mh__swing {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  transform-origin: 50% 0;
}
.mh.is-playing .mh__swing {
  animation: mh-swing calc(3.2s * var(--motion-scale)) ease-in-out infinite;
}
.mh__shoe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  rotate: 180deg;
}
.mh__bow {
  position: absolute;
  left: 50%;
  top: -6%;
  width: 36%;
  translate: -50% 0;
}
.mh.is-playing .mh__bow {
  animation: mh-beat calc(1.2s * var(--motion-scale)) ease-in-out infinite;
}
.mh__play {
  position: absolute;
  left: 50%;
  top: 48%;
  display: grid;
  place-items: center;
  width: 28%;
  aspect-ratio: 1;
  translate: -50% -50%;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--color-primary);
  color: var(--color-on-button, #fff);
  box-shadow: 0 0.3rem 0.7rem color-mix(in srgb, var(--color-primary-strong) 35%, transparent);
  font-size: 1.4rem;
  cursor: pointer;
}
.mh__play:disabled {
  opacity: 0.5;
  cursor: default;
}
.mh__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2rem, 10cqi, 3rem) * var(--t-title-size, 1));
  line-height: 1.05;
  color: var(--t-title-color, var(--color-primary-strong));
}
.mh__song {
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(1.1rem * var(--t-text-size, 1));
  color: var(--t-text-color, var(--color-text));
}
.mh__state,
.mh__time {
  margin: 0;
  font-family: var(--font-button, var(--font-serif));
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  color: var(--color-text);
  opacity: 0.8;
}
.mh__progress {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: min(100cqi, 20rem);
}
.mh__track {
  position: relative;
  flex: 1;
  height: 0.3rem;
  overflow: hidden;
  border-radius: 99px;
  background: color-mix(in srgb, var(--color-primary) 25%, transparent);
}
.mh__fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--color-primary-strong);
  transform-origin: left;
}
.mh__link,
.mh__error {
  font-family: var(--font-button, var(--font-serif));
  font-size: 0.9rem;
  color: var(--color-primary-strong);
}
.mh__spotify-host {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
}
@keyframes mh-swing {
  0%,
  100% {
    transform: rotate(-4deg);
  }
  50% {
    transform: rotate(4deg);
  }
}
@keyframes mh-beat {
  50% {
    transform: scale(1.1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .mh.is-playing .mh__swing,
  .mh.is-playing .mh__bow {
    animation: none;
  }
}
</style>
