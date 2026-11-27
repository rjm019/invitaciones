<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ArtSprite from '@/components/ui/ArtSprite.vue'
import { provideArtSprites } from '@/composables/useArtSprites'
import {
  originPercent,
  pieceWindow,
  piecePlacement,
  svgTransform,
  type Box,
  type TransformOp,
} from '@/services/artLayerService'

/**
 * Moño de listón de satén en acuarela: dos lazos, nudo y dos colas con punta en V. Cada forma
 * lleva dos lavados superpuestos, un borde de pigmento, luces en blanco y sombras frías; el
 * grano y el borde irregular vienen de un filtro estático (nunca se anima: se mueven los
 * grupos que lo contienen). Con `tied` en falso solo se ve el nudo chico; al pasar a verdadero
 * los lazos crecen desde el nudo y las colas caen, uno tras otro. Con `sway` las colas y los
 * lazos se mecen despacio. Solo transform y opacity; con "menos movimiento" no hay transición
 * ni vaivén y queda en su estado final. Color: `--bow-color` (listón), `--bow-color-dark` y
 * `--bow-color-soft`, con respaldo en `--color-primary`, `-strong` y `-soft`; `tone` los pisa
 * con un solo color y deriva los otros dos. Con `solid` el listón es de satén opaco (sin lavados
 * translúcidos) y un degradado de luces y sombras cruza cada pieza; sin él se ve como siempre.
 * Sirve en cualquier tema.
 * Capas: nada se mueve dentro de un `<svg>`. Cada pieza que se anima es un `div.rb-node` del
 * tamaño de la caja del dibujo y sus trazos van en un `<svg class="rb-piece">` chico con su
 * ventana (`artLayerService`); el filtro vive en un `<svg>` aparte de tamaño 0 y solo envuelve
 * trazos quietos. Los orígenes de giro van en % de la caja, en línea.
 * Estampas: cada pieza es un `ArtSprite` (se pinta una vez con su filtro y se hornea a imagen; si no
 * se puede, queda el `<svg>` en línea de siempre).
 */
const props = withDefaults(
  defineProps<{ tied?: boolean; sway?: boolean; size?: string; tone?: string; solid?: boolean }>(),
  { tied: true, sway: false, size: undefined, tone: undefined, solid: false },
)

const root = ref<HTMLElement | null>(null)
// Lo que cambia la pintura de las estampas: los colores del listón.
const PAINT_VARS = ['--_bow', '--_bow-dark', '--_bow-soft', '--_cool'] as const
const sprites = provideArtSprites(() => 'ribbon-bow', root, 400, PAINT_VARS)

// Identificador propio por instancia: el filtro no depende de que otro moño esté a la vista.
const fid = `rb-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

const rootStyle = computed(() => {
  const s: Record<string, string> = {}
  if (props.size) s.width = props.size
  if (props.tone) {
    s['--bow-color'] = props.tone
    s['--bow-color-dark'] = `color-mix(in srgb, ${props.tone} 68%, #3f3550)`
    s['--bow-color-soft'] = `color-mix(in srgb, ${props.tone} 36%, #fff)`
  }
  return s
})

// Lazo izquierdo (el derecho es el mismo, volteado y un poco girado para que no sea simétrico).
const LOOP_OUT =
  'M194 132C176 84 126 32 74 40C26 48 8 112 52 148C96 182 160 154 194 146Z'
const LOOP_IN = 'M184 136C164 100 126 62 88 66C52 70 40 112 72 134C104 154 150 146 184 142Z'
const LOOP_SHADE = 'M184 136C164 100 126 62 88 66C104 78 150 104 184 141Z'
const LOOP_GLOSS = 'M176 112C152 76 118 50 80 52'
const LOOP_GLOSS_LOW = 'M170 150C130 168 80 164 54 140'
const LOOP_PLEATS =
  'M190 134C176 124 164 112 156 98M190 140C172 138 158 134 146 126M190 146C172 150 158 152 142 150'
