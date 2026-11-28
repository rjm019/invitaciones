<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import MonogramFlourish from '@/components/ui/MonogramFlourish.vue'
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
import paperUrl from '@/themes/_shared/assets/papel-algodon.webp?url'
import liningUrl from '@/themes/_shared/assets/toile-rosas.svg?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada "sobre con forro" (`sobre-forro`): un sobre apaisado (3:2) de papel de algodón, del
 * color `sobre` (`--color-envelope`), con la solapa en V cerrada y el lacre sobre la punta, solo,
 * centrado en la pantalla y con el rótulo «Toca para abrir» (campo `boton`) debajo. Luz desde
 * arriba: la solapa es lo más claro; bajo su orilla, una sombra suave; las orillas de las
 * solapas llevan un brillo fino. El papel lleva la textura `papel-algodon` en mosaico.
 *
 * El lacre es la imagen de la ranura `lacre` (`decor.seal`); si no viene, el `WaxSeal` del tema.
 * El forro es la ranura `forro` (`decor.lining`, dibujo en máscara; sin ranura, el toile de
 * rosas); con `imagen_forro,ninguna` no hay forro: por dentro el sobre es el mismo papel, un
 * poco más oscuro.
 *
 * Al tocar empieza la música y: el lacre, la sombra de la solapa y el rótulo se desvanecen; la
 * solapa gira hacia arriba sobre su bisagra; la tarjeta sube desde dentro de la bolsa y luego
 * pasa al frente, centrada delante del sobre abierto. La tarjeta (`paper-card`) lleva, del
 * config: `titulo`, `subtitulo`, el monograma (`iniciales`; vacío, el del evento), el nombre de la
 * festejada en script, la fecha larga y la ciudad del salón. Solo transform y opacity, sin
 * filtros. Con "menos movimiento" ya aparece abierta.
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
const seal = computed(() => decorOr(decor.value, 'seal', null))
const lining = computed(() => decorOr(decor.value, 'lining', liningUrl))
const cssUrl = (u: string) => `url("${u.replace(/"/g, '%22')}")`
const stageStyle = computed(() => ({
  '--rn-tex': cssUrl(paperUrl),
  ...(lining.value ? { '--rn-lining': cssUrl(lining.value) } : {}),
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
      :class="{ 'is-settling': settle !== null }"
      :style="stageStyle"
      :data-open="phase === 'closed' ? '' : undefined"
      @click="open"
    >
      <!-- El sobre: interior, solapa, tarjeta, bolsa (solapas laterales y de abajo) y lacre. -->
      <div class="rn__env">
        <span class="rn__body" aria-hidden="true"><span v-if="lining" class="rn__lining" /></span>
        <div class="rn__flap" aria-hidden="true">
          <span class="rn__face rn__face--front" />
          <span class="rn__face rn__face--back"><span v-if="lining" class="rn__lining" /></span>
        </div>

        <!-- La tarjeta: guardada en la bolsa hasta que sube y se pone delante. -->
        <div class="rn__card paper-card" @animationend="onCardEnd">
          <p v-if="section.title" class="rn__title" data-text="title">{{ section.title }}</p>
          <p v-if="section.subtitle" class="rn__subtitle" data-text="subtitle">{{ section.subtitle }}</p>
          <MonogramFlourish class="rn__monogram" :initials="section.initials" size="50%" decorative />
          <h1 class="rn__name" data-text="name">{{ name }}</h1>
          <p v-if="date" class="rn__date" data-text="date">{{ date }}</p>
          <p v-if="city" class="rn__city" data-text="city">{{ city }}</p>
        </div>

        <span class="rn__pocket" aria-hidden="true">
          <span class="rn__edge-shade rn__edge-shade--l" />
          <span class="rn__edge-shade rn__edge-shade--r" />
          <span class="rn__bottom" />
        </span>
        <!-- La sombra que la solapa cerrada (apenas levantada) deja bajo su orilla. -->
        <span class="rn__flap-shade" aria-hidden="true">
          <span class="rn__edge-shade rn__edge-shade--vl" />
          <span class="rn__edge-shade rn__edge-shade--vr" />
        </span>
        <span v-if="phase !== 'open'" class="rn__seal" aria-hidden="true">
          <img v-if="seal" class="rn__seal-img" :src="seal" alt="" draggable="false" />
          <WaxSeal v-else :tone="sealTone" :plain="sealPlain" size="100%" :initials="sealInitials" seed="sobre-forro" />
        </span>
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
 * Medidas (W = ancho del escenario): alto 1.42 W. Abierto, el sobre mide 0.8 W x 0.533 W (3:2),
 * centrado, y empieza a 0.30 W del borde de arriba (lo que sube su solapa abierta, 0.283 W). La
 * tarjeta mide 0.66 W de ancho y queda delante, centrada, desde 0.18 W bajo el borde del sobre.
 * Cerrado, el sobre crece a 0.88 W y baja al centro del escenario (0.71 W): el escenario se
 * centra en la pantalla, así que el sobre también.
 * Dentro del sobre todo se mide en cqi del sobre (100cqi = su ancho; su alto, 66.67cqi).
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
  /* sin el respiro de arriba: el sobre queda en el centro exacto de la pantalla */
  padding-top: 0;
  min-height: calc(100svh - 2 * var(--section-gap));
}
.rn__stage {
  --rn-ink: var(--color-text);
  --rn-env: var(--color-envelope, var(--envelope-color, var(--color-primary-soft, var(--color-primary))));
  /* luz desde arriba: la solapa es lo más claro y la bolsa se oscurece hacia abajo */
  --rn-top: color-mix(in srgb, var(--rn-env) 90%, #fff);
  --rn-low: color-mix(in srgb, var(--rn-env) 88%, #000);
  --rn-side: color-mix(in srgb, var(--rn-env) 98%, #000);
  /* el lado de adentro: el mismo papel, más oscuro */
  --rn-in: color-mix(in srgb, var(--rn-env) 91%, #3a1a20);
  --rn-in-lo: color-mix(in srgb, var(--rn-env) 84%, #3a1a20);
  /* el filete de luz de las orillas */
  --rn-glint: color-mix(in srgb, var(--rn-env) 62%, #fff);
  --rn-tex-size: 16rem;
  /* un velo del color del papel sobre la textura: fibras visibles pero discretas */
  --rn-veil: linear-gradient(color-mix(in srgb, var(--rn-env) 38%, transparent) 0 0);
  container-type: inline-size;
  position: relative;
  width: min(100cqi, 30rem, calc((100svh - 4rem) / 1.42));
  aspect-ratio: 1 / 1.42;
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
  container-type: inline-size;
  position: absolute;
  left: 10%;
  top: 21.13%;
  z-index: 3;
  width: 80%;
  aspect-ratio: 3 / 2;
  perspective: 1400px;
  perspective-origin: 50% 0;
}
/* cerrado: 0.88 W de ancho y su centro en el del escenario */
.rn--closed .rn__env,
.rn--opening .rn__env {
  transform: translateY(26.8%) scale(1.1);
}
/* Cada pieza: textura de algodón (soft-light) sobre su degradado de luz; la textura se corre en
   cada una para que las fibras no se alineen. Todas miden lo que el sobre y se recortan. */
.rn__body,
.rn__pocket,
.rn__bottom::after,
.rn__face--front::after,
.rn__face--back::after {
  background-blend-mode: normal, soft-light, normal;
}
.rn__body {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background:
    var(--rn-veil),
    var(--rn-tex) 3.1rem 7.7rem / var(--rn-tex-size) repeat,
    linear-gradient(180deg, var(--rn-in-lo), var(--rn-in) 70%);
  /* sombra de contacto sobre la mesa: suave y hacia abajo */
  box-shadow:
    0 0.4cqi 0.8cqi rgb(60 30 35 / 0.12),
    0 2.6cqi 4.5cqi -1.2cqi rgb(60 30 35 / 0.28);
}

/* la bolsa: las solapas laterales, recortadas bajo la V */
.rn__pocket {
  position: absolute;
  inset: 0;
  z-index: 3;
  clip-path: polygon(0 0, 50% 53%, 100% 0, 100% 100%, 0 100%);
  background:
    var(--rn-veil),
    var(--rn-tex) 9.4rem 2.3rem / var(--rn-tex-size) repeat,
    linear-gradient(180deg, var(--rn-env) 10%, color-mix(in srgb, var(--rn-side) 50%, var(--rn-low)));
}
/* la solapa de abajo: pieza clara detrás y el papel encima, un poco más adentro (filete de luz) */
.rn__bottom,
.rn__bottom::after {
  position: absolute;
  inset: 0;
}
.rn__bottom {
  clip-path: polygon(0 100%, 36.5% 36.9%, 50% 60%, 63.5% 36.9%, 100% 100%);
  background: linear-gradient(180deg, var(--rn-glint), color-mix(in srgb, var(--rn-glint) 70%, var(--rn-env)));
}
.rn__bottom::after {
  content: '';
  clip-path: polygon(0.6cqi 100%, 36.5% calc(36.9% + 0.7cqi), 50% 60%, 63.5% calc(36.9% + 0.7cqi), calc(100% - 0.6cqi) 100%);
  background:
    var(--rn-veil),
    var(--rn-tex) 5.6rem 11.2rem / var(--rn-tex-size) repeat,
    linear-gradient(180deg, color-mix(in srgb, var(--rn-env) 96%, #fff) 45%, var(--rn-low));
}

/* sombras de orilla: tiras con degradado, giradas sobre cada orilla (se recortan con su pieza) */
.rn__edge-shade {
  position: absolute;
  height: 2.6cqi;
}
/* fuera de la solapa de abajo (sobre las laterales); orilla de (0,100%) a (36.5%,36.9%) */
.rn__edge-shade--l,
.rn__edge-shade--r {
  bottom: 0;
  width: 55.7cqi;
  background: linear-gradient(0deg, rgb(70 35 40 / 0.09), transparent);
}
.rn__edge-shade--l {
  left: 0;
  transform-origin: 0 100%;
  transform: rotate(-49.04deg);
}
.rn__edge-shade--r {
  right: 0;
  transform-origin: 100% 100%;
  transform: rotate(49.04deg);
}
/* bajo la V de la solapa de arriba; orilla de (0,0) a (50%,53%) */
.rn__flap-shade {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  clip-path: polygon(0 0, 50% 53%, 100% 0, 100% 100%, 0 100%);
}
.rn__edge-shade--vl,
.rn__edge-shade--vr {
  top: 0;
  width: 61.3cqi;
  height: 5.5cqi;
  background: linear-gradient(180deg, rgb(70 35 40 / 0.26), rgb(70 35 40 / 0.1) 30%, rgb(70 35 40 / 0.03) 65%, transparent);
}
.rn__edge-shade--vl {
  left: 0;
  transform-origin: 0 0;
  transform: rotate(35.25deg);
}
.rn__edge-shade--vr {
  right: 0;
  transform-origin: 100% 0;
  transform: rotate(-35.25deg);
}

/* la solapa de arriba: dos caras; la de afuera con filete de luz en sus orillas */
.rn__flap {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 5;
  width: 100%;
  height: 53%;
  transform-style: preserve-3d;
  transform-origin: 50% 0;
  will-change: transform;
}
.rn--open .rn__flap {
  z-index: 1;
  transform: rotateX(-180deg);
  will-change: auto;
}
.rn__face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
.rn__face::after {
  content: '';
  position: absolute;
  inset: 0;
}
.rn__face--front {
  background: var(--rn-glint);
}
.rn__face--front::after {
  clip-path: polygon(0.7cqi 0, calc(100% - 0.7cqi) 0, 50% calc(100% - 0.55cqi));
  background:
    var(--rn-veil),
    var(--rn-tex) 12.3rem 4.4rem / var(--rn-tex-size) repeat,
    linear-gradient(180deg, var(--rn-top), color-mix(in srgb, var(--rn-top) 70%, var(--rn-env)));
}
/* la línea de luz del doblez de arriba */
.rn__face--front::before {
  content: '';
  position: absolute;
  inset: 0 0 auto;
  z-index: 1;
  height: 1.2cqi;
  background: linear-gradient(180deg, rgb(255 255 255 / 0.55), rgb(255 255 255 / 0));
}
/* por dentro: ya girada hacia arriba, la base queda en la bisagra y la punta arriba */
.rn__face--back {
  transform: rotateX(180deg);
  clip-path: polygon(0 100%, 100% 100%, 50% 0);
  background: color-mix(in srgb, var(--rn-in) 70%, #fff);
}
.rn__face--back::after {
  clip-path: polygon(0.9cqi 100%, calc(100% - 0.9cqi) 100%, 50% 0.75cqi);
  background:
    var(--rn-veil),
    var(--rn-tex) 7.2rem 13.6rem / var(--rn-tex-size) repeat,
    linear-gradient(0deg, var(--rn-in-lo), var(--rn-in));
}
/* el forro (si hay): el dibujo en máscara, por dentro */
.rn__lining {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: color-mix(in srgb, var(--color-primary) 80%, var(--color-text));
  opacity: 0.95;
  -webkit-mask: var(--rn-lining) center / 60% auto repeat;
  mask: var(--rn-lining) center / 60% auto repeat;
}
.rn__face--back .rn__lining {
  clip-path: polygon(0.9cqi 100%, calc(100% - 0.9cqi) 100%, 50% 0.75cqi);
}

/* el lacre, sobre la punta de la solapa */
.rn__seal {
  position: absolute;
  left: 50%;
  top: 54.7%;
  z-index: 7;
  width: 18%;
  aspect-ratio: 1;
  translate: -50% -50%;
  display: block;
}
/* con foto: la imagen trae ~6 % de orilla transparente; así la cera visible mide el 18 % del sobre */
.rn__seal:has(.rn__seal-img) {
  width: 19%;
}
/* su sombra: un disco apenas más chico que el lacre (la orilla de la imagen es transparente) */
.rn__seal:has(.rn__seal-img)::before {
  content: '';
  position: absolute;
  inset: 3%;
  border-radius: 50%;
  box-shadow:
    0 0.25cqi 0.45cqi rgb(60 35 20 / 0.32),
    0 1.2cqi 2.2cqi -0.3cqi rgb(60 35 20 / 0.34);
}
.rn__seal-img {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  border-radius: 50%;
  user-select: none;
}

.rn__hint {
  position: absolute;
  left: 50%;
  top: 73.5%;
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
/* 0.66 W = 82.5 % del sobre; su borde de arriba a 0.225 del ancho del sobre (33.75 % de su alto) */
.rn__card {
  position: absolute;
  left: 8.75%;
  top: 33.75%;
  z-index: 6;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2.4cqi;
  width: 82.5%;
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
  /* guardada en la bolsa: a la mitad del tamaño y dentro del sobre */
  transform: translateY(-37.3%) scale(0.5);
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
  width: 50%;
  flex: 0 0 auto;
  margin-top: 4cqi;
}
.rn__name {
  max-width: 100%;
  position: relative;
  margin-top: 1.5cqi !important;
  font-family: var(--t-name-font, var(--font-script));
  font-weight: 400;
  font-size: calc(17cqi * var(--t-name-size, 1));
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
 * Al abrir (a velocidad 1): de 0 a 0.5 s el lacre, la sombra de la solapa y el rótulo se van;
 * de 0.4 a 1.6 s la solapa gira (a la mitad pasa detrás de la tarjeta); de 1.6 a 4 s la tarjeta
 * sube de la bolsa, pasa al frente y se acomoda, mientras el sobre baja a su tamaño de abierto.
 */
.rn--opening .rn__seal,
.rn--opening .rn__flap-shade,
.rn--opening .rn__hint {
  animation: rn-fade calc(0.5s * var(--motion-scale)) ease-in forwards;
}
.rn--open .rn__flap-shade {
  opacity: 0;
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
  0% {
    transform: none;
    z-index: 5;
  }
  50% {
    z-index: 5;
  }
  51% {
    z-index: 1;
  }
  100% {
    transform: rotateX(-180deg);
    z-index: 1;
  }
}
@keyframes rn-env {
  to {
    transform: none;
  }
}
@keyframes rn-card {
  0% {
    transform: translateY(-37.3%) scale(0.5);
    z-index: 2;
    opacity: 0;
  }
  2% {
    opacity: 1;
  }
  40% {
    transform: translateY(-75%) scale(0.5);
    z-index: 2;
    opacity: 1;
  }
  41% {
    z-index: 6;
  }
  100% {
    transform: none;
    z-index: 6;
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rn__hint {
    animation: none;
  }
}
</style>
