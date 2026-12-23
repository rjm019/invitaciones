<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useEvent } from '@/composables/useEvent'
import { motionScale } from '@/composables/useMotionScale'
import { useMusic } from '@/composables/useMusic'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { dateParts } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import { motionTime } from '@/services/effectsService'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada de cabina de fotos ("cabina"), en dos vistas. Primero, un marco dorado con su moño:
 * por la ranura sale una tira de tres fotos en blanco y negro, cuadro por cuadro como en una
 * impresora, se suelta y queda ladeada. Se entra tocando el marco o el texto, también a media
 * impresión. Entonces aparece por capas el collage del save the date: moño de cola larga,
 * óvalo de encaje con "Save the Date" y la fecha, la misma tira, el listón, los alcatraces y
 * el relicario con las iniciales. Las fotos son las ranuras `tira_1..3` (sin ellas, la
 * `imagen` de la portada); los objetos, `marco`, `lazo`, `lazo_largo`, `ovalo`, `liston`,
 * `alcatraz` y `relicario`. Solo se animan transform y opacity; con "menos movimiento" la
 * tira ya está puesta y el cambio es un fundido corto. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const music = useMusic()
const reduced = useReducedMotion()
const preview = usePreview()

type Phase = 'booth' | 'leaving' | 'in'
const phase = ref<Phase>(preview.value?.envelopeOpen ? 'in' : 'booth')
useScrollLock(() => phase.value !== 'in')

const art = (slot: string, file: string) =>
  decorOr(props.section.decor ?? {}, slot, resolveAsset.value(file))
const frame = computed(() => art('frame', 'marco-barroco.webp'))
const bow = computed(() => art('bow', 'mono-marfil.webp'))
const longBow = computed(() => art('long_bow', 'mono-marfil.webp'))
const oval = computed(() => art('oval', 'ovalo-perlas-marfil.webp'))
const ribbon = computed(() => art('ribbon', 'liston-saten-marfil.webp'))
const lily = computed(() => art('lily', 'alcatraces-crema.webp'))
const locket = computed(() => art('locket', 'relicario-oro.webp'))

const photos = computed(() => {
  const own = ['strip_1', 'strip_2', 'strip_3']
    .map((slot) => props.section.decor?.[slot])
    .filter((src): src is string => !!src)
  const cover = resolveAsset.value(props.section.image ?? null)
  return own.length ? own : cover ? [cover, cover, cover] : []
})

const title = computed(() => props.section.title ?? '¡Nos casamos!')
const names = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || event.value.title,
)
const enter = computed(() => props.section.button ?? 'Toca para entrar')
// "Save the Date" en tres piezas escalonadas; con otro texto, la última junta lo que sobre.
const words = computed(() => {
  const all = (props.section.subtitle || 'Save the Date').trim().split(/\s+/)
  return all.length <= 3 ? all : [all[0]!, all[1]!, all.slice(2).join(' ')]
})
const parts = computed(() =>
  event.value.starts_at ? dateParts(event.value.starts_at, event.value.timezone) : null,
)
const shortDate = computed(() => {
  if (!event.value.starts_at || !parts.value) return ''
  const month = new Intl.DateTimeFormat('es-MX', {
    month: '2-digit',
    timeZone: event.value.timezone,
  }).format(new Date(event.value.starts_at))
  return [parts.value.day.padStart(2, '0'), month.padStart(2, '0'), parts.value.year.slice(-2)].join(
    '.',
  )
})
const spokenDate = computed(() =>
  parts.value ? `${Number(parts.value.day)} de ${parts.value.month} de ${parts.value.year}` : '',
)
// Las iniciales del relicario: las de la portada ("Y J") o las de los dos nombres.
const initials = computed(() => {
  const own = props.section.initials?.trim()
  if (own?.toUpperCase() === 'NO') return []
  const source = own ? own.split(/[\s&]+/) : names.value.split(/\s*(?:&|\sy\s)\s*/)
  return source.filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0]!.toUpperCase())
})

const strip = ref<HTMLElement | null>(null)
const heading = ref<HTMLElement | null>(null)
let printing: Animation[] = []
const timers: ReturnType<typeof setTimeout>[] = []
let gone = false

