<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import type { ResolvedSection } from '@/types/event'

/**
 * Ubicación en bolsillo ("bolsillo"): un bolsillo de sobre (el frente con su corte en V) del
 * que sale la tarjeta de papel de barba (`paper-deckle`) al entrar a la vista: la foto del
 * salón, el rótulo en versalitas (`titulo`: «La celebración será en»), el nombre del lugar en
 * serif grande, su dirección y el botón de contorno «Cómo llegar» (`boton`) al mapa. Cuando
 * la tarjeta ya salió, el bolsillo baja y se desvanece. El lugar es el primero de los de la
 * sección (o de la invitación) o, si no hay, el salón del evento (`salon_nombre_visible`,
 * `salon_ciudad`, `salon_direccion`, `salon_maps`, `salon_foto`). Solo transform y opacity;
 * con "menos movimiento" la tarjeta ya está afuera y no hay bolsillo. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()

const root = ref<HTMLElement | null>(null)
const shown = useInView(root, { threshold: 0.4 })

const label = computed(() => props.section.title ?? 'La celebración será en')
const button = computed(() => props.section.button ?? 'Cómo llegar')

const place = computed(() => {
  const own = (props.section.places ?? event.value.locations)[0]
  if (own) {
    // sin foto propia, la del salón del evento
    return { name: own.name, address: own.address, maps: own.maps_url, photo: own.photo ?? event.value.venue.photo }
  }
  const v = event.value.venue
  return {
    name: v.display_name || v.name,
    address: [v.address, v.city].filter(Boolean).join(', '),
    maps: v.maps_url,
    photo: v.photo,
  }
})
</script>

<template>
  <div ref="root" class="bp" :class="{ 'is-out': shown }">
    <div class="bp__card-frame">
      <article class="bp__card paper-deckle">
        <figure v-if="place.photo" class="bp__photo">
          <img :src="place.photo" :alt="place.name" class="bp__img fx-photo" decoding="async" />
        </figure>
        <p class="bp__label" data-text="title">{{ label }}</p>
        <h2 class="bp__name" data-text="place">{{ place.name }}</h2>
        <p v-if="place.address" class="bp__address" data-text="detail">{{ place.address }}</p>
        <a
          v-if="place.maps"
          :href="place.maps"
          class="bp__button inv-btn"
          data-text="button"
          target="_blank"
          rel="noopener"
          :aria-label="`${button}: ${place.name}`"
        >
          <AppIcon name="location-dot" /> {{ button }}
        </a>
      </article>
    </div>
    <!-- El frente del bolsillo, con su corte en V: tapa la parte baja de la tarjeta hasta que sale. -->
    <div class="bp__pocket" aria-hidden="true"><span class="bp__pocket-face" /></div>
  </div>
</template>

<style scoped>
.bp {
  container-type: inline-size;
  position: relative;
  max-width: 26rem;
  margin: 0 auto;
  /* lo que sale del bolsillo no se ve fuera de este recuadro; el relleno deja lugar a las sombras */
  padding: 0.4rem 0.4rem 0.8rem;
  overflow: clip;
}
.bp__card-frame {
  filter: drop-shadow(0 1px 1px rgb(60 30 40 / 0.14)) drop-shadow(0 12px 18px rgb(60 30 40 / 0.22));
  transform: translateY(34%);
  will-change: transform;
}
.bp__card {
  display: grid;
  justify-items: center;
  gap: 0.6rem;
  padding: 1.5rem 1.3rem 1.8rem;
  text-align: center;
  color: var(--color-text);
  background: var(--color-paper, var(--color-surface));
}
.bp__photo {
  width: 100%;
  margin: 0 0 0.5rem;
  padding: 0.35rem;
  border: 1px solid color-mix(in srgb, var(--color-text) 25%, transparent);
}
.bp__img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}
.bp__label {
  margin: 0;
  font-family: var(--t-title-font, var(--font-caps));
  font-size: calc(0.66rem * var(--t-title-size, 1));
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
.bp__name {
  margin: 0;
  font-family: var(--t-place-font, var(--font-display));
  font-weight: 500;
  font-size: calc(2.1rem * var(--t-place-size, 1));
  line-height: 1.1;
  color: var(--t-place-color, var(--color-text));
}
.bp__address {
  margin: 0;
  max-width: 17rem;
  font-family: var(--t-detail-font, var(--font-serif));
  font-size: calc(0.86rem * var(--t-detail-size, 1));
  line-height: 1.6;
  color: var(--t-detail-color, var(--color-text));
}
.bp__button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
  padding: 0.7rem 1.4rem;
  border: 1.5px solid var(--color-primary);
  border-radius: var(--btn-radius, 999px);
  background: transparent;
  font-family: var(--font-button, var(--font-caps));
  font-weight: 500;
  font-size: 0.7rem;
  letter-spacing: var(--btn-tracking, 0.2em);
  text-transform: var(--btn-case, uppercase);
  text-decoration: none;
  color: var(--t-button-color, var(--color-primary));
}

/* El bolsillo: el papel del sobre (de la paleta) con la V que deja ver la tarjeta. */
.bp__pocket {
  position: absolute;
  inset: auto 0.4rem 0.8rem;
  height: 46%;
  z-index: 2;
  filter: drop-shadow(0 -2px 4px rgb(60 30 40 / 0.25));
  pointer-events: none;
  will-change: transform, opacity;
}
.bp__pocket-face {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--color-primary) 22%, var(--color-paper, var(--color-surface))),
    color-mix(in srgb, var(--color-primary) 34%, var(--color-paper, var(--color-surface)))
  );
  clip-path: polygon(0 0, 50% 34%, 100% 0, 100% 100%, 0 100%);
}

.is-out .bp__card-frame {
  transform: translateY(0);
  transition: transform calc(1.5s * var(--motion-scale)) cubic-bezier(0.3, 0.7, 0.25, 1)
    calc(0.25s * var(--motion-scale));
}
.is-out .bp__pocket {
  opacity: 0;
  transform: translateY(70%);
  transition:
    transform calc(0.9s * var(--motion-scale)) ease-in calc(1.5s * var(--motion-scale)),
    opacity calc(0.7s * var(--motion-scale)) ease-in calc(1.7s * var(--motion-scale));
}

@media (prefers-reduced-motion: reduce) {
  .bp__card-frame {
    transform: none;
  }
  .bp__pocket {
    display: none;
  }
}
</style>
