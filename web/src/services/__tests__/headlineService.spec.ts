import { describe, expect, it } from 'vitest'
import { splitHeadline } from '../headlineService'

describe('splitHeadline', () => {
  it('separa la exclamación del arranque con sus emojis', () => {
    expect(
      splitHeadline('Girls only! 💕 Un día de sol, diversión y mucho pink para disfrutar entre mamás y niñas.'),
    ).toEqual({
      lead: 'Girls only! 💕',
      rest: 'Un día de sol, diversión y mucho pink para disfrutar entre mamás y niñas.',
    })
  })

  it('acepta signos de apertura y preguntas', () => {
    expect(splitHeadline('¿Lista para nadar? Trae tu toalla.')).toEqual({
      lead: '¿Lista para nadar?',
      rest: 'Trae tu toalla.',
    })
  })

  it('sin arranque, o si el mensaje es solo eso, todo es texto', () => {
    expect(splitHeadline('Un día de sol.')).toEqual({ lead: '', rest: 'Un día de sol.' })
    expect(splitHeadline('¡Hola!')).toEqual({ lead: '', rest: '¡Hola!' })
  })
})
