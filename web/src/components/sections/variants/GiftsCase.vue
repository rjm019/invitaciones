<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useClipboard } from '@/composables/useClipboard'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { decorOr } from '@/services/decorService'
import { groupDigits, storeMonogram, storeNumberLabel } from '@/services/giftService'
import { motionTime } from '@/services/effectsService'
import { vReveal } from '@/directives/reveal'
import starUrl from '@/themes/_shared/assets/estrella.svg?url'
import paperUrl from '@/themes/_shared/assets/papel-algodon.webp?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Mesa de regalos con estuche ("estuche"), directo sobre la página: el `titulo` escrito en arco
 * (SVG `textPath`, quieto) alrededor de la mitad de arriba de un estuche de regalo (ranura
 * `estuche`, `imagen_estuche`; sin ella, `estuche-regalo.webp`; con `ninguna`, el título va
 * recto), con estrellas que titilan a su alrededor (ranuras `estrella` y `estrella_cinco`), y el
 * `texto` debajo. Efectos: `destello` (reflejo sobre el estuche y los lacres) y
 * `lacre_estampado`. El texto del arco se ajusta a su largo; si ya no cabe, lo que sobra baja en una línea
 * recta. El título real va una sola vez para el lector de pantalla. Se ve completa aun sin
 * tiendas ni lluvia de sobres.
 *
 * Cada tienda y la transferencia son un sobrecito del color `sobre` con puntos dorados y lacre
 * que gira al tocarlo (misma lógica que `volteo`): el dorso de papel enseña el número de evento
 * o la cuenta (de 4 en 4) con "Copiar" y "Ver mesa". El frente es un botón con aria-pressed, el
 * dorso tiene "Ocultar" y la cara que no se ve queda inerte. Con menos movimiento, las caras se
 * funden. Por el enlace general los datos bancarios no llegan (GiftPrivacy los quita en el
 * servidor): ese sobre no gira y avisa dónde están. Con la ranura `sobre_cerrado` el frente es
 * esa foto (3:2, recortada si la tarjeta crece), con el lacre en la punta de la solapa y el
 * nombre abajo; con `lacre`, los lacres son esa foto. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const { copied, copy } = useClipboard()
const reduced = useReducedMotion()

const root = ref<HTMLElement | null>(null)
const seen = useInView(root, { threshold: 0.15 })
const shown = computed(() => reduced.value || seen.value)

const title = computed(() => props.section.title ?? 'Mesa de regalos')
const button = computed(() => props.section.button ?? 'Ver mesa')
const has = (effect: string) => props.section.effects.includes(effect)
const gift = computed(() =>
  decorOr(props.section.decor, 'gift_case', resolveAsset.value('estuche-regalo.webp')),
)
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })
// Las estrellas alrededor del estuche: lugar y ancho en % del bloque, ritmo y desfase (s) y giro.
const SKY = [
  { x: 11, y: 52, size: 9, time: 3.4, delay: -0.4, turn: -14, five: true },
  { x: 19, y: 34, size: 4.5, time: 2.8, delay: -1.7, turn: 12, five: false },
  { x: 77, y: 32, size: 6, time: 3.9, delay: -1.1, turn: 18, five: false },
  { x: 82, y: 56, size: 8, time: 3.1, delay: -2.3, turn: -10, five: true },
  { x: 14, y: 82, size: 5, time: 4.1, delay: -0.8, turn: 20, five: false },
  { x: 79, y: 84, size: 4, time: 3.3, delay: -2.8, turn: -18, five: false },
]
const sky = computed(() => {
  const four = decorOr(props.section.decor, 'star', starUrl)
  const five = decorOr(props.section.decor, 'star_five', four)
  return SKY.flatMap((s) => {
    const src = s.five ? five : four
    return src ? [{ ...s, src }] : []
  })
})
// Fotos del frente (sobre cerrado, 3:2) y del lacre; sin ranura, el sobre y el lacre dibujados.
const picture = computed(() => decorOr(props.section.decor, 'envelope_closed', null))
const seal = computed(() => decorOr(props.section.decor, 'seal', null))
const frontStyle = computed(() =>
  picture.value
    ? { backgroundImage: `url("${picture.value.replace(/"/g, '%22')}")` }
    : undefined,
)