// Lugar de cada pieza en la caja del dibujo (400 × 310): las ventanas son la región de cada
// filtro (su caja ±6 %), en coordenadas locales, y el lado derecho lleva su transform de antes.
const W = 400
const H = 310
const place = (area: Box, ops: TransformOp[] = []) => {
  const p = piecePlacement(pieceWindow(area, ops), W, H)
  return { viewBox: p.viewBox, place: p.style }
}
const LOOP_AREA: Box = { x: 16.7, y: 31.5, w: 190, h: 143.2 }
const loops = (
  [
    ['l', []],
    ['r', [{ translate: [400, 0] }, { scale: [-0.97, 0.97] }, { rotate: 4, around: [200, 138] }]],
  ] as [string, TransformOp[]][]
).map(([key, ops]) => ({ key, t: svgTransform(ops), ...place(LOOP_AREA, ops) }))
const ground = place({ x: 79, y: 294, w: 242, h: 12 })
const tails = [
  { key: 'l', ...place({ x: 106, y: 139, w: 111, h: 168 }) },
  { key: 'r', ...place({ x: 184.9, y: 139.3, w: 113.2, h: 161.4 }) },
]
// Brillo de satén (solo `solid`): luces y sombras en diagonal, con literales para que la estampa
// horneada no dependa de variables CSS. El degradado va en el `<g>` (no en el trazo): así el
// horneado lo encuentra por su `url(#id)` sin repetir el atributo `fill`.
const sheenId = `${fid}-s`
const knot = place({ x: 168, y: 110.4, w: 68, h: 62.5 })
// Lazos y nudo crecen y se mecen desde el centro (200, 140); las colas, desde arriba (200, 150).
const centerOrigin = originPercent([200, 140], W, H)
const tailOrigin = originPercent([200, 150], W, H)
// Con todas las piezas horneadas ya no hace falta la fuente (los filtros): el `<svg>` de definiciones se quita.
const stamped = computed(() => sprites.allReady(['ground', 'tail-l', 'tail-r', 'loop-l', 'loop-r', 'knot']))
</script>

