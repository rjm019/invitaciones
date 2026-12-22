<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import FxText from '@/components/ui/FxText.vue'
import MonogramFlourish from '@/components/ui/MonogramFlourish.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useBrowserTint } from '@/composables/useBrowserTint'
import { useEvent } from '@/composables/useEvent'
import { useMonogram } from '@/composables/useMonogram'
import { motionScale } from '@/composables/useMotionScale'
import { useMusic } from '@/composables/useMusic'
import { usePreview } from '@/composables/usePreview'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useScrollLock } from '@/composables/useScrollLock'
import { vReveal } from '@/directives/reveal'
import { localDate } from '@/services/calendarService'
import { luminance, normalizeHex } from '@/services/colorService'
import { pad2 } from '@/services/countdownService'
import { dateParts } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import { motionTime, starShower } from '@/services/effectsService'
import starUrl from '@/themes/_shared/assets/estrella.svg?url'
import starLiningUrl from '@/themes/_shared/assets/forro-estrellas.svg?url'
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
 * Opciones (de la sección o del tema): `lining_pattern: 'stars'` (CSV `forro,estrellas`) cambia el
 * toile por estrellas finas en oro, solo en la solapa y con el interior liso (una imagen en la ranura
 * `forro` gana); `stitching: 'dots'`
 * (`costura,puntos`) cose puntitos dorados por las orillas de las solapas y el contorno (SVG
 * quietos, cada uno viaja con su pieza); `ornaments: 'celestial'` (`adornos,celeste`) pone
 * estrellas doradas alrededor (ranuras `estrella` y `estrella_cinco`; sin ellas, el destello
 * dibujado), que titilan solo con opacity. Con un sobre oscuro (`colores,,sobre`)
 * los brillos y las sombras cambian para que los dobleces se sigan leyendo. `heading: 'above'`
 * (`encabezado,arriba`) escribe sobre el sobre cerrado el `titulo` (sin él, «Invitación») en
 * caligrafía, la frase (`subtitulo` o la del evento) en versalitas y la fecha corta (dd.mm.aaaa); al
 * abrir se desvanece con el rótulo, y las estrellas se corren para dejarle su lugar.
 *
 * Fotos: las ranuras `sobre_bolsa`, `sobre_solapa`, `sobre_forro` (la solapa por dentro, punta
 * arriba) y `sobre_interior` pintan cada pieza con su foto y apagan sus degradados, fibra,
 * filetes y costuras (misma geometría, misma animación). Con `photo_card` (`foto_tarjeta,SI`)
 * y foto de portada (`imagen`), la tarjeta la muestra en grande, en arco con filete de oro, en
 * lugar del monograma.
 *
 * Cubierta: con la ranura `cubierta` (`imagen_cubierta` → `decor.cover`) la portada cerrada es
 * esa imagen a pantalla completa (vertical, con lo importante al centro; en escritorio, una
 * columna con su proporción sobre el fondo de la página). Arriba van el `titulo` como rótulo
 * (si no es el nombre), el nombre en caligrafía dorada, la frase (si no repite el rótulo) y la
 * fecha corta; abajo, «Toca para abrir». El encabezado y el rótulo del sobre no se pintan, y la
 * tarjeta no repite un `titulo` igual al nombre. Al tocar, la imagen se acerca hacia el lacre y
 * se desvanece, la apertura del sobre empieza un poco después (`--rn-wait`) y la cubierta sale
 * del DOM.
 *
 * Foto completa: con `full_photo` (`foto_completa,SI`) y foto de portada, la tarjeta que sale
 * lleva solo la foto entera y, ya al frente, la foto crece desde ahí hasta ocupar todo el ancho
 * (en pantallas anchas, una columna), con su proporción, fundida abajo con la página; debajo, el
 * `titulo`, el nombre, la fecha y la ciudad. El sobre se desvanece y sale del DOM.
 *
 * Al tocar empieza la música y: el lacre, la sombra de la solapa y el rótulo se desvanecen; la
 * solapa gira hacia arriba sobre su bisagra; la tarjeta sube desde dentro de la bolsa y luego
 * pasa al frente, centrada delante del sobre abierto. La tarjeta (`paper-card`) lleva, del
 * config: `titulo`, `subtitulo`, el monograma (`iniciales`; vacío, el del evento), el nombre de la
 * festejada en script, la fecha larga y la ciudad del salón. Solo transform y opacity, sin
 * filtros. Con "menos movimiento" ya aparece abierta.
 *
 * Efectos: `estallido_estrellas` (al abrir, un solo estallido de estrellas sale del sobre),
 * `lacre_estampado` (el lacre cae sobre el sobre), `destello` (reflejo sobre el lacre en foto) y
 * `pan_de_oro` (el nombre de la tarjeta, ya abierta).
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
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
// La cubierta: se quita sola cuando termina de desvanecerse.
const cover = computed(() => decorOr(decor.value, 'cover', null))
const coverGone = ref(false)
const covered = computed(() => !!cover.value && !coverGone.value && phase.value !== 'open')
// Con la cubierta puesta, las barras del navegador toman el color de sus orillas.
const coverBox = ref<HTMLElement | null>(null)
useBrowserTint(coverBox)
// Cuánto dura el desvanecido de la cubierta y cuánto espera el sobre de abajo (ms a velocidad 1;
// los mismos que en el CSS: .rn-cover y --rn-wait).
const COVER_MS = 1150
const WAIT_MS = 700
const wait = computed(() => (cover.value ? WAIT_MS : 0))
const starred = computed(
  () => props.section.lining_pattern === 'stars' && !('lining' in decor.value),
)
const lining = computed(() =>
  decorOr(decor.value, 'lining', starred.value ? starLiningUrl : liningUrl),
)
const stitched = computed(() => props.section.stitching === 'dots')
const celestial = computed(() => props.section.ornaments === 'celestial')
// Fotos de las piezas del sobre (sin ranura, cada pieza se dibuja).
const art = computed(() => ({
  pocket: decorOr(decor.value, 'envelope_pocket', null),
  flap: decorOr(decor.value, 'envelope_flap', null),
  lining: decorOr(decor.value, 'envelope_flap_lining', null),
  inside: decorOr(decor.value, 'envelope_inside', null),
}))
const pictured = computed(() => Object.values(art.value).some(Boolean))
// Las estrellas: lugar y ancho en % del escenario, ritmo y desfase de su destello (s), giro
// en grados y si es la de cinco puntas (solo con fotos).
const sky = [
  { x: 8, y: 6, size: 10, time: 5.2, delay: 0, turn: -14, five: true },
  { x: 27, y: 15, size: 4, time: 3.1, delay: -1.2, turn: 12, five: false },
  { x: 68, y: 6, size: 6.5, time: 3.8, delay: -0.4, turn: -8, five: false },
  { x: 86, y: 19, size: 3.5, time: 2.8, delay: -2.1, turn: 20, five: true },
  { x: 5, y: 81, size: 5, time: 4.2, delay: -2.7, turn: 8, five: false },
  { x: 19, y: 91, size: 3, time: 3.3, delay: -0.9, turn: -22, five: true },
  { x: 75, y: 89, size: 3, time: 2.9, delay: -1.7, turn: 15, five: false },
  { x: 88, y: 79, size: 4.5, time: 3.6, delay: -3, turn: -10, five: true },
]
// Con encabezado arriba, el cielo se abre: las estrellas quedan a las orillas del texto.
const skyAround = [
  { x: 85, y: 2, size: 9, time: 5.2, delay: 0, turn: 14, five: true },
  { x: 4, y: 4, size: 4.5, time: 3.1, delay: -1.2, turn: -12, five: false },
  { x: 8, y: 22, size: 4, time: 3.8, delay: -0.4, turn: 18, five: true },
  { x: 90, y: 24, size: 3.5, time: 2.8, delay: -2.1, turn: -6, five: false },
  { x: 5, y: 81, size: 5, time: 4.2, delay: -2.7, turn: 8, five: false },
  { x: 19, y: 91, size: 3, time: 3.3, delay: -0.9, turn: -22, five: true },
  { x: 75, y: 89, size: 3, time: 2.9, delay: -1.7, turn: 15, five: false },
  { x: 88, y: 79, size: 4.5, time: 3.6, delay: -3, turn: -10, five: true },
]
const headed = computed(() => props.section.heading === 'above')
const stars = computed(() => {
  const four = decorOr(decor.value, 'star', null)
  const five = decorOr(decor.value, 'star_five', four)
  return (headed.value ? skyAround : sky).map((s) => {
    const photo = s.five ? five : four
    // La foto va apenas más grande y girada; sin ranura, el destello dibujado de siempre.
    return photo
      ? { ...s, src: photo, size: s.size * 1.2, rotate: `${s.turn}deg` }
      : { ...s, src: starUrl, rotate: undefined }
  })
})
const has = (effect: string) => !!props.section.effects?.includes(effect)
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })
// El estallido es de un solo disparo: nace al tocar el sobre.
const burst = ref<ReturnType<typeof starShower>>([])
const burstStar = computed(() => decorOr(decor.value, 'star', starUrl) ?? starUrl)
const burstFive = computed(
  () => decorOr(decor.value, 'star_five', burstStar.value) ?? burstStar.value,
)
const cssUrl = (u: string) => `url("${u.replace(/"/g, '%22')}")`
const picture = (u: string | null) => (u ? { backgroundImage: cssUrl(u) } : undefined)
const stageStyle = computed(() => ({
  '--rn-tex': cssUrl(paperUrl),
  ...(lining.value ? { '--rn-lining': cssUrl(lining.value) } : {}),
  ...(settle.value !== null ? { '--rn-settle': `${settle.value}px` } : {}),
}))

