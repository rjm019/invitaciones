<script setup lang="ts">
import { computed } from 'vue'
import FxText from '@/components/ui/FxText.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useEvent } from '@/composables/useEvent'
import { vReveal } from '@/directives/reveal'
import { decorOr } from '@/services/decorService'
import starUrl from '@/themes/_shared/assets/estrella.svg?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Bendición coronada ("corona"): una tiara (ranura `corona`, `imagen_corona`; sin ella,
 * `tiara-oro.webp` de la media o de los adornos compartidos) montada al centro sobre la orilla de
 * arriba de una tarjeta de papel con doble filete de oro de esquinas cóncavas y una estrellita en
 * cada esquina; la tarjeta deja aire para que la tiara no toque el nombre. Dentro: en caligrafía el
 * `titulo` (sin él, el nombre de la festejada: bloque `firma`), el rótulo en versalitas
 * (`subtitulo` o la frase del evento), el mensaje (`texto`) y los grupos de la familia. Al pie,
 * montado sobre la orilla, un racimo de estrellas (ranuras `estrella` y `estrella_cinco`) con el
 * lacre al centro si hay ranura `lacre`. Efectos: `corona_desciende` (la tiara baja y se asienta),
 * `lacre_estampado`, `destello` (reflejo sobre la tiara y el lacre) y `pan_de_oro` en el nombre.
 * La tarjeta está quieta. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const has = (effect: string) => props.section.effects.includes(effect)

const name = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || '',
)
const heading = computed(() => props.section.title || name.value)
// El rótulo y el mensaje no se pintan dos veces si dicen lo mismo.
const norm = (v?: string | null) => (v ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
const label = computed(() => {
  const own = props.section.subtitle || event.value.subtitle || ''
  return norm(own) === norm(props.section.text) ? '' : own
})
const groups = computed(() => event.value.family)
const corners = ['tl', 'tr', 'bl', 'br']
const crown = computed(() =>
  decorOr(props.section.decor, 'crown', resolveAsset.value('tiara-oro.webp')),
)
const star = computed(() => decorOr(props.section.decor, 'star', starUrl))
const starFive = computed(() => decorOr(props.section.decor, 'star_five', star.value))
const seal = computed(() => decorOr(props.section.decor, 'seal', null))
// El racimo del pie: estrellas a los lados (del lacre, si lo hay).
const cluster = computed(() =>
  [
    { src: star.value, side: 'small' },
    { src: starFive.value, side: 'big' },
    { src: starFive.value, side: 'big' },
    { src: star.value, side: 'small' },
  ].filter((s): s is { src: string; side: string } => !!s.src),
)
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })
</script>