<template>
  <div ref="root" class="rb" :class="{ 'is-tied': tied, 'is-sway': sway, 'rb--solid': solid }" :style="rootStyle" aria-hidden="true">
    <div class="rb__box">
      <svg v-if="!stamped" class="rb__defs" width="0" height="0" focusable="false" aria-hidden="true">
        <defs>
          <filter :id="fid" x="-6%" y="-6%" width="112%" height="112%">
            <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d" />
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="9" result="g" />
            <feColorMatrix in="g" type="matrix" :values="solid ? '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1' : '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.6 1.08'" result="ga" />
            <feComposite in="d" in2="ga" operator="in" />
          </filter>
        </defs>
      </svg>
      <!-- sombra suave en el suelo -->
      <ArtSprite name="ground" :view-box="ground.viewBox" class="rb-piece" :style="ground.place">
        <ellipse class="rb__ground" cx="200" cy="300" rx="120" ry="5" />
      </ArtSprite>

      <!-- colas -->
      <div class="rb-node rb__tail rb__tail--l" :style="{ transformOrigin: tailOrigin }">
        <div class="rb-node rb__tail-sway" :style="{ transformOrigin: tailOrigin }">
          <ArtSprite name="tail-l" :view-box="tails[0].viewBox" class="rb-piece" :style="tails[0].place">
            <defs v-if="solid">
              <linearGradient :id="sheenId" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#fff" stop-opacity=".5" />
                <stop offset=".3" stop-color="#2a0f1c" stop-opacity=".4" />
                <stop offset=".52" stop-color="#fff" stop-opacity=".55" />
                <stop offset=".78" stop-color="#2a0f1c" stop-opacity=".45" />
                <stop offset="1" stop-color="#fff" stop-opacity=".2" />
              </linearGradient>
            </defs>
            <g :filter="`url(#${fid})`">
              <path class="wash" d="M188 148C172 196 146 240 112 284L136 270L148 296C172 252 196 204 208 150Z" />
              <path class="wash-2" transform="translate(3 2)" d="M188 148C172 196 146 240 112 284L136 270L148 296C172 252 196 204 208 150Z" />
              <g v-if="solid" :fill="`url(#${sheenId})`"><path class="sheen" d="M188 148C172 196 146 240 112 284L136 270L148 296C172 252 196 204 208 150Z" /></g>
              <path class="shade" d="M148 296C172 252 196 204 208 150L200 150C190 196 168 244 140 280Z" />
              <path class="edge" d="M188 148C172 196 146 240 112 284L136 270L148 296C172 252 196 204 208 150Z" />
              <path class="crease" d="M198 152C176 200 150 244 128 280" />
              <path class="gloss" d="M190 160C176 198 154 234 130 268" />
              <path class="knot-shade" d="M188 148L208 150L204 180C198 170 192 160 188 148Z" />
            </g>
          </ArtSprite>
        </div>
      </div>
      <div class="rb-node rb__tail rb__tail--r" :style="{ transformOrigin: tailOrigin }">
        <div class="rb-node rb__tail-sway" :style="{ transformOrigin: tailOrigin }">
          <ArtSprite name="tail-r" :view-box="tails[1].viewBox" class="rb-piece" :style="tails[1].place">
            <defs v-if="solid">
              <linearGradient :id="sheenId" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#fff" stop-opacity=".5" />
                <stop offset=".3" stop-color="#2a0f1c" stop-opacity=".4" />
                <stop offset=".52" stop-color="#fff" stop-opacity=".55" />
                <stop offset=".78" stop-color="#2a0f1c" stop-opacity=".45" />
                <stop offset="1" stop-color="#fff" stop-opacity=".2" />
              </linearGradient>
            </defs>
            <g :filter="`url(#${fid})`">
              <path class="wash" d="M212 148C228 194 258 232 292 276L268 264L252 290C230 246 206 200 194 152Z" />
              <path class="wash-2" transform="translate(-3 2)" d="M212 148C228 194 258 232 292 276L268 264L252 290C230 246 206 200 194 152Z" />
              <g v-if="solid" :fill="`url(#${sheenId})`"><path class="sheen" d="M212 148C228 194 258 232 292 276L268 264L252 290C230 246 206 200 194 152Z" /></g>
              <path class="shade" d="M252 290C230 246 206 200 194 152L202 152C214 198 240 244 262 270Z" />
              <path class="edge" d="M212 148C228 194 258 232 292 276L268 264L252 290C230 246 206 200 194 152Z" />
              <path class="crease" d="M202 152C224 198 250 232 276 268" />
              <path class="gloss" d="M214 162C226 196 248 224 270 252" />
              <path class="knot-shade" d="M212 148L192 150L196 180C202 170 208 160 212 148Z" />
            </g>
          </ArtSprite>
        </div>
      </div>

      <!-- lazos -->
      <div
        v-for="l in loops"
        :key="l.key"
        class="rb-node rb__loop"
        :class="`rb__loop--${l.key}`"
        :style="{ transformOrigin: centerOrigin }"
      >
        <div class="rb-node rb__loop-sway" :style="{ transformOrigin: centerOrigin }">
          <ArtSprite :name="`loop-${l.key}`" :view-box="l.viewBox" class="rb-piece" :style="l.place">
            <g :transform="l.t || undefined">
              <defs v-if="solid">
              <linearGradient :id="sheenId" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#fff" stop-opacity=".5" />
                <stop offset=".3" stop-color="#2a0f1c" stop-opacity=".4" />
                <stop offset=".52" stop-color="#fff" stop-opacity=".55" />
                <stop offset=".78" stop-color="#2a0f1c" stop-opacity=".45" />
                <stop offset="1" stop-color="#fff" stop-opacity=".2" />
              </linearGradient>
            </defs>
            <g :filter="`url(#${fid})`">
                <path class="wash" :d="LOOP_OUT" />
                <path class="wash-2" transform="translate(2.5 2.5)" :d="LOOP_OUT" />
                <g v-if="solid" :fill="`url(#${sheenId})`"><path class="sheen" :d="LOOP_OUT" /></g>
                <path class="back" :d="LOOP_IN" />
                <path class="shade" :d="LOOP_SHADE" />
                <path class="edge" :d="LOOP_OUT" />
                <path class="edge edge--in" :d="LOOP_IN" />
                <path class="gloss" :d="LOOP_GLOSS" />
                <path class="gloss gloss--low" :d="LOOP_GLOSS_LOW" />
                <path class="crease" :d="LOOP_PLEATS" />
                <path class="pleat" d="M192 134C178 128 168 118 162 106L174 120Z" />
                <path class="pleat" d="M192 145C176 148 164 150 150 148L168 143Z" />
              </g>
            </g>
          </ArtSprite>
        </div>
      </div>

      <!-- nudo -->
      <div class="rb-node rb__knot" :style="{ transformOrigin: centerOrigin }">
        <ArtSprite name="knot" :view-box="knot.viewBox" class="rb-piece" :style="knot.place">
          <defs v-if="solid">
              <linearGradient :id="sheenId" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#fff" stop-opacity=".5" />
                <stop offset=".3" stop-color="#2a0f1c" stop-opacity=".4" />
                <stop offset=".52" stop-color="#fff" stop-opacity=".55" />
                <stop offset=".78" stop-color="#2a0f1c" stop-opacity=".45" />
                <stop offset="1" stop-color="#fff" stop-opacity=".2" />
              </linearGradient>
            </defs>
            <g :filter="`url(#${fid})`">
            <path class="wash" d="M176 122C184 111 216 111 226 122C233 134 231 152 223 161C212 169 188 169 178 161C170 151 170 133 176 122Z" />
            <path class="wash-2" transform="translate(2 2.5)" d="M176 122C184 111 216 111 226 122C233 134 231 152 223 161C212 169 188 169 178 161C170 151 170 133 176 122Z" />
            <g v-if="solid" :fill="`url(#${sheenId})`"><path class="sheen" d="M176 122C184 111 216 111 226 122C233 134 231 152 223 161C212 169 188 169 178 161C170 151 170 133 176 122Z" /></g>
            <path class="shade" d="M226 124C233 136 231 152 223 161C212 169 190 169 180 162C198 164 218 156 226 124Z" />
            <path class="edge" d="M176 122C184 111 216 111 226 122C233 134 231 152 223 161C212 169 188 169 178 161C170 151 170 133 176 122Z" />
            <path class="crease" d="M184 122C180 134 180 150 186 162M196 116C192 134 193 152 198 166M210 116C208 132 210 150 214 165" />
            <path class="gloss gloss--knot" d="M182 128C186 120 198 117 210 118" />
          </g>
        </ArtSprite>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rb {
  --_bow: var(--bow-color, var(--color-primary, #d48a9a));
  --_bow-dark: var(--bow-color-dark, var(--color-primary-strong, #b9647a));
  --_bow-soft: var(--bow-color-soft, var(--color-primary-soft, #f3d3d8));
  --_cool: color-mix(in srgb, var(--_bow-dark) 35%, #6f7ba6);
  display: block;
  width: 12rem;
}
/* Caja del dibujo (400 × 310, alto por aspect-ratio), nodos que la cubren y piezas en su ventana. */
.rb__box {
  position: relative;
  width: 100%;
  aspect-ratio: 400 / 310;
}
.rb__defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
}
.rb-node {
  position: absolute;
  inset: 0;
}
.rb-piece {
  position: absolute;
  display: block;
  height: auto;
  overflow: visible;
}

/* Pintura: dos lavados, sombra fría, borde de pigmento y luces en blanco. */
.wash {
  fill: var(--_bow);
  opacity: 0.58;
}
.wash-2 {
  fill: var(--_bow);
  opacity: 0.34;
}
.back {
  fill: var(--_bow-soft);
  opacity: 0.85;
}
.shade {
  fill: var(--_cool);
  opacity: 0.26;
}
.knot-shade {
  fill: var(--_cool);
  opacity: 0.3;
}
.edge {
  fill: none;
  stroke: var(--_bow-dark);
  stroke-opacity: 0.4;
  stroke-width: 1;
  stroke-linejoin: round;
}
.pleat {
  fill: var(--_bow-dark);
  opacity: 0.2;
}
.edge--in {
  stroke-opacity: 0.26;
}
.crease {
  fill: none;
  stroke: var(--_bow-dark);
  stroke-opacity: 0.32;
  stroke-width: 1.2;
  stroke-linecap: round;
}
.gloss {
  fill: none;
  stroke: #fff;
  stroke-opacity: 0.6;
  stroke-width: 3;
  stroke-linecap: round;
}
.gloss--low {
  stroke-opacity: 0.38;
  stroke-width: 2.2;
}
.gloss--knot {
  stroke-opacity: 0.7;
  stroke-width: 2.6;
}
.rb__ground {
  fill: var(--_cool);
  opacity: 0.14;
}

/* Satén opaco (`solid`): sin lavados translúcidos; el degradado `.sheen` da el brillo. */
.rb--solid .wash {
  opacity: 1;
}
.rb--solid .wash-2 {
  opacity: 0;
}
.rb--solid .back {
  opacity: 1;
  fill: color-mix(in srgb, var(--_bow-dark) 60%, var(--_bow));
}
.rb--solid .rb__ground {
  opacity: 0;
}
.rb--solid .shade {
  opacity: 0.22;
}
.rb--solid .edge {
  stroke-opacity: 0.55;
}
.rb--solid .gloss {
  stroke-opacity: 0.75;
}

/* Cada pieza crece o cae desde su punto de apoyo (en línea, en % de la caja): lazos y nudo
   desde el centro, colas desde arriba. */

/* Desatado: solo el nudo, chico. */
.rb__loop {
  transform: scale(0.04);
  opacity: 0;
  transition:
    transform calc(0.35s * var(--motion-scale, 1)) ease-in,
    opacity calc(0.25s * var(--motion-scale, 1)) ease-in;
}
.rb__tail {
  transform: scaleY(0.04) rotate(-6deg);
  opacity: 0;
  transition:
    transform calc(0.3s * var(--motion-scale, 1)) ease-in,
    opacity calc(0.2s * var(--motion-scale, 1)) ease-in;
}
.rb__knot {
  transform: scale(0.6);
  transition: transform calc(0.45s * var(--motion-scale, 1)) cubic-bezier(0.34, 1.56, 0.64, 1);
}
/* Atado: los lazos crecen con un poco de rebote y luego caen las colas, escalonadas. */
.is-tied .rb__loop,
.is-tied .rb__tail,
.is-tied .rb__knot {
  transform: none;
  opacity: 1;
}
.is-tied .rb__loop {
  transition:
    transform calc(0.9s * var(--motion-scale, 1)) cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity calc(0.3s * var(--motion-scale, 1)) ease-out;
}
.is-tied .rb__loop--r {
  transition-delay: calc(0.12s * var(--motion-scale, 1));
}
.is-tied .rb__tail {
  transition:
    transform calc(0.85s * var(--motion-scale, 1)) cubic-bezier(0.3, 1.45, 0.5, 1),
    opacity calc(0.25s * var(--motion-scale, 1)) ease-out;
  transition-delay: calc(0.42s * var(--motion-scale, 1));
}
.is-tied .rb__tail--r {
  transition-delay: calc(0.55s * var(--motion-scale, 1));
}
.is-tied .rb__knot {
  transition-delay: calc(0.05s * var(--motion-scale, 1));
}

/* Vaivén: va en un grupo interno para no pelear con la transición de entrada. */
.is-sway.is-tied .rb__tail--l .rb__tail-sway {
  animation: rb-sway-l calc(3.6s * var(--motion-scale, 1)) ease-in-out infinite alternate;
}
.is-sway.is-tied .rb__tail--r .rb__tail-sway {
  animation: rb-sway-r calc(4.2s * var(--motion-scale, 1)) ease-in-out infinite alternate;
  animation-delay: calc(-1.3s * var(--motion-scale, 1));
}
.is-sway.is-tied .rb__loop--l .rb__loop-sway {
  animation: rb-breathe calc(5s * var(--motion-scale, 1)) ease-in-out infinite alternate;
}
.is-sway.is-tied .rb__loop--r .rb__loop-sway {
  animation: rb-breathe calc(5.6s * var(--motion-scale, 1)) ease-in-out infinite alternate-reverse;
}

@keyframes rb-sway-l {
  from {
    transform: rotate(-3.5deg);
  }
  to {
    transform: rotate(3deg);
  }
}
@keyframes rb-sway-r {
  from {
    transform: rotate(3.5deg);
  }
  to {
    transform: rotate(-3deg);
  }
}
@keyframes rb-breathe {
  from {
    transform: rotate(-1.4deg) scale(1);
  }
  to {
    transform: rotate(1.4deg) scale(1.025);
  }
}
@media (prefers-reduced-motion: reduce) {
  .rb__loop,
  .rb__tail,
  .rb__knot {
    transition: none !important;
  }
  .rb__tail-sway,
  .rb__loop-sway {
    animation: none !important;
  }
}
</style>