/*
 * El arco mide 565 unidades (radio 150, 216°): con ~0.82 del tamaño de letra por carácter en
 * versalitas, la letra baja de 21 a 13; más allá de ARC_CHARS, el resto va en una línea.
 */
const ARC_SPACE = 540
const CHAR_WIDTH = 0.82
const ARC_CHARS = 46
const arc = computed(() => {
  let text = title.value.trim()
  let rest = ''
  if (text.length > ARC_CHARS + 4) {
    const cut = text.lastIndexOf(' ', ARC_CHARS)
    const at = cut > 0 ? cut : ARC_CHARS
    rest = text.slice(at).trim()
    text = text.slice(0, at).trim()
  }
  const length = Math.max(1, text.length) * CHAR_WIDTH
  const size = Math.min(21, Math.max(13, ARC_SPACE / length))
  // Cuánto puede agrandarla la invitación (`titulo_tamano`) sin salirse del arco.
  const room = Math.max(1, ARC_SPACE / (length * size))
  return { text, rest, style: { '--gcs-size': `${size.toFixed(2)}px`, '--gcs-room': room.toFixed(3) } }
})

const stores = computed(() =>
  (event.value.gifts?.stores ?? []).map((store, i) => ({
    ...store,
    id: `store-${i}`,
    initial: storeMonogram(store),
    numberLabel: storeNumberLabel(store),
  })),
)
// Solo la tarjeta de transferencia de la propia mesa: la lluvia de sobres es otra sección y no se repite aquí.
const envelope = computed(() => event.value.gifts?.envelope ?? null)
const uid = `gcs-${useId()}`
const paperStyle = { '--gcs-tex': `url("${paperUrl.replace(/"/g, '%22')}")` }

const open = reactive<Record<string, boolean>>({})
const faces = new Map<string, HTMLElement>()
const keep = (id: string) => (el: unknown) => {
  if (el instanceof HTMLElement) faces.set(id, el)
  else faces.delete(id)
}
const toggle = (id: string) => {
  open[id] = !open[id]
  // El foco sigue a la cara que se ve: el primer control del dorso o el botón del frente.
  void nextTick(() =>
    faces
      .get(`${id}-${open[id] ? 'back' : 'front'}`)
      ?.querySelector<HTMLElement>('button, a')
      ?.focus({ preventScroll: true }),
  )
}
// Un toque en el papel del dorso (fuera de sus botones) lo vuelve a girar.
const onBack = (id: string, e: MouseEvent) => {
  if (!(e.target as HTMLElement).closest('a, button')) toggle(id)
}
</script>

