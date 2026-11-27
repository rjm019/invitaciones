<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import RibbonBow from '@/components/ui/RibbonBow.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useEvent } from '@/composables/useEvent'
import { useInvitation } from '@/composables/useInvitation'
import { useMonogram } from '@/composables/useMonogram'
import { motionScale } from '@/composables/useMotionScale'
import { useMusic } from '@/composables/useMusic'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { dateParts } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import sprigUrl from '@/themes/_shared/assets/gypsophila.svg?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Portada "sobre con listón" (`sobre-liston`): un sobre vertical de papel con grano, cerrado
 * con un listón de satén de lado a lado, a la altura de la punta de la solapa, y su moño de
 * satén alrededor del lacre (monograma; `XV` si el tema lo pide con `--seal-initials`), con una
 * ramita de nube asomando detrás, arriba a la izquierda. Encima, un círculo oscuro translúcido
 * con ▶ y, abajo, el rótulo «Para ti» con el texto del botón. Mientras está cerrado la página
 * no se mueve (ni con el dedo ni con las teclas). Al tocar empieza la música y:
 *
 * 1. el ▶ y los rótulos se desvanecen, el moño se afloja y el listón baja resbalando hasta el
 *    pie del sobre;
 * 2. el lacre y la ramita se desvanecen;
 * 3. la solapa abre sobre su bisagra de arriba (rotateX hacia atrás, con perspectiva propia);
 * 4. la tarjeta (la foto de la portada) sube fuera del sobre;
 * 5. el sobre baja y se desvanece mientras la tarjeta se asienta; al terminar, si la portada
 *    ya no ocupa la pantalla, la tarjeta se acomoda arriba con un deslizamiento (FLIP).
 *
 * Abierta: la foto arriba, el subtítulo en versalitas («mis XV»), el nombre de la festejada
 * que se escribe letra a letra (cada letra aparece con opacity y scale, una tras otra, sin
 * animar trazos) y la fecha larga. Todo sale del evento. Solo transform y opacity. Con "menos
 * movimiento" ya aparece abierta y quieta; en el gestor se ve abierta, salvo en "Ver como
 * invitado". Sirve en cualquier tema: el papel sale de la paleta y las piezas son ranuras
 * (`tarjeta`, `lacre`, `flores`, `papel`).
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const music = useMusic()
const invitation = useInvitation()
const reduced = useReducedMotion()
const preview = usePreview()

type Phase = 'closed' | 'opening' | 'open'
const phase = ref<Phase>(
  !reduced.value || !!preview.value ? (preview.value?.envelopeOpen ? 'open' : 'closed') : 'open',
)
useScrollLock(() => phase.value === 'closed' || phase.value === 'opening', { strict: true })

const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const settle = ref<number | null>(null)

const decor = computed(() => props.section.decor)
const paper = computed(() => decorOr(decor.value, 'paper', null))
const sprig = computed(() => decorOr(decor.value, 'flowers', sprigUrl))
// La foto de la tarjeta: la `imagen` de la portada o, si no hay, la ranura `tarjeta`.
const photo = computed(
  () => resolveAsset.value(props.section.image ?? null) ?? decorOr(decor.value, 'card', null),
)
const stageStyle = computed(() => ({
  ...(paper.value ? { '--rl-paper-img': `url("${paper.value.replace(/"/g, '%22')}")` } : {}),
  ...(settle.value !== null ? { '--rl-settle': `${settle.value}px` } : {}),
}))

const monogram = useMonogram(() => props.section.initials)
// `--seal-initials` (token del tema, p. ej. 'XV' en seda) es el lacre por defecto; si la portada
// trae `iniciales`, mandan esas. Sin token (otros temas) salen las del monograma, como siempre.
const themeInitials = ref('')
// Otros tokens del lacre del tema: `--seal-tone: gold` (por defecto, borgoña) y `--seal-serif`
// (las letras en texto con serif, en lugar del monograma caligráfico).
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
const family = computed(() => invitation?.invitation.value?.label ?? null)

const name = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || event.value.title,
)
// El nombre en palabras (no se parten) y letras con su turno: cada una aparece tras la anterior.
const words = computed(() => {
  let turn = 0
  return name.value
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => Array.from(word).map((ch) => ({ ch, turn: turn++ })))
})
const letterCount = computed(() => words.value.reduce((n, w) => n + w.length, 0))
const longestWord = computed(() => Math.max(1, ...words.value.map((w) => w.length)))
const cardStyle = computed(() => ({
  '--rl-chars': String(longestWord.value),
  '--rl-n': String(letterCount.value),
}))

