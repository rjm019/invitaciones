<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import MonogramFlourish from '@/components/ui/MonogramFlourish.vue'
import RibbonBow from '@/components/ui/RibbonBow.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useEvent } from '@/composables/useEvent'
import { useMonogram } from '@/composables/useMonogram'
import { motionScale } from '@/composables/useMotionScale'
import { useMusic } from '@/composables/useMusic'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { dateParts } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import peoniasUrl from '@/themes/_shared/assets/peonias-marco.svg?url'
import liningUrl from '@/themes/_shared/assets/toile-rosas.svg?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada "sobre con forro" (`sobre-forro`): un sobre de color con la solapa cerrada en V y el
 * lacre en la punta, con el rótulo «Toca para abrir» (campo `boton`). Al tocar empieza la música
 * y: el lacre se desvanece, la solapa gira hacia arriba (rotateX, perspectiva propia) y deja ver
 * el forro (la ranura `forro` o el adorno `toile-rosas` pintado con `--color-primary` sobre
 * papel claro); la tarjeta sube del sobre y se acomoda DELANTE de él, centrada y derecha, con el sobre
 * centrado detrás. Cerrado, una cinta con moño (`RibbonBow solid`) ata el sobre. El forro es
 * la ranura `lining`, o el marco de la sección (peonías) a color, o el toile en máscara.
 *
 * La tarjeta (`paper-card`; su forma la da la página) lleva, del config: `titulo`, `subtitulo`,
 * el monograma (`iniciales`; vacío, el del evento), el nombre de la festejada en script, la fecha
 * larga y la ciudad del salón. Solo transform y opacity. Con "menos movimiento" ya aparece abierta.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const music = useMusic()
const reduced = useReducedMotion()
const preview = usePreview()

type Phase = 'closed' | 'opening' | 'open'
const phase = ref<Phase>(
  !reduced.value || !!preview.value ? (preview.value?.envelopeOpen ? 'open' : 'closed') : 'open',
)
useScrollLock(() => phase.value === 'closed' || phase.value === 'opening', { strict: true })

const stage = ref<HTMLElement | null>(null)
const settle = ref<number | null>(null)

const decor = computed(() => props.section.decor)
// Forro: la ranura `lining` (dibujo en máscara); si no viene, el marco de la sección (imagen
// a color, p. ej. peonías); si tampoco, el toile de rosas en máscara.
const frameLining = computed(() => {
  if ('lining' in decor.value) return null
  const f = props.section.frame
  return f ? (f === 'peonias' ? peoniasUrl : f) : null
})
const lining = computed(() => frameLining.value ?? decorOr(decor.value, 'lining', liningUrl))
const stageStyle = computed(() => ({
  '--rn-lining': `url("${(lining.value ?? '').replace(/"/g, '%22')}")`,
  ...(settle.value !== null ? { '--rn-settle': `${settle.value}px` } : {}),
}))

const monogram = useMonogram(() => props.section.initials)
const themeInitials = ref('')
const sealTone = ref<'gold' | 'burgundy'>('burgundy')
const sealPlain = ref(false)
onMounted(() => {
  const css = getComputedStyle(document.documentElement)
  themeInitials.value = css.getPropertyValue('--seal-initials').replace(/["'\s]/g, '')
  sealTone.value = css.getPropertyValue('--seal-tone').trim() === 'gold' ? 'gold' : 'burgundy'
  sealPlain.value = css.getPropertyValue('--seal-serif').trim() !== ''
})
const sealInitials = computed(() => {
  const own = (props.section.initials ?? '').trim() !== ''
  if (!own && themeInitials.value) return themeInitials.value
  return monogram.value.join('') || 'XV'
})

const name = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || event.value.title,
)
// «Sábado 30 de enero 2027» (las mayúsculas las pone el CSS)
const date = computed(() => {
  if (!event.value.starts_at) return ''
  const p = dateParts(event.value.starts_at, event.value.timezone)
  return [p.weekday, p.day, 'de', p.month, p.year].filter(Boolean).join(' ')
})
const city = computed(() => event.value.venue?.city ?? '')

const timers: ReturnType<typeof setTimeout>[] = []
const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms * motionScale()))

async function finish() {
  if (phase.value === 'open') return
  const before = stage.value?.getBoundingClientRect().top ?? 0
  phase.value = 'open'
  await nextTick()
  const after = stage.value?.getBoundingClientRect().top ?? 0
  // Al acortarse la portada, la tarjeta se desliza a su lugar en vez de saltar.
  const rest = Math.round(before - after)
  if (Math.abs(rest) > 2 && !reduced.value) {
    settle.value = rest
    later(1200, () => (settle.value = null))
  }
}