<template>
  <div ref="root" class="gcs" :class="{ 'is-in': shown }" :style="paperStyle">
    <div class="gcs__bloom" :class="{ 'has-gift': !!gift }">
      <!-- Lo que se mueve es el envoltorio; la sombra va en la foto, que está quieta. -->
      <span v-if="gift" class="gcs__bud">
        <img :src="gift" alt="" class="gcs__gift" draggable="false" loading="lazy" decoding="async" />
        <span v-if="has('metal-glint')" class="fx-glint" :style="glint(gift)" />
      </span>
      <template v-if="gift">
        <span
          v-for="(s, i) in sky"
          :key="i"
          class="gcs__spark"
          aria-hidden="true"
          :style="{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}%`,
            animationDuration: motionTime(s.time),
            animationDelay: motionTime(s.delay),
          }"
        >
          <img :src="s.src" alt="" draggable="false" loading="lazy" :style="{ rotate: `${s.turn}deg` }" />
        </span>
      </template>
      <h2 class="gcs__title" data-text="title" :style="arc.style">
        <template v-if="gift">
          <span class="gcs__read">{{ title }}</span>
          <svg class="gcs__arc" viewBox="0 14 360 298" aria-hidden="true" focusable="false">
            <path :id="`${uid}-arc`" d="M37.34 232.35A150 150 0 1 1 322.66 232.35" fill="none" />
            <text class="gcs__arc-text" text-anchor="middle">
              <textPath :href="`#${uid}-arc`" startOffset="50%">{{ arc.text }}</textPath>
            </text>
          </svg>
          <span v-if="arc.rest" class="gcs__rest" aria-hidden="true">{{ arc.rest }}</span>
        </template>
        <template v-else>{{ title }}</template>
      </h2>
    </div>

    <p v-if="section.text" class="gcs__text" data-text="text">{{ section.text }}</p>

    <ul v-if="stores.length || envelope" class="gcs__cards" :class="{ 'gcs__cards--photo': picture }">
      <li v-for="store in stores" :key="store.id" class="gcs__item">
        <div class="gcs__card" :class="{ 'is-open': open[store.id] }">
          <div class="gcs__inner">
            <div
              :ref="keep(`${store.id}-front`)"
              class="gcs__face gcs__face--front"
              :class="{ 'is-photo': picture }"
              :style="frontStyle"
              :inert="open[store.id] || undefined"
            >
              <svg v-if="!picture" class="gcs__stitch" aria-hidden="true"><rect width="100%" height="100%" /></svg>
              <svg v-if="!picture" class="gcs__flap" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path class="gcs__flap-shade" d="M0 0H100L50 106Z" />
                <path class="gcs__flap-paper" d="M0 0H100L50 100Z" />
                <path class="gcs__dots" d="M4 3L50 92L96 3" />
              </svg>
              <span class="gcs__seal" aria-hidden="true">
                <span v-reveal="has('seal-stamp')" class="gcs__press" data-fx-stamp>
                  <WaxSeal :initials="store.initial" size="3.4rem" tone="gold" :seed="store.id" :image="seal" />
                  <span v-if="seal && has('metal-glint')" class="fx-glint" :style="glint(seal)" />
                </span>
              </span>
              <h3 class="gcs__name" data-text="store">{{ store.name }}</h3>
              <p v-if="store.note" class="gcs__note" data-text="store">{{ store.note }}</p>
              <button
                type="button"
                class="gcs__toggle"
                :aria-pressed="!!open[store.id]"
                :aria-controls="`${uid}-${store.id}`"
                :aria-label="`Ver los datos de ${store.name}`"
                @click="toggle(store.id)"
              >
                Toca para ver los datos
              </button>
            </div>
            <div
              :id="`${uid}-${store.id}`"
              :ref="keep(`${store.id}-back`)"
              class="gcs__face gcs__face--back"
              :inert="!open[store.id] || undefined"
              @click="onBack(store.id, $event)"
            >
              <p class="gcs__label">{{ store.name }}</p>
              <template v-if="store.event_number">
                <p class="gcs__kicker">{{ store.numberLabel }}</p>
                <p class="gcs__number">{{ store.event_number }}</p>
                <button
                  type="button"
                  class="gcs__copy"
                  :aria-label="`Copiar el ${store.numberLabel.toLowerCase()} ${store.event_number}`"
                  @click="copy(store.event_number, store.id)"
                >
                  <AppIcon name="copy" /> {{ copied === store.id ? 'Copiado' : 'Copiar' }}
                </button>
              </template>
              <a
                v-if="store.url"
                :href="store.url"
                class="gcs__button inv-btn"
                data-text="button"
                target="_blank"
                rel="noopener"
                :aria-label="`${button}: ${store.name}`"
              >
                {{ button }}
              </a>
              <button
                type="button"
                class="gcs__hide"
                :aria-pressed="!!open[store.id]"
                :aria-label="`Ocultar los datos de ${store.name}`"
                @click="toggle(store.id)"
              >
                Ocultar
              </button>
            </div>
          </div>
        </div>
      </li>

      <li v-if="envelope" class="gcs__item">
        <div class="gcs__card" :class="{ 'is-open': open.transfer, 'is-fixed': !envelope.account }">
          <div class="gcs__inner">
            <div
              :ref="keep('transfer-front')"
              class="gcs__face gcs__face--front"
              :class="{ 'is-photo': picture }"
              :style="frontStyle"
              :inert="open.transfer || undefined"
            >
              <svg v-if="!picture" class="gcs__stitch" aria-hidden="true"><rect width="100%" height="100%" /></svg>
              <svg v-if="!picture" class="gcs__flap" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path class="gcs__flap-shade" d="M0 0H100L50 106Z" />
                <path class="gcs__flap-paper" d="M0 0H100L50 100Z" />
                <path class="gcs__dots" d="M4 3L50 92L96 3" />
              </svg>
              <span class="gcs__seal" aria-hidden="true">
                <span v-reveal="has('seal-stamp')" class="gcs__press" data-fx-stamp>
                  <WaxSeal size="3.4rem" tone="gold" :seed="`${uid}-sobre`" :image="seal" />
                  <span v-if="seal && has('metal-glint')" class="fx-glint" :style="glint(seal)" />
                </span>
              </span>
              <h3 class="gcs__name" data-text="envelope">
                {{ envelope.title || 'Lluvia de sobres' }}
              </h3>
              <p v-if="envelope.text" class="gcs__note" data-text="envelope">{{ envelope.text }}</p>
              <button
                v-if="envelope.account"
                type="button"
                class="gcs__toggle"
                :aria-pressed="!!open.transfer"
                :aria-controls="`${uid}-transfer`"
                aria-label="Ver los datos para la transferencia"
                @click="toggle('transfer')"
              >
                Toca para ver los datos
              </button>
              <p v-else-if="envelope.hidden" class="gcs__private">
                Los datos para tu sobre vienen en tu invitación personal.
              </p>
            </div>
            <div
              v-if="envelope.account"
              :id="`${uid}-transfer`"
              :ref="keep('transfer-back')"
              class="gcs__face gcs__face--back"
              :inert="!open.transfer || undefined"
              @click="onBack('transfer', $event)"
            >
              <p v-if="envelope.bank" class="gcs__label">{{ envelope.bank }}</p>
              <p class="gcs__kicker">Cuenta o CLABE</p>
              <p class="gcs__number" data-text="account">{{ groupDigits(envelope.account) }}</p>
              <p v-if="envelope.holder" class="gcs__holder">{{ envelope.holder }}</p>
              <button
                type="button"
                class="gcs__copy"
                aria-label="Copiar el número de cuenta"
                @click="copy(envelope.account, 'account')"
              >
                <AppIcon name="copy" /> {{ copied === 'account' ? 'Copiado' : 'Copiar' }}
              </button>
              <button
                type="button"
                class="gcs__hide"
                :aria-pressed="!!open.transfer"
                aria-label="Ocultar los datos para la transferencia"
                @click="toggle('transfer')"
              >
                Ocultar
              </button>
            </div>
          </div>
        </div>
        <p v-if="envelope.box" class="gcs__box">También habrá caja para sobres en el salón.</p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.gcs {
  --gcs-env: var(--color-envelope, var(--color-accent-strong, var(--color-primary)));
  --gcs-gold: var(--color-oro-claro, var(--color-oro, var(--color-accent-soft)));
  --gcs-paper: var(--color-paper, var(--color-surface));
  --gcs-ink: var(--color-borgona, var(--color-text));
  --gcs-ink-accent: var(--color-vino, var(--color-borgona, var(--color-text)));
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 1.3rem;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 0.4rem;
  text-align: center;
  color: var(--color-text);
}