const at = (y: number, r = 0) => `translate(-50%, ${y}%) rotate(${r}deg)`

/** La tira empieza cuando sus fotos y las letras ya están (o a los 2 s, lo que pase primero). */
async function ready(el: HTMLElement) {
  const images = [...el.querySelectorAll('img')].map((i) => i.decode?.().catch(() => {}))
  await Promise.race([
    Promise.all([...images, document.fonts?.ready]),
    new Promise((done) => timers.push(setTimeout(done, 2000))),
  ])
}

async function print() {
  const el = strip.value
  if (!el || reduced.value || typeof el.animate !== 'function') return
  el.classList.add('is-waiting')
  await ready(el)
  if (gone || phase.value !== 'booth') return
  const ease = 'cubic-bezier(.4,0,.3,1)'
  const roll = el.animate(
    [
      { transform: at(-102), offset: 0, easing: ease },
      { transform: at(-68), offset: 0.31 },
      { transform: at(-68), offset: 0.37, easing: ease },
      { transform: at(-38), offset: 0.63 },
      { transform: at(-38), offset: 0.69, easing: ease },
      { transform: at(0), offset: 1 },
    ],
    { duration: 2800 * motionScale(), fill: 'forwards' },
  )
  printing = [roll]
  el.classList.remove('is-waiting')
  await roll.finished.catch(() => {})
  if (gone || phase.value !== 'booth') return
  // Se suelta: baja un poco y queda ladeada.
  printing.push(
    el.animate([{ transform: at(0) }, { transform: at(10, -5), offset: 0.7 }, { transform: at(8, -4) }], {
      duration: 320 * motionScale(),
      easing: 'cubic-bezier(.3,.1,.3,1)',
      fill: 'forwards',
    }),
  )
}

async function open() {
  if (phase.value !== 'booth') return
  void music?.play() // dentro del toque: así iOS sí deja sonar
  phase.value = 'leaving'
  timers.push(
    setTimeout(
      async () => {
        printing.forEach((a) => a.cancel())
        phase.value = 'in'
        await nextTick()
        heading.value?.focus({ preventScroll: true })
      },
      reduced.value ? 120 : 260 * motionScale(),
    ),
  )
}

onMounted(() => {
  if (phase.value === 'booth') void print()
})
onBeforeUnmount(() => {
  gone = true
  timers.forEach(clearTimeout)
  printing.forEach((a) => a.cancel())
})
</script>