// «Sábado 30 de enero · 2027»
const date = computed(() => {
  if (!event.value.starts_at) return ''
  const p = dateParts(event.value.starts_at, event.value.timezone)
  const weekday = p.weekday ? p.weekday.charAt(0).toUpperCase() + p.weekday.slice(1) : ''
  return [[weekday, p.day, 'de', p.month].filter(Boolean).join(' '), p.year]
    .filter(Boolean)
    .join(' · ')
})

const timers: ReturnType<typeof setTimeout>[] = []
const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms * motionScale()))

async function finish() {
  if (phase.value === 'open') return
  const before = stage.value?.getBoundingClientRect().top ?? 0
  phase.value = 'open'
  await nextTick()
  const after = stage.value?.getBoundingClientRect().top ?? 0
  // Al acortarse la portada, la tarjeta sube a su lugar: se desliza en vez de saltar.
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
  // por si animationend no llega (todo dura ~5.2 s a velocidad 1)
  later(5500, () => void finish())
}
function onCardEnd(e: AnimationEvent) {
  if (e.animationName.includes('rl-card')) void finish()
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <div ref="root" class="rl" :class="[`rl--${phase}`, { 'rl--calm': reduced }]">
    <div
      ref="stage"
      class="rl__stage"
      :class="{ 'is-settling': settle !== null }"
      :style="stageStyle"
      :data-open="phase === 'closed' ? '' : undefined"
      @click="open"
    >
      <!-- El fondo del sobre (el lado de adentro). -->
      <div v-if="phase !== 'open'" class="rl__back" aria-hidden="true"><span class="rl__body" /></div>

      <!-- La tarjeta: la portada. Guardada adentro del sobre hasta que sube. -->
      <div class="rl__card paper-deckle" :style="cardStyle" @animationend="onCardEnd">
        <div v-if="photo" class="rl__photo" :style="{ backgroundImage: `url('${photo}')` }" />
        <div class="rl__text">
          <p v-if="event.subtitle" class="rl__subtitle" data-text="subtitle">{{ event.subtitle }}</p>
          <h1 class="rl__name" data-text="name" :aria-label="name">
            <span aria-hidden="true">
              <template v-for="(word, w) in words" :key="w">
                <span class="rl__word"
                  ><span
                    v-for="l in word"
                    :key="l.turn"
                    class="rl__letter"
                    :style="{ '--i': String(l.turn) }"
                    >{{ l.ch }}</span
                  ></span
                >{{ w < words.length - 1 ? ' ' : '' }}
              </template>
            </span>
          </h1>
          <p v-if="date" class="rl__date" data-text="date">{{ date }}</p>
        </div>
      </div>

      <!-- Lo de adelante: bolsa, solapa, listón, lacre y ramita. -->
      <div v-if="phase !== 'open'" class="rl__front" aria-hidden="true">
        <div class="rl__pocket"><span class="rl__pocket-paper" /></div>
        <div class="rl__flap">
          <span class="rl__face rl__face--front" />
          <span class="rl__face rl__face--back" />
        </div>
        <div class="rl__ribbon">
          <span class="rl__band" />
          <RibbonBow class="rl__bow" :tied="phase === 'closed'" size="50%" solid />
        </div>
        <img v-if="sprig" class="rl__sprig" :src="sprig" alt="" />
        <span class="rl__seal"
          ><WaxSeal :tone="sealTone" :plain="sealPlain" size="100%" :initials="sealInitials" seed="sobre-liston"
        /></span>
        <div class="rl__labels">
          <p class="rl__to" data-text="to">{{ family ?? 'Para ti' }}</p>
          <p class="rl__hint" data-text="button">{{ section.button ?? 'Toca para abrir' }}</p>
        </div>
      </div>

      <button
        v-if="phase === 'closed' || phase === 'opening'"
        type="button"
        class="rl__play"
        :aria-label="section.button ?? 'Toca para abrir'"
        :tabindex="phase === 'closed' ? 0 : -1"
        @click.stop="open"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
/*
 * Medidas: el escenario es el sobre y, a la vez, la tarjeta ya abierta: ancho W (100cqi del
 * escenario) y alto 1.515 W (proporción 0.66 de un sobre vertical). La tarjeta cabe adentro
 * del sobre a escala 0.84; al abrir, la bolsa (la V de abajo) llega al 46 % del alto y la
 * solapa (el triángulo de arriba) mide 48 %.
 */
.rl {
  container-type: inline-size;
  display: grid;
  place-content: start center;
  justify-items: center;
  /* lugar para la tarjeta cuando sube por arriba del sobre */
  padding-top: 1rem;
}
.rl--closed,
.rl--opening {
  place-content: center;
  min-height: calc(100svh - 2 * var(--section-gap));
}
.rl__stage {
  --rl-ink: var(--color-text);
  --rl-paper: var(--color-panel-alt, var(--color-paper, #f3eedf));
  --rl-paper-hi: color-mix(in srgb, var(--rl-paper) 55%, #fff);
  --rl-paper-lo: color-mix(in srgb, var(--rl-paper) 82%, var(--rl-ink));
  --rl-edge: color-mix(in srgb, var(--rl-ink) 32%, var(--rl-paper));
  --bow-color: var(--color-accent, var(--color-primary));
  container-type: inline-size;
  position: relative;
  /* el sobre entero cabe a lo alto de la pantalla */
  width: min(100cqi, 21rem, calc((100svh - 9rem) / 1.515));
  aspect-ratio: 33 / 50;
}
.rl--closed .rl__stage {
  cursor: pointer;
}
.rl__stage.is-settling {
  animation: rl-settle calc(1s * var(--motion-scale)) cubic-bezier(0.25, 0.8, 0.25, 1) both;
}
@keyframes rl-settle {
  from {
    transform: translateY(var(--rl-settle, 0));
  }
  to {
    transform: none;
  }
}

/* ------------------------------------------------------------------ el sobre */
.rl__back,
.rl__front {
  position: absolute;
  inset: 0;
}
.rl__back {
  z-index: 1;
}
.rl__front {
  z-index: 3;
  perspective: 1100px;
  perspective-origin: 50% 0;
}
/* Papel con grano: la ranura `papel` o un ruido fino, quieto, sobre el color del tema. */
.rl__body,
.rl__pocket-paper,
.rl__face {
  background:
    var(--rl-paper-img, none) center / cover,
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.2 0 0 0 0 0.25 0 0 0 0.5 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.13'/%3E%3C/svg%3E"),
    linear-gradient(165deg, var(--rl-paper-hi), var(--rl-paper) 45%, var(--rl-paper-lo));
}
.rl__body {
  position: absolute;
  inset: 0;
  box-shadow: 0 1.2rem 2.2rem -0.6rem rgb(0 0 0 / 0.35);
  background-color: var(--rl-paper-lo);
}

/* La bolsa: todo lo que queda bajo las dos diagonales de la V. La sombra sigue su recorte. */
.rl__pocket {
  position: absolute;
  inset: 0;
  z-index: 1;
  filter: drop-shadow(0 -1px 1.5px rgb(0 0 0 / 0.28));
}
.rl__pocket-paper {
  position: absolute;
  inset: 0;
  clip-path: polygon(0 0, 50% 46%, 100% 0, 100% 100%, 0 100%);
}

/* La solapa: un triángulo que gira sobre su orilla de arriba. Afuera, papel; adentro, el forro. */
.rl__flap {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 2;
  width: 100%;
  height: 48%;
  transform-style: preserve-3d;
  transform-origin: 50% 0;
  will-change: transform;
}
.rl__face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
/* Un hilo de sombra en las diagonales: la cara de papel queda un poco más chica que su recorte. */
.rl__face--front {
  background-color: var(--rl-edge);
  background-image: none;
}
.rl__face--front::before {
  content: '';
  position: absolute;
  inset: 0;
  clip-path: polygon(0 0, 100% 0, 50% calc(100% - 1.5px));
  background:
    var(--rl-paper-img, none) center / cover,
    linear-gradient(165deg, var(--rl-paper-hi), var(--rl-paper) 60%, var(--rl-paper-lo));
}
/* El forro (se ve cuando la solapa ya giró): más claro, con sombra hacia la bisagra. */
.rl__face--back {
  transform: rotateX(180deg);
  background:
    linear-gradient(to bottom, rgb(0 0 0 / 0.14), transparent 55%),
    color-mix(in srgb, var(--rl-paper-hi) 75%, #fff);
}

/* El listón de satén de lado a lado, con su moño al centro de la solapa. */
.rl__ribbon {
  position: absolute;
  left: 0;
  top: 46%;
  z-index: 4;
  width: 100%;
  height: 0;
}
.rl__band {
  position: absolute;
  left: 0;
  right: 0;
  top: -3.2cqi;
  height: 6.4cqi;
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--bow-color) 78%, #000),
    color-mix(in srgb, var(--bow-color) 70%, #fff) 38%,
    var(--bow-color) 62%,
    color-mix(in srgb, var(--bow-color) 78%, #000)
  );
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.3);
}
.rl__bow {
  position: absolute;
  left: 50%;
  top: 0;
  translate: -50% -45%;
}

/* El lacre en la punta de la solapa y la ramita que sale junto a él. */
.rl__seal {
  position: absolute;
  left: 50%;
  top: 46%;
  z-index: 6;
  width: 24cqi;
  translate: -50% -50%;
  display: block;
}
.rl__sprig {
  position: absolute;
  left: 17%;
  top: 28%;
  z-index: 5;
  width: 36%;
  scale: -1 1;
  pointer-events: none;
}

/* «Para ti» y el texto del botón, abajo en la bolsa. */
.rl__labels {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 7%;
  z-index: 5;
  display: grid;
  gap: 0.35rem;
  justify-items: center;
  text-align: center;
}
.rl__to,
.rl__hint {
  margin: 0;
  font-family: var(--t-to-font, var(--font-caps));
  color: var(--t-to-color, var(--rl-ink));
  letter-spacing: 0.3em;
  text-transform: uppercase;
}
.rl__to {
  font-size: calc(clamp(0.6rem, 3cqi, 0.72rem) * var(--t-to-size, 1));
  opacity: 0.8;
}
.rl__hint {
  font-family: var(--t-button-font, var(--font-caps));
  color: var(--t-button-color, var(--rl-ink));
  font-size: calc(clamp(0.66rem, 3.4cqi, 0.8rem) * var(--t-button-size, 1));
}

/* El círculo oscuro translúcido con ▶, para tocar. */
.rl__play {
  position: absolute;
  left: 50%;
  top: 66%;
  z-index: 8;
  display: grid;
  place-items: center;
  width: 22cqi;
  aspect-ratio: 1;
  translate: -50% -50%;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-night, #2a1520) 62%, transparent);
  color: var(--color-on-night, #fff);
  cursor: pointer;
  animation: rl-call calc(2.4s * var(--motion-scale)) ease-in-out infinite;
}
.rl__play svg {
  width: 46%;
  fill: currentColor;
  /* el triángulo se ve centrado (su peso queda a la izquierda) */
  translate: 6% 0;
}
.rl__play:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 3px;
}
@keyframes rl-call {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.07);
  }
}

/* ------------------------------------------------------------------ la tarjeta */
.rl__card {
  position: absolute;
  inset: 0;
  z-index: 2;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  padding: 6cqi 6cqi 7cqi;
  text-align: center;
  background: var(--color-paper, #f3eedf);
  box-shadow: 0 0.6rem 1.6rem rgb(0 0 0 / 0.25);
}
.rl--closed .rl__card,
.rl--opening .rl__card {
  transform: translateY(6%) scale(0.84);
}
.rl__photo {
  flex: 0 0 56%;
  background-position: center;
  background-size: cover;
}
.rl__text {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2cqi;
  min-height: 0;
}
.rl__subtitle {
  margin: 0;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-size: calc(3.6cqi * var(--t-subtitle-size, 1));
  letter-spacing: 0.34em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--rl-ink));
}
.rl__name {
  max-width: 100%;
  margin: 0;
  font-family: var(--t-name-font, var(--font-script));
  font-weight: 400;
  font-size: min(
    calc(24cqi * var(--t-name-size, 1)),
    calc(150cqi * var(--t-name-size, 1) / var(--rl-chars, 1))
  );
  line-height: 1.1;
  color: var(--t-name-color, var(--color-accent, var(--color-primary)));
}
.rl__word {
  display: inline-block;
  white-space: nowrap;
}
.rl__date {
  margin: 0;
  font-family: var(--t-date-font, var(--font-serif));
  font-size: calc(4.4cqi * var(--t-date-size, 1));
  letter-spacing: 0.06em;
  color: var(--t-date-color, var(--rl-ink));
}

/* El nombre se escribe: cada letra aparece (opacity + scale) tras la anterior, desde que abre. */
.rl__letter {
  display: inline-block;
  white-space: pre;
  opacity: 0;
  transform: scale(0.6);
  transform-origin: 50% 80%;
}
.rl--open .rl__letter {
  animation: rl-write calc(0.55s * var(--motion-scale)) var(--ease-out)
    calc((0.25s + var(--i) * 0.11s) * var(--motion-scale)) both;
}
.rl__subtitle,
.rl__date {
  opacity: 0;
}
.rl--open .rl__subtitle {
  animation: rl-fade-in calc(0.8s * var(--motion-scale)) ease-out calc(0.1s * var(--motion-scale)) both;
}
.rl--open .rl__date {
  animation: rl-fade-in calc(0.9s * var(--motion-scale)) ease-out
    calc((0.6s + var(--rl-n) * 0.11s) * var(--motion-scale)) both;
}
@keyframes rl-write {
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes rl-fade-in {
  to {
    opacity: 1;
  }
}
/* "Menos movimiento": todo a la vista y quieto. */
.rl--calm .rl__letter,
.rl--calm .rl__subtitle,
.rl--calm .rl__date {
  animation: none;
  opacity: 1;
  transform: none;
}

/*
 * Al abrir (a velocidad 1): 0 a 0.35 s el ▶ y los rótulos se van; el moño se afloja y de 0.4 a
 * 1.6 s el listón baja resbalando al pie; de 1.4 a 2 s el lacre y la ramita se desvanecen; de
 * 1.9 a 3.1 s la solapa abre; de 2.6 a 5.2 s la tarjeta sube y se asienta (pasa al frente a
 * mitad del camino); de 3.7 a 4.8 s el sobre baja y se desvanece.
 */
.rl--opening .rl__play,
.rl--opening .rl__labels {
  animation: rl-fade calc(0.35s * var(--motion-scale)) ease-in forwards;
}
.rl--opening .rl__ribbon {
  animation: rl-slip calc(1.2s * var(--motion-scale)) cubic-bezier(0.55, 0, 0.8, 0.4)
    calc(0.4s * var(--motion-scale)) forwards;
}
.rl--opening .rl__seal,
.rl--opening .rl__sprig {
  animation: rl-fade calc(0.6s * var(--motion-scale)) ease-in calc(1.4s * var(--motion-scale)) forwards;
}
.rl--opening .rl__flap {
  animation: rl-flap calc(1.2s * var(--motion-scale)) cubic-bezier(0.5, 0, 0.2, 1)
    calc(1.9s * var(--motion-scale)) forwards;
}
.rl--opening .rl__card {
  animation: rl-card calc(2.6s * var(--motion-scale)) cubic-bezier(0.3, 0.6, 0.25, 1)
    calc(2.6s * var(--motion-scale)) both;
}
.rl--opening .rl__back,
.rl--opening .rl__front {
  animation: rl-away calc(1.1s * var(--motion-scale)) ease-in calc(3.7s * var(--motion-scale)) forwards;
}
@keyframes rl-fade {
  to {
    opacity: 0;
  }
}
/* El listón cae hasta el pie del sobre (alto del sobre = 1.515 W, el listón arranca al 46 %). */
@keyframes rl-slip {
  to {
    transform: translateY(80cqi);
    opacity: 0.85;
  }
}
/* La solapa gira hacia atrás sobre su bisagra y, ya de espaldas, se desvanece. */
@keyframes rl-flap {
  0% {
    transform: rotateX(0deg);
  }
  70% {
    transform: rotateX(-165deg);
    opacity: 1;
  }
  100% {
    transform: rotateX(-180deg);
    opacity: 0;
  }
}
@keyframes rl-card {
  0% {
    transform: translateY(6%) scale(0.84);
    z-index: 2;
  }
  45% {
    transform: translateY(-14%) scale(0.9);
    z-index: 2;
  }
  46% {
    z-index: 5;
  }
  100% {
    transform: none;
    z-index: 5;
  }
}
@keyframes rl-away {
  to {
    transform: translateY(30%);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rl__play {
    animation: none;
  }
  .rl__letter,
  .rl__subtitle,
  .rl__date {
    animation: none !important;
    opacity: 1;
    transform: none;
  }
}
</style>