const monogram = useMonogram(() => props.section.initials)
const themeInitials = ref('')
const sealTone = ref<'gold' | 'burgundy'>('burgundy')
const sealPlain = ref(false)
const themeEnvelope = ref('')
// El sobre oscuro: el color de la invitación (`colores,,sobre`) o el que ponga el tema.
const darkEnvelope = computed(() => {
  const hex = normalizeHex(event.value.palette?.envelope ?? themeEnvelope.value)
  return !!hex && luminance(hex) < 0.2
})
onMounted(() => {
  const css = getComputedStyle(document.documentElement)
  themeInitials.value = css.getPropertyValue('--seal-initials').replace(/["'\s]/g, '')
  sealTone.value = css.getPropertyValue('--seal-tone').trim() === 'gold' ? 'gold' : 'burgundy'
  sealPlain.value = css.getPropertyValue('--seal-serif').trim() !== ''
  themeEnvelope.value = css.getPropertyValue('--color-envelope').trim()
})
const sealInitials = computed(() => {
  const own = (props.section.initials ?? '').trim() !== ''
  if (!own && themeInitials.value) return themeInitials.value
  return monogram.value.join('') || 'XV'
})

const name = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || event.value.title,
)
// La foto entera de la portada abierta (opción `full_photo` con foto de portada).
const wholePhoto = computed(() =>
  props.section.full_photo ? resolveAsset.value(props.section.image) : null,
)
const plain = (text?: string) => (text ?? '').trim().toLocaleLowerCase('es-MX')
// Con cubierta o foto completa, un título que es el nombre no se repite.
const shownTitle = computed(() => {
  const title = props.section.title
  if (!title || (!cover.value && !wholePhoto.value)) return title
  const { short_name, full_name } = event.value.celebrant
  return [name.value, short_name, full_name].map(plain).includes(plain(title)) ? '' : title
})
// La frase de la cubierta, si no repite el rótulo («Mis XV» y «Mis XV años»).
const coverPhrase = computed(() => {
  const title = plain(shownTitle.value)
  const phrase = plain(headingPhrase.value)
  if (title && (phrase.includes(title) || title.includes(phrase))) return ''
  return headingPhrase.value
})
// «Sábado 30 de enero 2027» (las mayúsculas las pone el CSS)
const date = computed(() => {
  if (!event.value.starts_at) return ''
  const p = dateParts(event.value.starts_at, event.value.timezone)
  return [p.weekday, p.day, 'de', p.month, p.year].filter(Boolean).join(' ')
})
const city = computed(() => event.value.venue?.city ?? '')
// La foto de la tarjeta (opción `photo_card` con foto de portada).
const photo = computed(() =>
  props.section.photo_card ? resolveAsset.value(props.section.image) : null,
)
// El encabezado de arriba del sobre cerrado.
const headingTitle = computed(() => props.section.title ?? 'Invitación')
const headingPhrase = computed(() => props.section.subtitle || event.value.subtitle || '')
const shortDate = computed(() => {
  if (!event.value.starts_at) return ''
  const d = localDate(event.value.starts_at, event.value.timezone)
  return `${pad2(d.day)}.${pad2(d.month)}.${d.year}`
})

const timers: ReturnType<typeof setTimeout>[] = []
const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms * motionScale()))