<template>
  <div class="pb" :class="`pb--${phase}`">
    <div v-if="phase !== 'in'" class="pb__booth">
      <p class="pb__over" data-text="title">{{ title }}</p>
      <h1 class="pb__names" data-text="name">{{ names }}</h1>
      <button type="button" class="pb__cabin" :aria-label="enter" @click="open">
        <span class="pb__box">
          <img v-if="frame" :src="frame" alt="" class="pb__frame" />
          <span class="pb__slot" aria-hidden="true" />
          <span class="pb__clip" aria-hidden="true">
            <span ref="strip" class="pb__strip pb__strip--booth">
              <img v-for="(src, i) in photos" :key="i" :src="src" alt="" decoding="async" />
              <span class="pb__note">{{ shortDate }}</span>
            </span>
          </span>
          <img v-if="bow" :src="bow" alt="" class="pb__bow" />
        </span>
        <span class="pb__enter" data-text="button">{{ enter }}</span>
      </button>
    </div>

    <div v-else class="pb__hero">
      <h1 ref="heading" class="pb__names pb__names--hero" data-text="name" tabindex="-1">
        {{ names }}
      </h1>
      <div class="pb__collage">
        <img
          v-if="longBow"
          :src="longBow"
          alt=""
          class="pb__layer pb__longbow"
          :style="{ animationDelay: motionTime(0) }"
        />
        <img
          v-if="oval"
          :src="oval"
          alt=""
          class="pb__layer pb__oval"
          :style="{ animationDelay: motionTime(0.12) }"
        />
        <p class="pb__layer pb__std" :style="{ animationDelay: motionTime(0.4) }">
          <span
            v-for="(word, i) in words"
            :key="i"
            :class="`pb__word pb__word--${i}`"
            data-text="subtitle"
            >{{ word }}</span
          >
          <span v-if="shortDate" class="pb__date" data-text="date" :aria-label="spokenDate">{{
            shortDate
          }}</span>
        </p>
        <span
          v-if="photos.length"
          class="pb__layer pb__strip pb__strip--hero"
          aria-hidden="true"
          :style="{ animationDelay: motionTime(0.12) }"
        >
          <img v-for="(src, i) in photos" :key="i" :src="src" alt="" decoding="async" />
          <span class="pb__note">{{ names }}</span>
        </span>
        <img
          v-if="ribbon"
          :src="ribbon"
          alt=""
          class="pb__layer pb__ribbon"
          :style="{ animationDelay: motionTime(0.45) }"
        />
        <img
          v-if="lily"
          :src="lily"
          alt=""
          class="pb__layer pb__lily"
          :style="{ animationDelay: motionTime(0.35) }"
        />
        <span class="pb__layer pb__locket" :style="{ animationDelay: motionTime(0.55) }">
          <img v-if="locket" :src="locket" alt="" />
          <span
            v-for="(letter, i) in locket ? initials : []"
            :key="i"
            :class="`pb__initial pb__initial--${i}`"
            aria-hidden="true"
            :style="{ animationDelay: motionTime(0.85) }"
            >{{ letter }}</span
          >
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pb {
  container-type: inline-size;
  text-align: center;
}
.pb__over {
  margin: 0;
  font-family: var(--t-title-font, var(--font-serif));
  font-size: calc(clamp(0.68rem, 3cqi, 0.8rem) * var(--t-title-size, 1));
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
.pb__names {
  margin: 0;
  padding: 0 0.2em;
  font-family: var(--t-name-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.1rem, 11.5cqi, 3rem) * var(--t-name-size, 1));
  line-height: 1.25;
  color: var(--t-name-color, var(--color-caligrafia));
  outline: none;
}

