import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/services/http'
import type { PanelNotice } from '@/types/panel'
import NoticesCard from '../NoticesCard.vue'

const templates = [
  { kind: 'confirmacion', label: 'Recordatorio de confirmación', default: 'Confirma {cuando}' },
  { kind: 'vestimenta', label: 'Dresscode', default: 'Dresscode formal' },
  { kind: 'ubicacion', label: 'Ubicación', default: 'Revisa la ubicación' },
  { kind: 'personalizable', label: 'Personalizable', default: '' },
]

function render(items: PanelNotice[] = [], max = 2, change = vi.fn().mockResolvedValue(undefined)) {
  const wrapper = mount(NoticesCard, {
    props: { notices: { max, items, templates }, open: true, change },
  })
  const add = (kind: string) => wrapper.find(`button[data-kind="${kind}"]`)
  return { wrapper, change, add }
}

describe('NoticesCard', () => {
  it('agrega desde las plantillas, se edita y se guarda en orden', async () => {
    const { wrapper, change, add } = render()
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined()

    await add('vestimenta').trigger('click')
    await add('confirmacion').trigger('click')
    expect(wrapper.text()).toContain('2 de 2')
    expect(wrapper.find('.notices__preview').text()).toBe('Ejemplo: Confirma mañana')
    await wrapper.find('textarea').setValue('All black')
    await wrapper.findAll('.notices__tools button')[1]?.trigger('click') // bajar el primero
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(change).toHaveBeenCalledWith([
      { kind: 'confirmacion', text: 'Confirma {cuando}' },
      { kind: 'vestimenta', text: 'All black' },
    ])
    expect(wrapper.text()).toContain('quedaron guardados')
  })

  it('el recordatorio va una sola vez y al llenarse no deja agregar', async () => {
    const { wrapper, add } = render([{ kind: 'confirmacion', text: '{cuando}' }])
    expect(add('confirmacion').attributes('disabled')).toBeDefined()
    await add('ubicacion').trigger('click')
    expect(wrapper.find('fieldset').attributes('disabled')).toBeDefined()
  })

  it('quitar todos guarda la lista vacía', async () => {
    const { wrapper, change } = render([{ kind: 'vestimenta', text: 'All black' }])
    await wrapper.find('.notices__remove').trigger('click')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(change).toHaveBeenCalledWith([])
  })

  it('muestra el error del servidor', async () => {
    const error = new ApiError('No', 422, { notices: ['Escribe el texto de cada aviso.'] })
    const { wrapper, add } = render([], 2, vi.fn().mockRejectedValue(error))
    await add('personalizable').trigger('click')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('.p-error').text()).toBe('Escribe el texto de cada aviso.')
  })
})