<template>
  <div class="bcr" :class="{ 'bcr--crowned': !!crown }">
    <!-- Lo que se mueve es el envoltorio; la sombra va en la foto, que está quieta. -->
    <div v-if="crown" class="bcr__crown" aria-hidden="true">
      <div v-reveal="has('crown-drop')" class="bcr__tiara" data-fx-crown>
        <img :src="crown" alt="" draggable="false" loading="lazy" decoding="async" />
        <span v-if="has('metal-glint')" class="fx-glint" :style="glint(crown)" />
      </div>
    </div>
    <div class="bcr__card">
      <span class="bcr__frame bcr__frame--outer" aria-hidden="true" />
      <span class="bcr__frame bcr__frame--inner" aria-hidden="true" />
      <template v-if="star">
        <img
          v-for="c in corners"
          :key="c"
          :src="star"
          alt=""
          class="bcr__star"
          :class="`bcr__star--${c}`"
          draggable="false"
          loading="lazy"
        />
      </template>

      <h2 v-if="heading" class="bcr__heading" :data-text="section.title ? 'title' : 'signature'">
        <FxText :text="heading" :effects="section.effects" />
      </h2>
      <p v-if="label" class="bcr__label" data-text="subtitle">{{ label }}</p>
      <p v-if="section.text" class="bcr__text" data-text="text">{{ section.text }}</p>
      <template v-if="groups.length">
        <span class="bcr__rule" aria-hidden="true"><img v-if="star" :src="star" alt="" draggable="false" loading="lazy" /></span>
        <div class="bcr__groups">
          <div v-for="(group, i) in groups" :key="i" class="bcr__group">
            <p class="bcr__role" data-text="role">{{ group.role }}</p>
            <p class="bcr__names" data-text="names">
              <span v-for="(n, j) in group.names" :key="j">{{ n }}</span>
            </p>
          </div>
        </div>
      </template>
    </div>
    <!-- El detalle del pie, montado sobre la orilla de abajo. -->
    <div v-if="cluster.length || seal" class="bcr__foot" aria-hidden="true">
      <img
        v-for="(s, i) in cluster.slice(0, 2)"
        :key="`l${i}`"
        :src="s.src"
        alt=""
        class="bcr__spark"
        :class="`bcr__spark--${s.side}`"
        draggable="false"
        loading="lazy"
      />
      <span v-if="seal" v-reveal="has('seal-stamp')" class="bcr__seal" data-fx-stamp>
        <WaxSeal tone="gold" size="100%" seed="corona" :image="seal" />
        <span v-if="has('metal-glint')" class="fx-glint" :style="{ ...glint(seal), '--fx-delay': '1.6s' }" />
      </span>
      <img
        v-for="(s, i) in cluster.slice(2)"
        :key="`r${i}`"
        :src="s.src"
        alt=""
        class="bcr__spark"
        :class="`bcr__spark--${s.side}`"
        draggable="false"
        loading="lazy"
      />
    </div>
  </div>
</template>

<style scoped>
.bcr {
  /* la tiara: 560 x 261; su aro descansa sobre la orilla de la tarjeta */
  --bcr-crown: min(62cqi, 15rem);
  container-type: inline-size;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 0.4rem 0.2rem;
}
.bcr__crown {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: center;
  /* se encima un tercio de su alto */
  margin-bottom: calc(var(--bcr-crown) * -0.15);
  pointer-events: none;
}
.bcr__tiara {
  position: relative;
  width: var(--bcr-crown);
}
.bcr__tiara img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 560 / 261;
  filter: drop-shadow(0 2px 2px rgb(20 0 4 / 0.35)) drop-shadow(0 8px 8px rgb(20 0 4 / 0.3));
}
.bcr__card {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 1rem;
  padding: 2.4rem 2rem 3.4rem;
  text-align: center;
  color: var(--color-text);
  background:
    radial-gradient(
      120% 80% at 50% 30%,
      transparent 55%,
      color-mix(in srgb, var(--color-oro, var(--color-accent)) 14%, transparent)
    ),
    var(--color-paper, var(--color-surface));
  box-shadow: var(--shadow-card);
}
/*
 * El filete de esquinas cóncavas: cuatro arcos (círculo con centro en la esquina del filete) y
 * cuatro rectas que salen donde termina cada arco. Dos, uno dentro del otro.
 */
