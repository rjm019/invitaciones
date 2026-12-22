<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import FxText from '@/components/ui/FxText.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { decorOr } from '@/services/decorService'
import type { ResolvedSection } from '@/types/event'

/**
 * Bendición bajo papel vegetal ("vellum"): una tarjeta de papel de barba (`paper-card`) con
 * el rótulo en versalitas (`subtitulo`), los grupos de la familia (quiénes son y sus nombres:
 * mis papás, mis padrinos…), el título si lo hay, el mensaje (`texto`) y la firma (la
 * festejada, en caligrafía). Encima, una hoja de papel vegetal translúcida con un lacre al
 * centro cubre la tarjeta; al entrar a la vista, la hoja sube y se desvanece (solo transform
 * y opacity) y deja leer el texto, que se alcanza a ver doble a través de ella. Con "menos
 * movimiento" la hoja ya está descubierta. El lacre toma el tono y las letras del tema
 * (`--seal-gold`, `--seal-serif`, `--seal-initials`). Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()

const root = ref<HTMLElement | null>(null)
const shown = useInView(root, { threshold: 0.45 })

// El rótulo (`subtitulo`) y el mensaje (`texto`) no se pintan dos veces si dicen lo mismo.
const norm = (v?: string | null) => (v ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
const same = computed(() => !!props.section.subtitle && norm(props.section.subtitle) === norm(props.section.text))

const groups = computed(() => event.value.family)
const signature = computed(
  () => event.value.celebrant.short_name || event.value.celebrant.full_name || '',
)

// Sello propio (`imagen_lacre`): una imagen redonda en lugar del lacre dibujado.
const sealImage = computed(() => decorOr(props.section.decor, 'seal', null))

// El lacre: letras de imprenta si el tema lo pide (la caligráfica no se lee a ese tamaño).
const sealPlain = ref(false)
const sealInitials = ref<string | undefined>(undefined)
onMounted(() => {
  const css = getComputedStyle(document.documentElement)
  sealPlain.value = css.getPropertyValue('--seal-serif').trim() !== ''
  const initials = css.getPropertyValue('--seal-initials').replace(/["'\s]/g, '')
  sealInitials.value = initials || undefined
})
</script>

<template>
  <div ref="root" class="bv" :class="{ 'is-open': shown }">
    <div class="bv__stack">
      <div class="bv__card paper-card">
        <p v-if="section.subtitle" class="bv__label" data-text="subtitle">{{ section.subtitle }}</p>
        <div v-if="groups.length" class="bv__groups">
          <div v-for="(group, i) in groups" :key="i" class="bv__group" :class="{ 'bv__group--memorial': group.memorial }">
            <span v-if="group.memorial" class="bv__star" aria-hidden="true">✦</span>
            <p class="bv__role" data-text="role">{{ group.role }}</p>
            <p class="bv__names" data-text="names">
              <span v-for="(n, j) in group.names" :key="j">{{ n }}</span>
            </p>
          </div>
        </div>
        <h2 v-if="section.title" class="bv__title" data-text="title">
          <FxText :text="section.title" :effects="section.effects" />
        </h2>
        <span v-if="section.text && !same" class="bv__rule" aria-hidden="true" />
        <p v-if="section.text && !same" class="bv__text" data-text="text">{{ section.text }}</p>
        <p v-if="signature" class="bv__signature" data-text="signature">{{ signature }}</p>
      </div>

      <!-- La hoja de papel vegetal: sube y se desvanece al entrar a la vista. -->
      <div class="bv__veil paper-card" aria-hidden="true">
        <span class="bv__seal"
          ><img v-if="sealImage" :src="sealImage" alt="" class="bv__seal-img" /><WaxSeal
            v-else
            tone="gold"
            size="100%"
            :plain="sealPlain"
            :initials="sealInitials"
            seed="vellum"
        /></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bv {
  container-type: inline-size;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 0.4rem;
}
.bv__stack {
  position: relative;
  /* la barba recorta la sombra de afuera: va en este envoltorio */
  filter: drop-shadow(0 1px 1px rgb(60 30 40 / 0.14)) drop-shadow(0 12px 18px rgb(60 30 40 / 0.22));
}
.bv__card {
  display: grid;
  justify-items: center;
  gap: 0.9rem;
  padding: 2.6rem 1.6rem 2.2rem;
  text-align: center;
  color: var(--color-text);
  background: var(--color-paper, var(--color-surface));
}
.bv__label {
  margin: 0;
  max-width: 17rem;
  font-family: var(--t-subtitle-font, var(--font-caps));
  font-weight: 500;
  font-size: calc(0.7rem * var(--t-subtitle-size, 1));
  line-height: 1.7;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--t-subtitle-color, var(--color-text));
}
.bv__groups {
  display: grid;
  gap: 1.1rem;
}
.bv__star {
  display: block;
  margin-bottom: 0.2rem;
  font-size: 0.7rem;
  color: var(--color-primary);
}
.bv__group--memorial .bv__names {
  font-style: italic;
  opacity: 0.85;
}
.bv__role {
  margin: 0 0 0.3rem;
  font-family: var(--t-role-font, var(--font-caps));
  font-size: calc(0.66rem * var(--t-role-size, 1));
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--t-role-color, var(--color-oro, var(--color-accent)));
}
.bv__names {
  display: grid;
  gap: 0.1rem;
  margin: 0;
  font-family: var(--t-names-font, var(--font-serif));
  font-size: calc(1.3rem * var(--t-names-size, 1));
  line-height: 1.25;
  color: var(--t-names-color, var(--color-text));
}
.bv__title {
  margin: 0.2rem 0 0;
  font-family: var(--t-title-font, var(--font-display));
  font-weight: 500;
  font-size: calc(2.3rem * var(--t-title-size, 1));
  line-height: 1.1;
  color: var(--t-title-color, var(--color-oro, var(--color-primary)));
}
.bv__rule {
  width: 3.4rem;
  height: 1px;
  background: color-mix(in srgb, var(--color-text) 45%, transparent);
}
.bv__text {
  margin: 0;
  max-width: 20rem;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(0.92rem * var(--t-text-size, 1));
  line-height: 1.75;
  color: var(--t-text-color, var(--color-text));
}
.bv__signature {
  margin: 0.2rem 0 0;
  font-family: var(--t-signature-font, var(--font-script));
  font-size: calc(2.2rem * var(--t-signature-size, 1));
  line-height: 1.2;
  color: var(--t-signature-color, var(--color-oro, var(--color-primary)));
}

