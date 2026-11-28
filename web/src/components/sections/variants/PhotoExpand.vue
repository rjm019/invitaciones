<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { useReducedMotion } from '@/composables/useReducedMotion'
import type { ResolvedSection } from '@/types/event'

/**
 * Foto que se expande ("expandir"): una polaroid girada que, al seguir bajando, se endereza y
 * crece hasta ser una foto a sangre con su leyenda (`texto`). El avance va ligado al scroll:
 * la sección es una pista alta y la foto queda pegada (sticky) a la pantalla mientras se
 * recorre; solo mientras la pista está a la vista se escucha el scroll, y cada cuadro de
 * animación (requestAnimationFrame) solo escribe el transform de la foto (giro y escala), la
 * opacidad del marco blanco que se desvanece y la de la leyenda. No se toca el scroll de la
 * página. Con "menos movimiento" es la foto a sangre, quieta. La foto es la `imagen` de la
 * sección o la del evento. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const reduced = useReducedMotion()

const photo = computed(() => props.section.image ?? event.value.media.portrait)
const alt = computed(
  () =>
    `Foto de ${event.value.celebrant.short_name || event.value.celebrant.full_name || 'la festejada'}`,
)

/** Polaroid de partida: tamaño (fracción de la pantalla) y giro (grados). */
const START_SCALE = 0.62
const START_TILT = -7

const track = ref<HTMLElement | null>(null)
const frame = ref<HTMLElement | null>(null)
const border = ref<HTMLElement | null>(null)
const caption = ref<HTMLElement | null>(null)

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (t: number) => t * t * (3 - 2 * t)

let observer: IntersectionObserver | null = null
let listening = false
let raf = 0

function paint() {
  raf = 0
  const el = track.value
  if (!el || !frame.value) return
  const rect = el.getBoundingClientRect()
  const run = rect.height - window.innerHeight
  // 0 cuando la pista llega al borde de arriba; 1 cuando ya se recorrió toda.
  const p = run > 0 ? clamp(-rect.top / run) : 1
  const t = ease(clamp(p / 0.85))
  const scale = START_SCALE + (1 - START_SCALE) * t
  const tilt = START_TILT * (1 - ease(clamp(p / 0.5)))
  frame.value.style.transform = `rotate(calc(${tilt}deg * var(--tilt-scale, 1))) scale(${scale})`
  if (border.value) border.value.style.opacity = String(1 - ease(clamp((p - 0.55) / 0.35)))
  if (caption.value) caption.value.style.opacity = String(ease(clamp((p - 0.8) / 0.2)))
}
function schedule() {
  if (!raf) raf = requestAnimationFrame(paint)
}
function listen(on: boolean) {
  if (on === listening) return
  listening = on
  if (on) {
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    schedule()
  } else {
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
  }
}

onMounted(() => {
  if (reduced.value || !track.value || typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver(([entry]) => listen(!!entry?.isIntersecting), {
    rootMargin: '10% 0px',
  })
  observer.observe(track.value)
  schedule()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  listen(false)
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div ref="track" class="pe" :class="{ 'pe--still': reduced }">
    <div class="pe__stage">
      <div ref="frame" class="pe__frame">
        <img v-if="photo" :src="photo" :alt="alt" class="pe__img" decoding="async" />
        <span ref="border" class="pe__border" aria-hidden="true" />
        <p v-if="section.text" ref="caption" class="pe__caption" data-text="text">
          {{ section.text }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* A sangre: la pista ocupa todo el ancho de la pantalla, salga de la columna que salga. */
.pe {
  --pe-run: 90svh;
  position: relative;
  width: 100vw;
  height: calc(100svh + var(--pe-run));
  margin-inline: calc(50% - 50vw);
}
.pe__stage {
  position: sticky;
  top: 0;
  display: grid;
  place-items: center;
  height: 100svh;
  overflow: clip;
}
.pe__frame {
  position: relative;
  width: 100%;
  height: 100%;
  /* arranque: polaroid chica y girada (el script la va enderezando y creciendo) */
  transform: rotate(calc(-7deg * var(--tilt-scale, 1))) scale(0.62);
  transform-origin: 50% 50%;
  background: #000;
  will-change: transform;
}
.pe__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* El marco blanco de la polaroid (más ancho abajo): se desvanece al crecer. */
.pe__border {
  position: absolute;
  inset: 0;
  border: 1.5rem solid var(--color-paper, #fff);
  border-bottom-width: 4.6rem;
  box-shadow: 0 0.8rem 2rem rgb(60 30 40 / 0.45);
  pointer-events: none;
}
.pe__caption {
  position: absolute;
  inset: auto 0 0;
  margin: 0;
  padding: 4rem 1.6rem 2.6rem;
  opacity: 0;
  text-align: center;
  font-family: var(--t-text-font, var(--font-caps));
  font-size: calc(0.78rem * var(--t-text-size, 1));
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--t-text-color, #fff);
  background: linear-gradient(to top, rgb(40 15 25 / 0.6), transparent);
}

/* Menos movimiento: la foto a sangre, quieta y con su leyenda. */
.pe--still,
.pe--still .pe__stage {
  height: auto;
}
.pe--still .pe__stage {
  position: relative;
}
.pe--still .pe__frame {
  height: 80svh;
  transform: none;
}
.pe--still .pe__border {
  display: none;
}
.pe--still .pe__caption {
  opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  .pe,
  .pe__stage {
    height: auto;
  }
  .pe__stage {
    position: relative;
  }
  .pe__frame {
    height: 80svh;
    transform: none !important;
  }
  .pe__border {
    display: none;
  }
  .pe__caption {
    opacity: 1 !important;
  }
}
</style>