/* ---- El estuche y el título en arco ---- */
.gcs__bloom {
  container-type: inline-size;
  position: relative;
  width: min(100%, 23rem);
}
/* El estuche va dentro del arco: el título queda por encima, sin tocarlo. */
.gcs__gift {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 520 / 498;
  filter: drop-shadow(0 4cqi 4cqi rgb(10 0 2 / 0.45));
  user-select: none;
}
.gcs__bud {
  position: absolute;
  top: 19cqi;
  left: 22%;
  width: 56%;
  opacity: 0;
  transform: scale(0.9) rotate(calc(-8deg * var(--tilt-scale, 1)));
  transition:
    opacity calc(0.9s * var(--motion-scale)) ease,
    transform calc(1.2s * var(--motion-scale)) cubic-bezier(0.2, 0.7, 0.2, 1);
}
.gcs.is-in .gcs__bud {
  opacity: 1;
  transform: none;
}
.gcs__spark {
  position: absolute;
  animation: gcs-twinkle calc(3.4s * var(--motion-scale)) ease-in-out infinite;
  pointer-events: none;
}
.gcs__spark img {
  display: block;
  width: 100%;
  height: auto;
}
@keyframes gcs-twinkle {
  50% {
    opacity: 0.25;
    transform: scale(0.75);
  }
}
.gcs__title {
  position: relative;
  margin: 0;
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(1rem * var(--t-title-size, 1));
  line-height: 1.7;
  color: var(--t-title-color, var(--color-primary));
}
.gcs__bloom:not(.has-gift) .gcs__title {
  letter-spacing: 0.28em;
  text-indent: 0.28em;
  text-transform: uppercase;
  text-wrap: balance;
}
.gcs__read {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.gcs__arc {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
.gcs__arc-text {
  fill: currentColor;
  font-size: calc(var(--gcs-size, 18px) * min(var(--t-title-size, 1), var(--gcs-room, 1)));
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
.gcs__rest {
  display: block;
  max-width: 19rem;
  margin: 0.4rem auto 0;
  font-size: 0.8em;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  text-wrap: balance;
}
.gcs__text {
  max-width: 21rem;
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(1.18rem * var(--t-text-size, 1));
  line-height: 1.55;
  text-wrap: balance;
  color: var(--t-text-color, var(--color-text));
}

/* ---- Los sobrecitos que giran ---- */
.gcs__cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.4rem;
  width: min(100%, 19.5rem);
  margin: 0.4rem 0 0;
  padding: 0;
  list-style: none;
}
.gcs__item {
  display: grid;
  gap: 0.7rem;
}
.gcs__card {
  display: grid;
  perspective: 900px;
}
.gcs__inner {
  position: relative;
  display: grid;
  min-height: 13.5rem;
  transform-style: preserve-3d;
  transition: transform calc(0.85s * var(--motion-scale)) cubic-bezier(0.3, 0.7, 0.2, 1.08);
}
.gcs__card.is-open .gcs__inner {
  transform: rotateY(180deg);
}
.gcs__face {
  grid-area: 1 / 1;
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.4rem;
  min-width: 0;
  padding: 1.5rem 1.2rem;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  box-shadow:
    0 1px 2px rgb(10 0 2 / 0.35),
    0 16px 24px -12px rgb(10 0 2 / 0.65);
}
/* El frente: un sobre cerrado, con la solapa en V y puntos dorados por la orilla. */
.gcs__face--front {
  --gcs-flap: 4.6rem;
  align-content: start;
  padding-top: calc(var(--gcs-flap) + 2rem);
  color: var(--gcs-gold);
  background:
    var(--gcs-tex) 0 0 / 16rem repeat,
    linear-gradient(to top left, transparent 49.7%, rgb(0 0 0 / 0.22) 50%, transparent 56%) right
      bottom / 50% 62% no-repeat,
    linear-gradient(to top right, transparent 49.7%, rgb(0 0 0 / 0.22) 50%, transparent 56%) left
      bottom / 50% 62% no-repeat,
    var(--gcs-env);
  background-blend-mode: soft-light, normal, normal, normal;
}
/* El pespunte de la orilla: puntos redondos (SVG quieto, en px). */
.gcs__stitch {
  position: absolute;
  inset: 0.5rem;
  width: calc(100% - 1rem);
  height: calc(100% - 1rem);
  overflow: visible;
  fill: none;
  stroke: var(--gcs-gold);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-dasharray: 0.01 6;
  opacity: 0.85;
  pointer-events: none;
}
.gcs__flap {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: var(--gcs-flap);
  overflow: visible;
}
.gcs__flap-shade {
  fill: rgb(0 0 0 / 0.28);
}
.gcs__flap-paper {
  fill: color-mix(in srgb, var(--gcs-env) 92%, #fff);
}
.gcs__dots {
  fill: none;
  stroke: var(--gcs-gold);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-dasharray: 0.01 6;
  vector-effect: non-scaling-stroke;
}
.gcs__seal {
  position: absolute;
  top: calc(var(--gcs-flap) - 1.9rem);
  left: 50%;
  display: block;
  translate: -50% 0;
}
.gcs__press {
  position: relative;
  display: block;
}
.gcs__seal :deep(.seal) {
  display: block;
}
.gcs__name {
  position: relative;
  margin: 0;
  max-width: 100%;
  font-family: var(--t-store-font, var(--font-script));
  font-weight: 400;
  font-size: calc(2.1rem * var(--t-store-size, 1));
  line-height: 1.15;
  overflow-wrap: anywhere;
  color: var(--t-store-color, var(--gcs-gold));
}
.gcs__note,
.gcs__private {
  position: relative;
  max-width: 30ch;
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1rem;
  line-height: 1.4;
}
/* El botón del frente cubre todo el sobre: se toca donde sea. */
.gcs__toggle {
  margin-top: 0.4rem;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--font-caps);
  font-weight: 600;
  font-size: 0.64rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--gcs-gold);
  cursor: pointer;
}
.gcs__toggle::after {
  content: '';
  position: absolute;
  inset: 0;
}
.gcs__toggle:focus-visible {
  outline: none;
}
.gcs__toggle:focus-visible::after {
  outline: 2px solid var(--gcs-gold);
  outline-offset: 3px;
}
/*
 * Frente en foto: el sobre 3:2 (cover si la tarjeta crece), el lacre en la punta de la solapa
 * (a la mitad) y debajo el nombre.
 */
.gcs__cards--photo {
  width: min(100%, 22rem);
}
.gcs__cards--photo .gcs__card {
  container-type: inline-size;
}
/* 3:2, y crece si lo de alguna cara no cabe */
.gcs__cards--photo .gcs__inner {
  width: 100%;
  min-width: 0;
  aspect-ratio: 3 / 2;
  min-height: auto;
}
.gcs__face--front.is-photo {
  /* la punta de la solapa está a la mitad del alto: un tercio del ancho */
  padding: calc(33.33cqi - 2rem) 1rem 0.7rem;
  gap: 0.15rem;
  background-position: center;
  background-size: cover;
  background-blend-mode: normal;
  background-color: transparent;
}
.gcs__face--front.is-photo .gcs__seal {
  position: static;
  translate: none;
}
.gcs__face--front.is-photo .gcs__name {
  font-size: calc(1.9rem * var(--t-store-size, 1));
  text-shadow: 0 1px 2px rgb(20 0 4 / 0.7);
}
.gcs__face--front.is-photo :is(.gcs__note, .gcs__private, .gcs__toggle) {
  text-shadow: 0 1px 2px rgb(20 0 4 / 0.8);
}
.gcs__face--front.is-photo .gcs__toggle {
  margin-top: 0.15rem;
}
.gcs__cards--photo .gcs__face--back {
  gap: 0.25rem;
  padding-block: 1rem;
}
/* El dorso: papel de algodón con la tinta oscura y un filete dorado. */
.gcs__face--back {
  --color-text: var(--gcs-ink);
  --color-primary: var(--gcs-ink-accent);
  color: var(--gcs-ink);
  background:
    url('../../../effects/assets/textura-algodon.svg') 0 0 / 320px,
    var(--gcs-tex) 0 0 / 16rem repeat,
    var(--gcs-paper);
  background-blend-mode: normal, soft-light, normal;
  outline: 1px solid var(--color-oro, var(--color-accent));
  outline-offset: -0.45rem;
  transform: rotateY(180deg);
  cursor: pointer;
}
.gcs__label {
  margin: 0;
  font-family: var(--font-script);
  font-size: 1.8rem;
  line-height: 1.2;
  color: var(--gcs-ink-accent);
}
.gcs__kicker {
  margin: 0.2rem 0 0;
  font-family: var(--font-caps);
  font-weight: 700;
  font-size: 0.64rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}
.gcs__number {
  margin: 0;
  max-width: 100%;
  font-family: var(--t-account-font, var(--font-display));
  font-weight: 600;
  font-size: calc(clamp(1.15rem, 6cqi, 1.4rem) * var(--t-account-size, 1));
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: 0.06em;
  line-height: 1.3;
  overflow-wrap: anywhere;
  color: var(--t-account-color, var(--gcs-ink));
}
.gcs__holder {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1rem;
}
.gcs__copy {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 2.2rem;
  padding: 0.35rem 0.9rem;
  border: 1px solid color-mix(in srgb, var(--gcs-ink) 45%, transparent);
  border-radius: 2px;
  background: none;
  font-family: var(--font-caps);
  font-weight: 700;
  font-size: 0.64rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--gcs-ink);
  cursor: pointer;
}
.gcs__copy :deep(.app-icon) {
  width: 0.9em;
  height: 0.9em;
}
.gcs__face--back .gcs__button {
  display: inline-block;
  margin-top: 0.15rem;
  padding: 0.6rem 1.2rem;
  border: 1px solid var(--gcs-ink-accent);
  border-radius: var(--btn-radius, 2px);
  background: var(--gcs-ink-accent);
  font-family: var(--t-button-font, var(--font-button, var(--font-caps)));
  font-weight: 700;
  font-size: calc(0.68rem * var(--t-button-size, 1));
  letter-spacing: var(--btn-tracking, 0.2em);
  text-transform: var(--btn-case, uppercase);
  text-decoration: var(--btn-decoration, none);
  color: var(--t-button-color, var(--color-on-button, var(--gcs-paper)));
}
.gcs__hide {
  padding: 0.2rem 0.4rem;
  border: 0;
  background: none;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 0.95rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  color: var(--gcs-ink);
  cursor: pointer;
}
.gcs__copy:focus-visible,
.gcs__face--back .gcs__button:focus-visible,
.gcs__hide:focus-visible {
  outline: 2px solid var(--gcs-ink-accent);
  outline-offset: 2px;
}
.gcs__box {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 1rem;
}

/* Menos movimiento: sin giro; las caras se funden, el estuche ya está y las estrellas, quietas. */
@media (prefers-reduced-motion: reduce) {
  .gcs__bud {
    transition: none;
  }
  .gcs__spark {
    animation: none;
  }
  .gcs__inner,
  .gcs__card.is-open .gcs__inner {
    transform: none;
    transition: none;
  }
  .gcs__face {
    backface-visibility: visible;
    -webkit-backface-visibility: visible;
    transition: opacity calc(0.3s * var(--motion-scale)) ease;
  }
  .gcs__face--back {
    transform: none;
    opacity: 0;
  }
  .gcs__card.is-open .gcs__face--back {
    opacity: 1;
  }
  .gcs__card.is-open .gcs__face--front {
    opacity: 0;
  }
}
</style>
