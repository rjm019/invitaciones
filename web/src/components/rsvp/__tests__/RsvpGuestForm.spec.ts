import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { Invitation } from '@/types/invitation'
import RsvpGuestForm from '../RsvpGuestForm.vue'

const invitation = (): Invitation =>
  ({
    label: null,
    passes: 2,
    guests: [],
    remaining: 2,
    open: true,
    closed_message: null,
    deadline: null,
    dedication: null,
  }) as Invitation

describe('RsvpGuestForm', () => {
  it('el botón de envío dice «Enviar» si la sección no lo cambia', () => {
    const wrapper = mount(RsvpGuestForm, { props: { invitation: invitation() } })
    expect(wrapper.find('button.guest-form__submit').text()).toBe('Enviar')
  })

  it('el botón de envío toma el texto configurado', () => {
    const wrapper = mount(RsvpGuestForm, {
      props: { invitation: invitation(), sendLabel: 'Confirmar asistencia' },
    })
    expect(wrapper.find('button.guest-form__submit').text()).toBe('Confirmar asistencia')
  })
})