function open() {
  if (phase.value !== 'closed') return
  void music?.play() // dentro del toque: así iOS sí deja sonar
  if (reduced.value) {
    phase.value = 'open'
    return
  }
  phase.value = 'opening'
  // por si animationend no llega (todo dura ~4 s a velocidad 1)
  later(4500, () => void finish())
}
function onCardEnd(e: AnimationEvent) {
  if (e.animationName.includes('rn-card')) void finish()
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <div class="rn" :class="[`rn--${phase}`, { 'rn--calm': reduced }]">
    <div
      ref="stage"
      class="rn__stage"
      :class="{ 'is-settling': settle !== null, 'has-art-lining': !!frameLining }"
      :style="stageStyle"
      :data-open="phase === 'closed' ? '' : undefined"
      @click="open"
    >
      <!-- El sobre: fondo, bolsa, solapa (con su forro) y lacre. -->
      <div class="rn__env" aria-hidden="true">
        <span class="rn__body"><span class="rn__lining" /></span>
        <span class="rn__pocket" />
        <div class="rn__flap">
          <span class="rn__face rn__face--front" />
          <span class="rn__face rn__face--back"><span class="rn__lining" /></span>
        </div>
        <!-- Donde nace el hilo conductor: la bolsa del sobre ya abierto. -->
        <span v-if="phase === 'open'" class="rn__thread-start" data-thread-start />
        <!-- Cerrado: una cinta de satén ata el sobre, con su moño y el lacre. -->
        <span v-if="phase !== 'open'" class="rn__tie">
          <span class="rn__band" />
          <span class="rn__bow"><RibbonBow solid size="100%" /></span>
        </span>
        <span v-if="phase !== 'open'" class="rn__seal"
          ><WaxSeal :tone="sealTone" :plain="sealPlain" size="100%" :initials="sealInitials" seed="sobre-forro"
        /></span>
      </div>

      <!-- La tarjeta: guardada en el sobre hasta que sube y se pone delante. -->
      <div class="rn__card paper-card" @animationend="onCardEnd">
        <p v-if="section.title" class="rn__title" data-text="title">{{ section.title }}</p>
        <p v-if="section.subtitle" class="rn__subtitle" data-text="subtitle">{{ section.subtitle }}</p>
        <MonogramFlourish class="rn__monogram" :initials="section.initials" size="60%" decorative />
        <h1 class="rn__name" data-text="name">{{ name }}</h1>
        <p v-if="date" class="rn__date" data-text="date">{{ date }}</p>
        <p v-if="city" class="rn__city" data-text="city">{{ city }}</p>
      </div>

      <button
        v-if="phase === 'closed' || phase === 'opening'"
        type="button"
        class="rn__hint"
        data-text="button"
        :tabindex="phase === 'closed' ? 0 : -1"
        @click.stop="open"
      >
        {{ section.button ?? 'Toca para abrir' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
/*
 * Medidas (W = ancho del escenario): alto 1.6 W. El sobre mide 0.76 W x 0.684 W, centrado, y
 * empieza a 0.42 W del borde de arriba (lo que mide su solapa abierta). La tarjeta mide 0.66 W,
 * centrada abajo y DELANTE. Cerrado, el sobre queda en el centro y la tarjeta guardada adentro.
 */
.rn {
  container-type: inline-size;
  /* rompe el relleno de la sección: el escenario usa todo el ancho de la pantalla */
  width: 100vw;
  margin-inline: calc(50% - 50vw);
  display: grid;
  place-content: start center;
  justify-items: center;
  padding-top: 1rem;
}
.rn--closed,
.rn--opening {
  place-content: center;
  min-height: calc(100svh - 2 * var(--section-gap));
}
.rn__stage {
  --rn-ink: var(--color-text);
  --rn-env: var(--color-envelope, var(--envelope-color, var(--color-primary-soft, var(--color-primary))));
  --rn-env-hi: color-mix(in srgb, var(--rn-env) 78%, #fff);
  --rn-env-lo: color-mix(in srgb, var(--rn-env) 84%, #000);
  --rn-paper: color-mix(in srgb, var(--color-paper, #fbf6f2) 90%, #fff);
  /* la cinta: el mismo malva que el listón que recorre la invitación */
  --rn-ribbon: var(--color-primary);
  container-type: inline-size;
  position: relative;
  width: min(100cqi, 30rem, calc((100svh - 4rem) / 1.6));
  aspect-ratio: 1 / 1.6;
}
.rn--closed .rn__stage {
  cursor: pointer;
}
.rn__stage.is-settling {
  animation: rn-settle calc(1s * var(--motion-scale)) cubic-bezier(0.25, 0.8, 0.25, 1) both;
}
@keyframes rn-settle {
  from {
    transform: translateY(var(--rn-settle, 0));
  }
  to {
    transform: none;
  }
}

/* ------------------------------------------------------------------ el sobre */
.rn__env {
  position: absolute;
  left: 12%;
  top: 26.25%;
  z-index: 3;
  width: 76%;
  aspect-ratio: 1 / 0.9;
  perspective: 1100px;
  perspective-origin: 50% 0;
}
.rn--closed .rn__env,
.rn--opening .rn__env {
  transform: translateY(5.6%) scale(1.12);
}
/* papel rosa con grano fino (rayitas de 1 px, sin imágenes) */
.rn__body,
.rn__pocket,
.rn__face--front {
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(90deg, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 3px),
    linear-gradient(165deg, var(--rn-env-hi), var(--rn-env) 50%, var(--rn-env-lo));
}
.rn__body {
  overflow: hidden;
  background: var(--rn-paper);
  box-shadow: 0 0.8rem 1.6rem -0.5rem rgb(0 0 0 / 0.28);
}
/* la bolsa en V: un filete claro corre por su orilla, como el de los pliegos */
.rn__pocket {
  z-index: 1;
  clip-path: polygon(0 0, 50% 55.6%, 100% 0, 100% 100%, 0 100%);
  background: linear-gradient(200deg, var(--rn-env-hi), var(--rn-env-hi));
}
.rn__pocket::after {
  content: '';
  position: absolute;
  inset: 0;
  clip-path: polygon(0 1.6%, 50% 57.4%, 100% 1.6%, 100% 100%, 0 100%);
  background:
    repeating-linear-gradient(90deg, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 3px),
    linear-gradient(200deg, var(--rn-env) 20%, var(--rn-env-lo));
}
.rn__thread-start {
  position: absolute;
  left: 94%;
  top: 96%;
  z-index: 1;
  width: 0;
  height: 0;
}
.rn__flap {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 2;
  width: 100%;
  height: 55.6%;
  transform-style: preserve-3d;
  transform-origin: 50% 0;
  will-change: transform;
}
.rn--open .rn__flap {
  transform: rotateX(-180deg);
  will-change: auto;
}
.rn__face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
/* la solapa: filete claro por dentro de su orilla y sombra suave hacia la punta */
.rn__face--front {
  background: var(--rn-env-hi);
}
.rn__face--front::after {
  content: '';
  position: absolute;
  inset: 0;
  clip-path: polygon(2.4% 0, 97.6% 0, 50% 95%);
  background:
    linear-gradient(180deg, transparent 55%, rgb(0 0 0 / 0.1)),
    repeating-linear-gradient(90deg, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 3px),
    linear-gradient(170deg, var(--rn-env-hi), var(--rn-env));
}
/* El forro: papel claro con el dibujo; en la solapa se ve el filete claro de su orilla. */
.rn__face--back {
  transform: rotateX(180deg);
  /* ya girado hacia arriba: la base queda en la bisagra y la punta arriba */
  clip-path: polygon(0 100%, 100% 100%, 50% 0);
  background: var(--rn-env-hi);
}
.rn__face--back::after {
  content: '';
  position: absolute;
  inset: 0;
  clip-path: polygon(0 100%, 100% 100%, 50% 5%);
  background: var(--rn-paper);
}
.rn__lining {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: color-mix(in srgb, var(--color-primary) 80%, var(--color-text));
  opacity: 0.95;
  -webkit-mask: var(--rn-lining) center / 60% auto repeat;
  mask: var(--rn-lining) center / 60% auto repeat;
}
/* con las peonías: la imagen a color, de un tamaño que enseñe flores en la solapa y en el fondo */
.has-art-lining .rn__lining {
  background: var(--rn-lining) 50% 0 / 175% auto no-repeat;
  opacity: 1;
  -webkit-mask: none;
  mask: none;
}
.has-art-lining .rn__body .rn__lining {
  background-position: 18% 0;
  background-size: 135% auto;
}
.rn__face--back .rn__lining {
  clip-path: polygon(0 100%, 100% 100%, 50% 5%);
}

/* la cinta y el moño que atan el sobre cerrado */
.rn__tie {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
}
.rn__band {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 7%;
  translate: -50% 0;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--rn-ribbon) 72%, #000),
    color-mix(in srgb, var(--rn-ribbon) 78%, #fff) 45%,
    var(--rn-ribbon) 60%,
    color-mix(in srgb, var(--rn-ribbon) 70%, #000)
  );
  box-shadow: 0 0 0.5rem rgb(0 0 0 / 0.18);
}
.rn__bow {
  position: absolute;
  left: 50%;
  top: 36%;
  width: 46%;
  translate: -50% -50%;
}
.rn__seal {
  position: absolute;
  left: 50%;
  top: 66%;
  z-index: 5;
  width: 20%;
  translate: -50% -50%;
  display: block;
}

.rn__hint {
  position: absolute;
  left: 50%;
  bottom: 12%;
  z-index: 6;
  translate: -50% 0;
  padding: 0.5rem 0.75rem;
  border: 0;
  background: none;
  cursor: pointer;
  font-family: var(--t-button-font, var(--font-caps));
  font-size: calc(clamp(0.66rem, 3.4cqi, 0.8rem) * var(--t-button-size, 1));
  color: var(--t-button-color, var(--rn-ink));
  letter-spacing: 0.3em;
  text-transform: uppercase;
  white-space: nowrap;
  animation: rn-call calc(2.4s * var(--motion-scale)) ease-in-out infinite;
}
.rn__hint:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 3px;
}
@keyframes rn-call {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}

/* ------------------------------------------------------------------ la tarjeta */
.rn__card {
  position: absolute;
  left: 17%;
  bottom: 1.5%;
  z-index: 4;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2.4cqi;
  width: 66%;
  aspect-ratio: 0.721;
  padding: 8cqi 7cqi;
  text-align: center;
  background: var(--color-paper, #fbf6f2);
  color: var(--rn-ink);
  box-shadow: 0 0.6rem 1.6rem rgb(0 0 0 / 0.22);
}
.rn--closed .rn__card,
.rn--opening .rn__card {
  z-index: 2;
  /* guardada en el sobre: al centro de él y más chica */
  transform: translateY(-31%) scale(0.6);
  opacity: 0;
}
.rn__card p,
.rn__card h1 {
  margin: 0;
}
.rn__title {
  font-family: var(--t-title-font, var(--font-caps));
  font-size: calc(5.4cqi * var(--t-title-size, 1));
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--rn-ink));
}
.rn__subtitle {
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-size: calc(10cqi * var(--t-subtitle-size, 1));
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--rn-ink));
}
.rn__monogram {
  width: 60%;
  flex: 0 0 auto;
}
.rn__name {
  max-width: 100%;
  position: relative;
  margin-top: -12cqi !important;
  font-family: var(--t-name-font, var(--font-script));
  font-weight: 400;
  font-size: calc(21cqi * var(--t-name-size, 1));
  line-height: 1.1;
  overflow-wrap: anywhere;
  color: var(--t-name-color, var(--color-primary));
}
.rn__date,
.rn__city {
  font-family: var(--t-date-font, var(--font-caps));
  font-size: calc(5.4cqi * var(--t-date-size, 1));
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--t-date-color, var(--rn-ink));
}
.rn__city {
  font-size: calc(5cqi * var(--t-city-size, 1));
  color: var(--t-city-color, var(--rn-ink));
}

/*
 * Al abrir (a velocidad 1): 0 a 0.5 s el lacre, la cinta y el rótulo se van; de 0.4 a 1.6 s la
 * solapa gira; de 1.5 a 4 s la tarjeta sube, pasa al frente y se acomoda, mientras el sobre
 * baja a su lugar.
 */
.rn--opening .rn__seal,
.rn--opening .rn__tie,
.rn--opening .rn__hint {
  animation: rn-fade calc(0.5s * var(--motion-scale)) ease-in forwards;
}
.rn--opening .rn__flap {
  animation: rn-flap calc(1.2s * var(--motion-scale)) cubic-bezier(0.5, 0, 0.2, 1)
    calc(0.4s * var(--motion-scale)) forwards;
}
.rn--opening .rn__env {
  animation: rn-env calc(2s * var(--motion-scale)) cubic-bezier(0.3, 0.6, 0.25, 1)
    calc(2s * var(--motion-scale)) forwards;
}
.rn--opening .rn__card {
  animation: rn-card calc(2.4s * var(--motion-scale)) cubic-bezier(0.3, 0.6, 0.25, 1)
    calc(1.6s * var(--motion-scale)) both;
}
@keyframes rn-fade {
  to {
    opacity: 0;
  }
}
@keyframes rn-flap {
  to {
    transform: rotateX(-180deg);
  }
}
@keyframes rn-env {
  to {
    transform: none;
  }
}
@keyframes rn-card {
  0% {
    transform: translateY(-31%) scale(0.6);
    z-index: 2;
    opacity: 0;
  }
  2% {
    opacity: 1;
  }
  40% {
    transform: translateY(-80%) scale(0.6);
    z-index: 2;
    opacity: 1;
  }
  41% {
    z-index: 4;
  }
  100% {
    transform: none;
    z-index: 4;
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rn__hint {
    animation: none;
  }
}
</style>