/* Vista A: la cabina ocupa la pantalla. */
.pb__booth {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100svh - 2 * var(--section-gap, 1rem));
  gap: 0.2rem;
  transition: opacity calc(0.2s * var(--motion-scale)) ease;
}
.pb--leaving .pb__booth {
  opacity: 0;
}
.pb__cabin {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.6rem;
  margin-top: 2.4rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.pb__box {
  position: relative;
  display: block;
  /* En pantallas bajas manda el alto, para que quepan el título y el llamado. */
  width: min(52cqi, 13.4rem, 26svh);
  aspect-ratio: 540 / 1100;
}
.pb__frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
  filter: var(--shadow-object);
}
/* La placa con su ranura casi negra, a un décimo del borde de arriba del panel. */
.pb__slot {
  position: absolute;
  left: 22%;
  right: 22%;
  top: 14%;
  height: 0.34rem;
  border-radius: 2px;
  background: #1d1612;
  box-shadow:
    0 0 0 4px var(--color-accent-soft),
    0 0 0 5px color-mix(in srgb, var(--color-accent) 60%, #4a3420),
    0 3px 6px 3px rgb(60 40 20 / 0.25);
}
/* Solo recorta arriba (la hendidura): así no corta la sombra ni las esquinas al girar. */
.pb__clip {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(14% + 0.18rem);
  bottom: 0;
  clip-path: inset(0 -3rem -5rem -3rem);
}
.pb__strip {
  display: grid;
  gap: 4px;
  padding: 6px 5px 0;
  background: #fdfbf8;
  box-shadow: var(--shadow-card);
}
.pb__strip img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  filter: grayscale(1) contrast(1.06);
}
.pb__strip--booth {
  position: absolute;
  top: 0;
  left: 50%;
  width: 46%;
  transform: translate(-50%, 8%) rotate(-4deg);
}
.pb__strip.is-waiting {
  opacity: 0;
}
.pb__note {
  display: block;
  overflow: hidden;
  padding: 0.3rem 0 0.55rem;
  font-family: var(--font-serif);
  font-size: 0.4rem;
  letter-spacing: 0.06em;
  white-space: nowrap;
  color: var(--color-tinta-suave);
}
.pb__bow {
  position: absolute;
  left: 50%;
  top: 0;
  width: 66%;
  transform: translate(-50%, -52%);
  filter: drop-shadow(0 6px 7px rgb(80 55 35 / 0.25));
}
.pb__enter {
  font-family: var(--t-button-font, var(--font-serif));
  font-size: calc(0.72rem * var(--t-button-size, 1));
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--t-button-color, var(--color-text));
  animation: pb-beat calc(2.4s * var(--motion-scale)) ease-in-out infinite;
}
.pb__cabin:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 0.5rem;
}
@keyframes pb-beat {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

/* Vista B: el collage, por porcentajes de un cuadro. */
.pb__names--hero {
  animation: pb-in calc(0.5s * var(--motion-scale)) var(--ease-out) both;
}
.pb__collage {
  position: relative;
  width: min(100%, 26rem);
  margin: 0.4rem auto 0;
  aspect-ratio: 1 / 1.16;
  container-type: inline-size;
}
.pb__layer {
  position: absolute;
  margin: 0;
  animation: pb-in calc(0.55s * var(--motion-scale)) var(--ease-out) both;
}
.pb__longbow {
  z-index: 1;
  left: 46%;
  top: 0;
  width: 40%;
  rotate: 4deg;
  filter: var(--shadow-object);
}
.pb__oval {
  z-index: 2;
  left: 0;
  top: 9%;
  width: 70%;
  filter: var(--shadow-object);
}
.pb__std {
  z-index: 3;
  left: 6%;
  top: 25%;
  display: grid;
  width: 58%;
  justify-items: center;
  font-family: var(--t-subtitle-font, var(--font-script));
  font-size: calc(13cqi * var(--t-subtitle-size, 1));
  line-height: 0.92;
  color: var(--t-subtitle-color, var(--color-caligrafia));
}
/* Acomodo que dejó el cliente en el gestor, en medidas del collage para que no cambie con la pantalla. */
.pb__word--0 {
  translate: calc(-18% - 1.2cqi) 4.3cqi;
}
.pb__word--1 {
  font-size: 0.66em;
  translate: calc(4% + 0.9cqi) 5.9cqi;
}
.pb__word--2 {
  translate: calc(16% + 1.2cqi) 9.6cqi;
}
.pb__date {
  margin-top: 0.75em;
  translate: 3.3cqi 10.8cqi;
  font-family: var(--t-date-font, var(--font-serif));
  font-size: calc(6.4cqi * var(--t-date-size, 1));
  letter-spacing: 0.06em;
  color: var(--t-date-color, var(--color-text));
}
.pb__strip--hero {
  z-index: 4;
  right: 5%;
  top: 13%;
  width: 27%;
  rotate: 9deg;
}
.pb__ribbon {
  z-index: 5;
  right: -2%;
  top: 66%;
  width: 66%;
  filter: drop-shadow(0 6px 6px rgb(80 55 35 / 0.18));
}
.pb__lily {
  z-index: 6;
  left: -3%;
  bottom: 0;
  width: 42%;
  filter: var(--shadow-object);
}
.pb__locket {
  z-index: 7;
  left: 31%;
  bottom: 1%;
  width: 45%;
}
.pb__locket img {
  display: block;
  width: 100%;
  filter: var(--shadow-object);
}
.pb__initial {
  position: absolute;
  top: 56%;
  translate: -50% -50%;
  font-family: var(--font-script);
  font-size: 9cqi;
  line-height: 1;
  color: var(--color-caligrafia);
  animation: pb-fade calc(0.35s * var(--motion-scale)) ease both;
}
.pb__initial--0 {
  left: 24%;
}
.pb__initial--1 {
  left: 76%;
}
/* translate y scale sueltos, para no pisar el rotate de cada capa. */
@keyframes pb-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes pb-fade {
  from {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pb__enter {
    animation: none;
  }
  .pb__layer,
  .pb__names--hero,
  .pb__initial {
    animation: pb-fade 0.15s ease both;
    animation-delay: 0s !important;
  }
  .pb__booth {
    transition-duration: 0.12s;
  }
}
</style>