.bcr__frame {
  --c: var(--color-oro, var(--color-accent));
  --r: 1.5rem;
  --arc: transparent calc(var(--r) - 1.5px), var(--c) calc(var(--r) - 1px), var(--c) var(--r),
    transparent calc(var(--r) + 0.5px);
  position: absolute;
  inset: var(--d);
  pointer-events: none;
  background:
    radial-gradient(circle at 0 0, var(--arc)) left top / calc(var(--r) + 1px) calc(var(--r) + 1px) no-repeat,
    radial-gradient(circle at 100% 0, var(--arc)) right top / calc(var(--r) + 1px) calc(var(--r) + 1px) no-repeat,
    radial-gradient(circle at 0 100%, var(--arc)) left bottom / calc(var(--r) + 1px) calc(var(--r) + 1px) no-repeat,
    radial-gradient(circle at 100% 100%, var(--arc)) right bottom / calc(var(--r) + 1px) calc(var(--r) + 1px) no-repeat,
    linear-gradient(var(--c), var(--c)) var(--r) top / calc(100% - 2 * var(--r)) 1px no-repeat,
    linear-gradient(var(--c), var(--c)) var(--r) bottom / calc(100% - 2 * var(--r)) 1px no-repeat,
    linear-gradient(var(--c), var(--c)) left var(--r) / 1px calc(100% - 2 * var(--r)) no-repeat,
    linear-gradient(var(--c), var(--c)) right var(--r) / 1px calc(100% - 2 * var(--r)) no-repeat;
}
.bcr__frame--outer {
  --d: 0.55rem;
}
.bcr__frame--inner {
  --d: 0.85rem;
  opacity: 0.65;
}
.bcr__star {
  position: absolute;
  width: 0.8rem;
  height: 0.8rem;
}
.bcr__star--tl {
  top: 0.65rem;
  left: 0.65rem;
}
.bcr__star--tr {
  top: 0.65rem;
  right: 0.65rem;
}
.bcr__star--bl {
  bottom: 0.65rem;
  left: 0.65rem;
}
.bcr__star--br {
  right: 0.65rem;
  bottom: 0.65rem;
}
.bcr--crowned .bcr__card {
  /* lo que la tiara tapa de la tarjeta, y aire hasta el nombre */
  padding-top: calc(var(--bcr-crown) * 0.15 + 1.9rem);
}
.bcr__heading :deep(.fxt__gleam-text) {
  color: var(--color-oro, var(--color-accent));
}
.bcr__heading {
  margin: 0;
  max-width: 100%;
  font-family: var(--t-title-font, var(--t-signature-font, var(--font-script)));
  font-weight: 400;
  font-size: calc(clamp(2.5rem, 13cqi, 3.2rem) * var(--t-title-size, var(--t-signature-size, 1)));
  line-height: 1.15;
  overflow-wrap: anywhere;
  color: var(--t-title-color, var(--t-signature-color, var(--color-primary)));
}
.bcr__label {
  margin: 0;
  max-width: 17rem;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.72rem * var(--t-subtitle-size, 1));
  line-height: 1.9;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--color-text));
}
.bcr__text {
  margin: 0;
  max-width: 18.5rem;
  font-family: var(--t-text-font, var(--font-serif));
  font-weight: 500;
  font-size: calc(0.8rem * var(--t-text-size, 1));
  line-height: 2;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--t-text-color, var(--color-text));
}
.bcr__rule {
  display: grid;
  grid-template-columns: 3rem auto 3rem;
  align-items: center;
  gap: 0.6rem;
}
.bcr__rule::before,
.bcr__rule::after {
  content: '';
  height: 1px;
  background: color-mix(in srgb, var(--color-oro, var(--color-accent)) 80%, transparent);
}
.bcr__rule img {
  width: 0.75rem;
  height: 0.75rem;
}
.bcr__groups {
  display: grid;
  gap: 1.1rem;
}
.bcr__role {
  margin: 0 0 0.35rem;
  font-family: var(--t-role-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.64rem * var(--t-role-size, 1));
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--t-role-color, var(--color-primary));
}
.bcr__names {
  display: grid;
  margin: 0;
  font-family: var(--t-names-font, var(--font-serif));
  font-size: calc(1.3rem * var(--t-names-size, 1));
  line-height: 1.35;
  color: var(--t-names-color, var(--color-text));
}
.bcr__foot {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  margin-top: -2.1rem;
  pointer-events: none;
}
.bcr__spark {
  height: auto;
  filter: drop-shadow(0 3px 3px rgb(20 0 4 / 0.35));
}
.bcr__spark--small {
  width: 1.1rem;
  rotate: -10deg;
}
.bcr__spark--big {
  width: 1.7rem;
  rotate: 12deg;
}
.bcr__seal {
  position: relative;
  display: block;
  width: 4.6rem;
  margin-inline: 0.15rem;
}
.bcr__seal :deep(.seal) {
  display: block;
  width: 100%;
}
</style>