/* El papel vegetal: un poco más grande que la tarjeta, translúcido, con el lacre al centro. */
.bv__veil {
  position: absolute;
  inset: -0.5rem -0.4rem;
  display: grid;
  place-items: center;
  background:
    linear-gradient(160deg, rgb(255 255 255 / 0.62), rgb(255 255 255 / 0.3) 55%, rgb(255 255 255 / 0.5)),
    color-mix(in srgb, var(--color-paper, var(--color-surface)) 70%, transparent);
  box-shadow: inset 0 0 1rem rgb(255 255 255 / 0.5);
  opacity: 1;
  transform: translateY(0);
  pointer-events: none;
  will-change: transform, opacity;
}
.bv__seal {
  width: 4.6rem;
  filter: drop-shadow(0 4px 6px rgb(60 30 40 / 0.35));
}
.is-open .bv__veil {
  opacity: 0;
  transform: translateY(-112%);
  transition:
    transform calc(1.7s * var(--motion-scale)) cubic-bezier(0.55, 0.05, 0.25, 1) calc(0.35s * var(--motion-scale)),
    opacity calc(1.2s * var(--motion-scale)) ease-in calc(0.9s * var(--motion-scale));
}
.bv__seal-img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 50%;
  box-shadow: 0 4px 8px rgb(60 30 40 / 0.3);
}
.is-open .bv__seal {
  opacity: 0;
  transition: opacity calc(0.5s * var(--motion-scale)) ease-out calc(0.1s * var(--motion-scale));
}

@media (prefers-reduced-motion: reduce) {
  .bv__veil {
    display: none;
  }
}
</style>
