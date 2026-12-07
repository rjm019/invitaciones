/**
 * Separa el arranque de un mensaje («Girls only! 💕») del resto, para darle letra grande:
 * todo hasta el primer «!» o «?» que cierre una exclamación o pregunta, con los emojis que lo
 * sigan. Si no hay arranque así (o el mensaje es solo eso), todo va como texto.
 */
export interface Headline {
  lead: string
  rest: string
}

const LEAD = /^(.{2,60}?[!?](?:\s*\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)*)\s+(\S[\s\S]*)$/u

export function splitHeadline(text: string): Headline {
  const clean = text.trim()
  const match = clean.match(LEAD)
  return match ? { lead: match[1]!, rest: match[2]! } : { lead: '', rest: clean }
}
