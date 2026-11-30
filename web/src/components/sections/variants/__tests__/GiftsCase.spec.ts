import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { sectionVariants, skinVariants } from '@/components/sectionVariants'
import { provideEvent } from '@/composables/useEvent'
import { forGeneralLink } from '@/services/giftService'
import { realText } from '@/services/realTextService'
import { withContent } from '@/services/sectionService'
import type { EventConfig, EventGifts, ResolvedSection, SectionConfig } from '@/types/event'
import GiftsCase from '../GiftsCase.vue'

const copy = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useClipboard', () => ({ useClipboard: () => ({ copied: { value: null }, copy }) }))

const GIFTS: EventGifts = {
  stores: [
    { store: 'liverpool', name: 'Liverpool', note: '', url: 'https://mesa.example/1', event_number: '5123' },
  ],
  envelope: {
    title: 'Transferencia',
    text: 'Gracias',
    bank: 'BBVA',
    account: '012180001234567891',
    holder: 'Titular',
    box: true,
    hidden: false,
    private: true,
  },
}

function render(
  gifts: EventGifts | null,
  section: Record<string, unknown> = {},
  files: Record<string, string> = { 'estuche-regalo.webp': '/a/estuche.webp' },
) {
  const event = { gifts, envelope: null }
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => event as unknown as EventConfig),
          resolveAsset: computed(() => (name?: string | null) => files[name ?? ''] ?? null),
        })
        return () => h(GiftsCase, { section: { decor: {}, effects: [], ...section } as unknown as ResolvedSection })
      },
    }),
    { attachTo: document.body },
  )
}

describe('mesa de regalos con estuche', () => {
  it('es una variante de regalos y las pieles nuevas quedan registradas', () => {
    expect(sectionVariants.gifts!.estuche).toBeTypeOf('function')
    expect(sectionVariants.gifts!.rosa).toBeUndefined()
    expect(skinVariants.rsvp).toContain('perforado')
    expect(skinVariants.hotels).toContain('perforado')
    expect(skinVariants['envelope-rain']).toContain('perforado')
    expect(skinVariants.dedications).toContain('carta')
  })

  it('sin tiendas ni sobres: el estuche con estrellas, el título en arco (una vez para leer) y el texto', () => {
    const w = render({ stores: [], envelope: null }, { title: 'Regalos con cariño', text: 'Tu presencia' })
    expect(w.find('.gcs__gift').attributes('src')).toBe('/a/estuche.webp')
    expect(w.findAll('.gcs__spark')).toHaveLength(6)
    expect(w.find('textPath').text()).toBe('Regalos con cariño')
    expect(w.find('.gcs__arc').attributes('aria-hidden')).toBe('true')
    expect(realText(w.find('[data-text="title"]').element)).toBe('Regalos con cariño')
    expect(w.find('[data-text="text"]').text()).toBe('Tu presencia')
    expect(w.find('.gcs__cards').exists()).toBe(false)
    w.unmount()
  })

  it('un título largo se parte en arco y línea, sin perder palabras', () => {
    const title = 'Si quieres consentirme con flores, que sean joyas o detalles para esta noche tan especial'
    const w = render(null, { title })
    const arc = w.find('textPath').text()
    const rest = w.find('.gcs__rest').text()
    expect(arc.length).toBeLessThanOrEqual(46)
    expect(`${arc} ${rest}`).toBe(title)
    expect(realText(w.find('[data-text="title"]').element)).toBe(title)
    w.unmount()
  })

  it('sin estuche, el título va recto', () => {
    const w = render(null, { decor: { gift_case: null } })
    expect(w.find('.gcs__gift').exists()).toBe(false)
    expect(w.find('.gcs__arc').exists()).toBe(false)
    expect(w.find('[data-text="title"]').text()).toBe('Mesa de regalos')
    w.unmount()
  })

  it('cada sobrecito gira: la cara que no se ve queda inerte y el foco la sigue', async () => {
    const w = render(GIFTS)
    expect(w.findAll('.gcs__card')).toHaveLength(2)
    const card = w.findAll('.gcs__card')[0]!
    const [front, back] = card.findAll('.gcs__face')
    expect(back!.attributes('inert')).toBeDefined()
    await front!.find('.gcs__toggle').trigger('click')
    await nextTick()
    expect(card.classes()).toContain('is-open')
    expect(front!.attributes('inert')).toBeDefined()
    expect(back!.attributes('inert')).toBeUndefined()
    expect(front!.find('.gcs__toggle').attributes('aria-pressed')).toBe('true')
    expect(back!.element.contains(document.activeElement)).toBe(true)
    await back!.find('.gcs__copy').trigger('click')
    expect(copy).toHaveBeenCalledWith('5123', 'store-0')
    expect(card.classes()).toContain('is-open')
    await back!.trigger('click')
    expect(card.classes()).not.toContain('is-open')
    expect(w.find('[data-text="account"]').text()).toBe('0121 8000 1234 5678 91')
    w.unmount()
  })

  it('por el enlace general no hay datos bancarios ni giro', () => {
    const event = forGeneralLink({ gifts: GIFTS } as unknown as EventConfig)
    const w = render(event.gifts!)
    expect(w.html()).not.toContain('012180001234567891')
    expect(w.find('.gcs__card.is-fixed .gcs__toggle').exists()).toBe(false)
    expect(w.find('.gcs__private').text()).toContain('invitación personal')
    w.unmount()
  })

  it('con `estuche`, la sección se muestra con solo título o texto; las demás, igual que antes', () => {
    const event = { gifts: { stores: [], envelope: null }, hotels: [], music: {} } as unknown as EventConfig
    const shown = (s: Partial<SectionConfig>) =>
      withContent([{ type: 'gifts', ...s } as SectionConfig], event, 0).length
    expect(shown({ variant: 'estuche', title: 'Regalos' })).toBe(1)
    expect(shown({ variant: 'estuche', text: 'Gracias' })).toBe(1)
    expect(shown({ variant: 'estuche' })).toBe(0)
    expect(shown({ variant: 'volteo', title: 'Regalos' })).toBe(0)
    expect(shown({ title: 'Regalos' })).toBe(0)
  })

  it('con las ranuras, el frente es la foto del sobre y los lacres son foto', () => {
    const w = render(GIFTS, {
      decor: { envelope_closed: '/a/sobre.webp', seal: '/a/lacre.webp' },
    })
    const fronts = w.findAll('.gcs__face--front')
    expect(fronts).toHaveLength(2)
    for (const front of fronts) {
      expect(front.classes()).toContain('is-photo')
      expect(front.attributes('style')).toContain('/a/sobre.webp')
      expect(front.find('.gcs__seal img').attributes('src')).toBe('/a/lacre.webp')
    }
    expect(w.find('.gcs__flap').exists()).toBe(false)
    w.unmount()
  })

  it('con los efectos, destello sobre el estuche y los lacres, y estampado', () => {
    expect(render(GIFTS).find('.fx-glint').exists()).toBe(false)
    const w = render(GIFTS, {
      effects: ['metal-glint', 'seal-stamp'],
      decor: { seal: '/a/lacre.webp' },
    })
    expect(w.findAll('.fx-glint')).toHaveLength(3)
    expect(w.find('.gcs__press').classes()).toContain('fx-reveal-target')
    w.unmount()
  })
})