// La foto entera crece desde la foto de la tarjeta: de dónde sale, medido en ese momento.
const GROW_MS = 1200
const whole = ref<HTMLImageElement | null>(null)
const growing = ref(false)
const growFrom = ref<Record<string, string>>({})
function grow() {
  if (growing.value || phase.value !== 'opening') return
  const card = stage.value?.querySelector('.rn__card')
  const from = (card?.querySelector('.rn__photo') ?? card)?.getBoundingClientRect()
  const to = whole.value?.getBoundingClientRect()
  if (from && to?.width && to.height) {
    growFrom.value = {
      '--rn-from-x': `${from.left + from.width / 2 - (to.left + to.width / 2)}px`,
      '--rn-from-y': `${from.top + from.height / 2 - (to.top + to.height / 2)}px`,
      // la foto de la tarjeta va entera dentro de su caja: manda el lado que primero topa
      '--rn-from-scale': `${Math.min(from.width / to.width, from.height / to.height)}`,
    }
  }
  growing.value = true
  later(GROW_MS, () => void finish())
}
// Terminó de salir la tarjeta: con foto completa, falta que crezca.
function settled() {
  if (wholePhoto.value) grow()
  else void finish()
}

async function finish() {
  if (phase.value === 'open') return
  if (wholePhoto.value) {
    // la foto ya está en su lugar y el sobre sale: no hay nada que deslizar
    phase.value = 'open'
    return
  }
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
  if (has('star-burst')) burst.value = starShower(props.section.id)
  if (cover.value) later(COVER_MS, () => (coverGone.value = true))
  // por si animationend no llega (todo dura ~4 s a velocidad 1, más la espera de la cubierta)
  later(4500 + wait.value, settled)
}
function onCardEnd(e: AnimationEvent) {
  if (e.animationName.includes('rn-card')) settled()
}
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <div
    class="rn"
    :class="[
      `rn--${phase}`,
      {
        'rn--calm': reduced,
        'rn--dark': darkEnvelope,
        'rn--photo': pictured,
        'rn--covered': cover,
        'rn--whole': wholePhoto,
        'is-growing': growing,
      },
    ]"
  >
    <div
      v-if="!(wholePhoto && phase === 'open')"
      ref="stage"
      class="rn__stage"
      :class="{ 'is-settling': settle !== null }"
      :style="stageStyle"
      :data-open="phase === 'closed' ? '' : undefined"
      @click="open"
    >
      <!-- Estrellas, detrás del sobre y de la tarjeta. -->
      <span v-if="celestial" class="rn__sky" aria-hidden="true">
        <img
          v-for="(s, i) in stars"
          :key="i"
          class="rn__spark"
          :src="s.src"
          alt=""
          draggable="false"
          :style="{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}%`,
            rotate: s.rotate,
            animationDuration: motionTime(s.time),
            animationDelay: motionTime(s.delay),
          }"
        />
      </span>

      <!-- El encabezado, arriba del sobre cerrado: se va al abrirlo. -->
      <div v-if="headed && !cover && phase !== 'open'" class="rn__heading">
        <p class="rn__heading-title" data-text="title">{{ headingTitle }}</p>
        <p v-if="headingPhrase" class="rn__heading-phrase" data-text="subtitle">
          {{ headingPhrase }}
        </p>
        <p v-if="shortDate" class="rn__heading-date" data-text="date">{{ shortDate }}</p>
      </div>

      <!-- El sobre: interior, solapa, tarjeta, bolsa (solapas laterales y de abajo) y lacre. -->
      <div class="rn__env">
        <span
          class="rn__body"
          :class="{ 'is-photo': art.inside }"
          :style="picture(art.inside)"
          aria-hidden="true"
        >
          <span v-if="lining && !starred && !art.inside" class="rn__lining" />
        </span>
        <div class="rn__flap" aria-hidden="true">
          <span
            class="rn__face rn__face--front"
            :class="{ 'is-photo': art.flap }"
            :style="picture(art.flap)"
          >
            <svg
              v-if="stitched && !art.flap"
              class="rn__stitch"
              viewBox="0 0 150 53"
              preserveAspectRatio="none"
            >
              <path d="M5.7 1.7H144.3L75 50.5Z" />
            </svg>
          </span>
          <span
            class="rn__face rn__face--back"
            :class="{ 'is-photo': art.lining }"
            :style="picture(art.lining)"
          >
            <span
              v-if="lining && !art.lining"
              class="rn__lining"
              :class="{ 'rn__lining--stars': starred }"
            />
            <svg
              v-if="stitched && !art.lining"
              class="rn__stitch"
              viewBox="0 0 150 53"
              preserveAspectRatio="none"
            >
              <path d="M5.7 51.3L75 2.5L144.3 51.3" />
            </svg>
          </span>
        </div>

        <!-- La tarjeta: guardada en la bolsa hasta que sube y se pone delante. -->
        <div
          class="rn__card paper-card"
          :class="{ 'rn__card--photo': photo, 'rn__card--whole': photo && wholePhoto }"
          @animationend="onCardEnd"
        >
          <div v-if="photo" class="rn__portrait">
            <img
              class="rn__photo fx-photo"
              :src="photo"
              :alt="`Foto de ${name}`"
              draggable="false"
              decoding="async"
            />
          </div>
          <template v-if="!(photo && wholePhoto)">
            <p v-if="shownTitle" class="rn__title" data-text="title">{{ shownTitle }}</p>
            <p v-if="section.subtitle" class="rn__subtitle" data-text="subtitle">
              {{ section.subtitle }}
            </p>
            <MonogramFlourish
              v-if="!photo"
              class="rn__monogram"
              :initials="section.initials"
              size="50%"
              decorative
            />
            <h1 class="rn__name" data-text="name">
              <FxText
                v-if="has('gold-leaf')"
                :text="name"
                :effects="section.effects"
                :allow="['gold-leaf']"
                :active="phase === 'open'"
              />
              <template v-else>{{ name }}</template>
            </h1>
            <p v-if="date" class="rn__date" data-text="date">{{ date }}</p>
            <p v-if="city" class="rn__city" data-text="city">{{ city }}</p>
          </template>
        </div>

        <span
          class="rn__pocket"
          :class="{ 'is-photo': art.pocket }"
          :style="picture(art.pocket)"
          aria-hidden="true"
        >
          <template v-if="!art.pocket">
            <span class="rn__edge-shade rn__edge-shade--l" />
            <span class="rn__edge-shade rn__edge-shade--r" />
            <span class="rn__bottom">
              <svg
                v-if="stitched"
                class="rn__stitch"
                viewBox="0 0 150 100"
                preserveAspectRatio="none"
              >
                <path d="M5.5 97.8L54.9 40.8L75 63.7L95.1 40.8L144.5 97.8" />
              </svg>
            </span>
            <svg
              v-if="stitched"
              class="rn__stitch"
              viewBox="0 0 150 100"
              preserveAspectRatio="none"
            >
              <path d="M2 3V98H148V3" />
            </svg>
          </template>
        </span>
        <!-- La sombra que la solapa cerrada (apenas levantada) deja bajo su orilla. -->
        <span class="rn__flap-shade" aria-hidden="true">
          <span class="rn__edge-shade rn__edge-shade--vl" />
          <span class="rn__edge-shade rn__edge-shade--vr" />
        </span>
        <span v-if="phase !== 'open'" class="rn__seal" aria-hidden="true">
          <span v-reveal="has('seal-stamp')" class="rn__press" data-fx-stamp>
            <img v-if="seal" class="rn__seal-img" :src="seal" alt="" draggable="false" />
            <WaxSeal
              v-else
              :tone="sealTone"
              :plain="sealPlain"
              size="100%"
              :initials="sealInitials"
              seed="sobre-forro"
            />
            <span v-if="seal && has('metal-glint')" class="fx-glint" :style="glint(seal)" />
          </span>
        </span>
      </div>

      <!-- El estallido de estrellas que sale del sobre al abrirlo. -->
      <div v-if="burst.length" class="fx-burst rn__burst" aria-hidden="true">
        <img
          v-for="(s, i) in burst"
          :key="i"
          :src="s.five ? burstFive : burstStar"
          alt=""
          class="fx-burst__star"
          draggable="false"
          :style="{
            left: `${50 + s.x}%`,
            width: `${s.size}rem`,
            '--fx-dx': `${s.dx}cqi`,
            '--fx-dy': `${s.dy}cqi`,
            '--fx-turn': `${s.turn}deg`,
            animationDelay: motionTime(s.delay + 0.7 + wait / 1000),
            animationDuration: motionTime(s.duration),
          }"
        />
      </div>

      <button
        v-if="!cover && (phase === 'closed' || phase === 'opening')"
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

  <!--
    La foto completa va fuera de .rn: mientras se abre el sobre espera fija arriba de la pantalla,
    en el mismo lugar que ocupa ya abierta.
  -->
  <div
    v-if="wholePhoto"
    class="rn-full"
    :class="phase === 'open' ? 'is-open' : growing ? 'is-growing' : 'is-waiting'"
    :style="growFrom"
    :aria-hidden="phase === 'open' || growing ? undefined : true"
  >
    <img
      ref="whole"
      class="rn-full__photo"
      :src="wholePhoto"
      :alt="`Foto de ${name}`"
      draggable="false"
      decoding="async"
    />
    <div class="rn-full__text">
      <p v-if="shownTitle" class="rn-full__title" data-text="title">{{ shownTitle }}</p>
      <p v-if="section.subtitle && coverPhrase" class="rn-full__subtitle" data-text="subtitle">
        {{ section.subtitle }}
      </p>
      <h1 class="rn-full__name" data-text="name">
        <FxText
          v-if="has('gold-leaf')"
          :text="name"
          :effects="section.effects"
          :allow="['gold-leaf']"
          :active="phase === 'open'"
        />
        <template v-else>{{ name }}</template>
      </h1>
      <p v-if="date" class="rn-full__date" data-text="date">{{ date }}</p>
      <p v-if="city" class="rn-full__city" data-text="city">{{ city }}</p>
    </div>
  </div>

  <!-- La cubierta va fuera de .rn: así su posición fija es la de la pantalla. -->
  <div
    v-if="covered"
    ref="coverBox"
    class="rn-cover"
    :class="{ 'is-leaving': phase === 'opening' }"
    :data-open="phase === 'closed' ? '' : undefined"
    @click="open"
  >
    <div class="rn-cover__frame">
      <img
        class="rn-cover__img"
        :src="cover!"
        alt=""
        draggable="false"
        decoding="async"
        fetchpriority="high"
      />
      <div class="rn-cover__top">
        <p v-if="shownTitle" class="rn-cover__label" data-text="title">{{ shownTitle }}</p>
        <p class="rn-cover__name" data-text="name">{{ name }}</p>
        <p v-if="coverPhrase" class="rn-cover__phrase" data-text="subtitle">{{ coverPhrase }}</p>
        <p v-if="shortDate" class="rn-cover__date" data-text="date">{{ shortDate }}</p>
      </div>
      <div class="rn-cover__bottom">
        <button
          type="button"
          class="rn-cover__hint"
          data-text="button"
          :tabindex="phase === 'closed' ? 0 : -1"
          @click.stop="open"
        >
          {{ section.button ?? 'Toca para abrir' }}
        </button>
      </div>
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
  --rn-env: var(
    --color-envelope,
    var(--envelope-color, var(--color-primary-soft, var(--color-primary)))
  );
  /* luz desde arriba: la solapa es lo más claro y la bolsa se oscurece hacia abajo */
  --rn-top: color-mix(in srgb, var(--rn-env) 90%, #fff);
  --rn-low: color-mix(in srgb, var(--rn-env) 88%, #000);
  --rn-side: color-mix(in srgb, var(--rn-env) 98%, #000);
  /* el lado de adentro: el mismo papel, más oscuro */
  --rn-in: color-mix(in srgb, var(--rn-env) 91%, #3a1a20);
  --rn-in-lo: color-mix(in srgb, var(--rn-env) 84%, #3a1a20);
  /* el filete de luz de las orillas */
  --rn-glint: color-mix(in srgb, var(--rn-env) 62%, #fff);
  --rn-gold: var(--color-oro-claro, var(--color-oro, var(--color-accent)));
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
    linear-gradient(
      180deg,
      var(--rn-env) 10%,
      color-mix(in srgb, var(--rn-side) 50%, var(--rn-low))
    );
}
/* la solapa de abajo: pieza clara detrás y el papel encima, un poco más adentro (filete de luz) */
.rn__bottom,
.rn__bottom::after {
  position: absolute;
  inset: 0;
}
.rn__bottom {
  clip-path: polygon(0 100%, 36.5% 36.9%, 50% 60%, 63.5% 36.9%, 100% 100%);
  background: linear-gradient(
    180deg,
    var(--rn-glint),
    color-mix(in srgb, var(--rn-glint) 70%, var(--rn-env))
  );
}
.rn__bottom::after {
  content: '';
  clip-path: polygon(
    0.6cqi 100%,
    36.5% calc(36.9% + 0.7cqi),
    50% 60%,
    63.5% calc(36.9% + 0.7cqi),
    calc(100% - 0.6cqi) 100%
  );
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
  background: linear-gradient(
    180deg,
    rgb(70 35 40 / 0.26),
    rgb(70 35 40 / 0.1) 30%,
    rgb(70 35 40 / 0.03) 65%,
    transparent
  );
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

/* Estrellas: solo en la solapa (el interior queda liso) y se desvanecen antes del doblez. */
.rn__lining--stars {
  background: var(--rn-gold);
  opacity: 0.9;
  -webkit-mask:
    linear-gradient(0deg, transparent 4%, #000 34%),
    var(--rn-lining) center top / 56% auto repeat;
  mask:
    linear-gradient(0deg, transparent 4%, #000 34%),
    var(--rn-lining) center top / 56% auto repeat;
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
}

/* la costura: puntitos dorados (trazo punteado quieto) */
.rn__stitch {
  position: absolute;
  inset: 0;
  z-index: 2;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: var(--rn-gold);
  stroke-width: 0.9;
  stroke-linecap: round;
  stroke-dasharray: 0.01 2.6;
  pointer-events: none;
}

/* las estrellas: quietas de lugar, solo titilan */
.rn__sky {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
.rn__spark {
  position: absolute;
  height: auto;
  max-width: none;
  user-select: none;
  animation: rn-twinkle calc(3.4s * var(--motion-scale)) ease-in-out infinite;
}
@keyframes rn-twinkle {
  50% {
    opacity: 0.3;
  }
}

/*
 * Sobre oscuro: el filo de luz tira al oro en vez de al blanco y las sombras son negras y más
 * fuertes, para que los dobleces se lean.
 */
.rn--dark .rn__stage {
  --rn-top: color-mix(in srgb, var(--rn-env) 92%, #fff);
  --rn-low: color-mix(in srgb, var(--rn-env) 74%, #000);
  --rn-side: color-mix(in srgb, var(--rn-env) 92%, #000);
  --rn-in: color-mix(in srgb, var(--rn-env) 72%, #000);
  --rn-in-lo: color-mix(in srgb, var(--rn-env) 56%, #000);
  --rn-glint: color-mix(in srgb, var(--rn-env) 70%, var(--rn-gold));
}
.rn--dark .rn__body {
  box-shadow:
    0 0.4cqi 0.8cqi rgb(0 0 0 / 0.3),
    0 2.6cqi 4.5cqi -1.2cqi rgb(0 0 0 / 0.55);
}
.rn--dark .rn__edge-shade--l,
.rn--dark .rn__edge-shade--r {
  background: linear-gradient(0deg, rgb(0 0 0 / 0.24), transparent);
}
.rn--dark .rn__edge-shade--vl,
.rn--dark .rn__edge-shade--vr {
  background: linear-gradient(
    180deg,
    rgb(0 0 0 / 0.48),
    rgb(0 0 0 / 0.22) 30%,
    rgb(0 0 0 / 0.07) 65%,
    transparent
  );
}
.rn--dark .rn__face--front::before {
  background: linear-gradient(180deg, rgb(255 255 255 / 0.16), rgb(255 255 255 / 0));
}

/*
 * Piezas en foto (misma geometría que los recortes de arriba): la foto trae su forma, su luz,
 * su fibra y sus perlas, así que se apagan los degradados, recortes y filetes dibujados.
 */
.rn__body.is-photo,
.rn__pocket.is-photo,
.rn__face.is-photo {
  background-color: transparent;
  background-position: center;
  background-size: 100% 100%;
  background-repeat: no-repeat;
  background-blend-mode: normal;
}
.rn__pocket.is-photo,
.rn__face.is-photo {
  clip-path: none;
}
.rn__face.is-photo::before,
.rn__face.is-photo::after {
  display: none;
}

/* el lacre, sobre la punta de la solapa */
/* Sin "lacres que se estampan" el envoltorio no cuenta: la imagen se mide contra .rn__seal. */
.rn__press {
  display: contents;
}
.rn__press.fx-reveal-target,
.rn__press:has(.fx-glint) {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
}
.rn__burst {
  --fx-burst-y: 48%;
}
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

/* Con el sobre en foto, el lacre también: su forma y su sombra ya vienen en la imagen. */
.rn--photo .rn__seal:has(.rn__seal-img) {
  width: 22%;
}
.rn--photo .rn__seal:has(.rn__seal-img)::before {
  display: none;
}
.rn--photo .rn__seal-img {
  border-radius: 0;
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

/* el encabezado: ocupa el aire de arriba (el sobre cerrado empieza a 0.417 W) */
.rn__heading {
  position: absolute;
  inset: 0 0 auto;
  z-index: 6;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 1.8cqi;
  height: 38.5cqi;
  text-align: center;
  color: var(--rn-ink);
}
.rn__heading p {
  margin: 0;
}
.rn__heading-title {
  font-family: var(--t-title-font, var(--font-script));
  font-size: calc(17cqi * var(--t-title-size, 1));
  line-height: 1.05;
  white-space: nowrap;
  color: var(--t-title-color, var(--color-primary));
}
.rn__heading-phrase {
  max-width: 78cqi;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(clamp(0.66rem, 3.5cqi, 0.95rem) * var(--t-subtitle-size, 1));
  line-height: 1.5;
  letter-spacing: 0.34em;
  text-indent: 0.34em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--rn-ink));
}
.rn__heading-date {
  font-family: var(--t-date-font, var(--font-script));
  font-size: calc(6.4cqi * var(--t-date-size, 1));
  line-height: 1.2;
  letter-spacing: 0.08em;
  color: var(--t-date-color, var(--color-primary));
}
.rn--opening .rn__heading {
  animation: rn-fade calc(0.5s * var(--motion-scale)) ease-in forwards;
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
  color: var(--t-city-color, var(--t-place-color, var(--rn-ink)));
}

/*
 * Tarjeta con foto: el arco con filete de oro ocupa lo que dejan libre las letras (así cabe en
 * la misma tarjeta); la foto se recorta cerca de la cara.
 */
.rn__card--photo {
  gap: 1.8cqi;
  justify-content: flex-start;
  padding: 6cqi 6cqi 5cqi;
}
.rn__portrait {
  flex: 1 1 0;
  align-self: stretch;
  min-height: 0;
  margin: 0 3cqi 1cqi;
  padding: 1.4cqi;
  border: 1px solid var(--color-oro, var(--color-accent));
  border-radius: 50cqi 50cqi 1cqi 1cqi;
}
.rn__photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 12%;
  border-radius: 50cqi 50cqi 0.5cqi 0.5cqi;
}
.rn__card--photo .rn__title {
  font-size: calc(4.4cqi * var(--t-title-size, 1));
  letter-spacing: 0.2em;
}
.rn__card--photo .rn__subtitle {
  font-size: calc(5.6cqi * var(--t-subtitle-size, 1));
}
.rn__card--photo .rn__name {
  margin-top: 0 !important;
  font-size: calc(15cqi * var(--t-name-size, 1));
  line-height: 1.05;
}
.rn__card--photo .rn__date {
  font-size: calc(4.6cqi * var(--t-date-size, 1));
}
.rn__card--photo .rn__city {
  font-size: calc(4.2cqi * var(--t-city-size, 1));
}

/*
 * Al abrir (a velocidad 1): de 0 a 0.5 s el lacre, la sombra de la solapa y el rótulo se van;
 * de 0.4 a 1.6 s la solapa gira (a la mitad pasa detrás de la tarjeta); de 1.6 a 4 s la tarjeta
 * sube de la bolsa, pasa al frente y se acomoda, mientras el sobre baja a su tamaño de abierto.
 * Con cubierta todo empieza `--rn-wait` más tarde.
 */
.rn--covered {
  --rn-wait: 0.7s;
}
.rn--opening .rn__seal,
.rn--opening .rn__flap-shade,
.rn--opening .rn__hint {
  animation: rn-fade calc(0.5s * var(--motion-scale)) ease-in
    calc(var(--rn-wait, 0s) * var(--motion-scale)) forwards;
}
.rn--open .rn__flap-shade {
  opacity: 0;
}
.rn--opening .rn__flap {
  animation: rn-flap calc(1.2s * var(--motion-scale)) cubic-bezier(0.5, 0, 0.2, 1)
    calc((0.4s + var(--rn-wait, 0s)) * var(--motion-scale)) forwards;
}
.rn--opening .rn__env {
  animation: rn-env calc(2s * var(--motion-scale)) cubic-bezier(0.3, 0.6, 0.25, 1)
    calc((2s + var(--rn-wait, 0s)) * var(--motion-scale)) forwards;
}
.rn--opening .rn__card {
  animation: rn-card calc(2.4s * var(--motion-scale)) cubic-bezier(0.3, 0.6, 0.25, 1)
    calc((1.6s + var(--rn-wait, 0s)) * var(--motion-scale)) both;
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
/* ------------------------------------------------------------------ la foto completa */
/* La tarjeta solo con la foto, entera. */
.rn__card--whole {
  padding: 5cqi;
}
.rn__card--whole .rn__portrait {
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
}
.rn__card--whole .rn__photo {
  object-fit: contain;
  object-position: center;
  border-radius: 0;
}
.rn--whole.rn--open {
  display: none;
}
.rn--whole.is-growing .rn__stage {
  animation: rn-fade calc(0.7s * var(--motion-scale)) ease-in calc(0.2s * var(--motion-scale))
    forwards;
}
/*
 * Celular: la foto a todo el ancho, desde arriba de la pantalla (sin el respiro de la página) y
 * con su proporción. Esperando y creciendo va fija arriba; abierta, en su sitio de la página.
 */
.rn-full {
  --rn-gold: var(--color-oro-claro, var(--color-oro, var(--color-accent)));
  --rn-ink: var(--color-on-night, var(--color-text));
  position: relative;
  z-index: 8;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100vw;
  margin: calc(-1 * var(--section-gap)) calc(50% - 50vw) 0;
  text-align: center;
}
.rn-full.is-waiting,
.rn-full.is-growing {
  position: fixed;
  inset: 0 0 auto;
  margin: 0;
  pointer-events: none;
}
.rn-full.is-waiting {
  visibility: hidden;
}
.rn-full__photo {
  display: block;
  width: 100%;
  height: auto;
  /* abajo se funde con el fondo de la página, ya sobre el piso de la foto */
  -webkit-mask-image: linear-gradient(180deg, #000 90%, transparent);
  mask-image: linear-gradient(180deg, #000 90%, transparent);
  user-select: none;
}
/* Pantallas anchas: una columna que cabe entera, con sitio para los textos. */
@media (min-aspect-ratio: 3 / 4), (min-width: 40rem) {
  .rn-full__photo {
    width: auto;
    max-width: 100%;
    max-height: calc(100svh - 10rem);
  }
}
.rn-full__text {
  container-type: inline-size;
  position: relative;
  width: min(100%, 24rem);
  /* se monta sobre la orilla fundida: en celulares cortos los textos caben en la pantalla */
  margin-top: calc(-1 * min(9.5vw, 2.4rem));
}
.rn-full__text p,
.rn-full__text h1 {
  margin: 0;
}
.rn-full__title,
.rn-full__subtitle {
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(clamp(0.8rem, 4.6cqi, 1.15rem) * var(--t-title-size, 1));
  line-height: 1.4;
  letter-spacing: 0.38em;
  text-indent: 0.38em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--rn-ink));
}
.rn-full__subtitle {
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-size: calc(clamp(0.7rem, 3.8cqi, 1rem) * var(--t-subtitle-size, 1));
  color: var(--t-subtitle-color, var(--rn-ink));
}
.rn-full__name {
  position: relative;
  font-family: var(--t-name-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.8rem, 16cqi, 4.4rem) * var(--t-name-size, 1));
  line-height: 1.05;
  overflow-wrap: anywhere;
  color: var(--t-name-color, var(--rn-gold));
}
.rn-full__name :deep(.fxt__gleam-text) {
  color: var(--rn-gold);
}
/* Con el brillo, el nombre y su copia solo se parten en los espacios. */
.rn-full__name:has(.fxt--gold-leaf) {
  overflow-wrap: normal;
}
.rn-full__date,
.rn-full__city {
  font-family: var(--t-date-font, var(--font-caps));
  font-size: calc(clamp(0.78rem, 4.2cqi, 1.05rem) * var(--t-date-size, 1));
  line-height: 1.4;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--t-date-color, var(--rn-ink));
}
.rn-full__city {
  font-size: calc(clamp(0.72rem, 3.8cqi, 0.95rem) * var(--t-city-size, 1));
  color: var(--t-city-color, var(--t-place-color, var(--rn-ink)));
}
.rn-full.is-growing .rn-full__photo {
  will-change: transform;
  animation: rn-grow calc(1.2s * var(--motion-scale)) cubic-bezier(0.45, 0, 0.2, 1) both;
}
.rn-full.is-growing .rn-full__text {
  animation: rn-appear calc(0.5s * var(--motion-scale)) ease-out calc(0.7s * var(--motion-scale))
    both;
}
@keyframes rn-grow {
  0% {
    transform: translate(var(--rn-from-x, 0), var(--rn-from-y, 0)) scale(var(--rn-from-scale, 0.6));
    opacity: 0;
  }
  18% {
    opacity: 1;
  }
  100% {
    transform: none;
    opacity: 1;
  }
}
@keyframes rn-appear {
  from {
    opacity: 0;
  }
}

/* ------------------------------------------------------------------ la cubierta */
.rn-cover {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  justify-content: center;
  min-height: 100svh;
  overflow: hidden;
  cursor: pointer;
}
/* Las orillas de arriba y abajo terminan en un solo color liso: el mismo que toman las barras
   del navegador, para que se vean como parte de la imagen. */
.rn-cover {
  --rn-edge: var(--color-cover-edge, #170305);
  background-color: var(--rn-edge);
}
/*
 * El marco: toda la pantalla; en pantallas anchas, una columna con la proporción de la imagen.
 * --rn-img-w y --rn-img-h son lo que mide la imagen ya recortada por `cover`; la franja libre de
 * arriba (28.5 % de la imagen) y la de abajo (25.5 %) son donde va la letra.
 */
.rn-cover__frame {
  --rn-ratio: calc(1056 / 2285);
  --rn-gold: var(--color-oro-claro, var(--color-oro, var(--color-accent)));
  --rn-cream: var(--color-sobre-borgona, var(--color-on-night, #f6efe3));
  container-type: size;
  position: relative;
  width: 100%;
  overflow: hidden;
  text-align: center;
}
@media (min-aspect-ratio: 3 / 4), (min-width: 40rem) {
  .rn-cover__frame {
    width: min(100%, calc(100svh * 1056 / 2285));
    box-shadow: 0 0 3rem rgb(0 0 0 / 0.5);
  }
}
.rn-cover__img {
  --rn-img-w: max(100cqw, 100cqh * var(--rn-ratio));
  --rn-img-h: max(100cqh, 100cqw / var(--rn-ratio));
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  object-fit: cover;
  object-position: center;
  /* el lacre, al 50.8 % y 51.6 % de la imagen */
  transform-origin: calc(50% + 0.008 * var(--rn-img-w)) calc(50% + 0.016 * var(--rn-img-h));
  user-select: none;
}
/* Los velos de arriba y abajo, para que la letra se lea sobre el telón. */
.rn-cover__top,
.rn-cover__bottom {
  position: absolute;
  inset-inline: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.rn-cover__top {
  top: 0;
  gap: 1cqh;
  height: calc(
    (100cqh - max(100cqh, 100cqw * 2285 / 1056)) / 2 + 0.285 * max(100cqh, 100cqw * 2285 / 1056)
  );
  padding-top: env(safe-area-inset-top, 0px);
  background: linear-gradient(
    180deg,
    var(--rn-edge) 0,
    color-mix(in srgb, var(--rn-edge) 74%, transparent) 22%,
    color-mix(in srgb, var(--rn-edge) 50%, transparent) 62%,
    transparent
  );
}
.rn-cover__bottom {
  bottom: 0;
  height: calc(
    (100cqh - max(100cqh, 100cqw * 2285 / 1056)) / 2 + 0.255 * max(100cqh, 100cqw * 2285 / 1056)
  );
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: linear-gradient(
    0deg,
    var(--rn-edge) 0,
    color-mix(in srgb, var(--rn-edge) 72%, transparent) 20%,
    color-mix(in srgb, var(--rn-edge) 45%, transparent) 55%,
    transparent
  );
}
.rn-cover p {
  margin: 0;
}
.rn-cover__label {
  max-width: 90cqw;
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(min(5.6cqw, 2.8cqh) * var(--t-title-size, 1));
  line-height: 1.4;
  letter-spacing: 0.4em;
  text-indent: 0.4em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--rn-cream));
}
.rn-cover__name {
  max-width: 94cqw;
  font-family: var(--t-name-font, var(--font-script));
  font-size: calc(min(21cqw, 8.4cqh) * var(--t-name-size, 1));
  line-height: 1.1;
  white-space: nowrap;
  color: var(--t-name-color, var(--rn-gold));
}
.rn-cover__phrase {
  max-width: 86cqw;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(min(4.4cqw, 2.3cqh) * var(--t-subtitle-size, 1));
  line-height: 1.4;
  letter-spacing: 0.34em;
  text-indent: 0.34em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--rn-cream));
}
.rn-cover__date {
  font-family: var(--t-date-font, var(--font-script));
  font-size: calc(min(7cqw, 3.4cqh) * var(--t-date-size, 1));
  line-height: 1.2;
  letter-spacing: 0.08em;
  color: var(--t-date-color, var(--rn-gold));
}
.rn-cover__hint {
  padding: 0.7rem 1rem;
  border: 0;
  background: none;
  cursor: pointer;
  font-family: var(--t-button-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(clamp(0.72rem, 3.8cqw, 0.95rem) * var(--t-button-size, 1));
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--t-button-color, var(--rn-cream));
  animation: rn-call calc(2.4s * var(--motion-scale)) ease-in-out infinite;
}
.rn-cover__hint:focus-visible {
  outline: 2px solid var(--rn-gold);
  outline-offset: 3px;
}
/* Al tocar: la letra se va primero, la imagen se acerca al lacre y todo se desvanece. */
.rn-cover.is-leaving {
  pointer-events: none;
  animation: rn-cover-out calc(1.1s * var(--motion-scale)) ease-in-out forwards;
}
.rn-cover.is-leaving .rn-cover__img {
  will-change: transform;
  animation: rn-cover-zoom calc(1.1s * var(--motion-scale)) cubic-bezier(0.45, 0, 0.75, 0.6)
    forwards;
}
.rn-cover.is-leaving .rn-cover__top,
.rn-cover.is-leaving .rn-cover__bottom {
  animation: rn-fade calc(0.35s * var(--motion-scale)) ease-in forwards;
}
.rn-cover.is-leaving .rn-cover__hint {
  animation: none;
}
@keyframes rn-cover-out {
  0%,
  40% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
@keyframes rn-cover-zoom {
  to {
    transform: scale(2.6);
  }
}

@media (prefers-reduced-motion: reduce) {
  .rn__hint,
  .rn__spark,
  .rn-cover__hint {
    animation: none;
  }
}
</style>
