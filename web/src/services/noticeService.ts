import type { InvitationNotice } from '@/types/invitation'
import { ENGRAVED_ICONS, type EngravedIconKey } from './engravedIconService'

/**
 * Avisos que saltan al abrir la invitación personal: sus dibujos y cuáles faltan por ver en
 * este dispositivo. Lógica pura, sin Vue ni DOM.
 */

/** El recordatorio de la fecha límite: sale una vez por cada día que falta. */
export const DEADLINE_KIND = 'confirmacion'

const DRAWINGS: Record<string, EngravedIconKey[]> = {
  [DEADLINE_KIND]: ['calendario'],
  vestimenta: ['vestido', 'traje'],
  ubicacion: ['pin'],
  personalizable: [],
}

/** Dibujos de línea del tipo de aviso (interior de un <svg viewBox="0 0 48 48">). */
export function noticeDrawings(kind: string): string[] {
  return (DRAWINGS[kind] ?? []).map((key) => ENGRAVED_ICONS[key])
}

/** Huella corta del texto (djb2): un aviso cambiado vuelve a salir. */
function hash(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0
  return h.toString(36)
}

/** Llave con la que se recuerda que este aviso ya se vio. */
export function noticeKey(token: string, notice: InvitationNotice, days?: number): string {
  const mark = notice.kind === DEADLINE_KIND ? String(days) : hash(notice.text)
  return `aviso-${token}-${notice.kind}-${mark}`
}

export function pendingNotices(
  token: string,
  notices: InvitationNotice[],
  days: number | undefined,
  seen: (key: string) => boolean,
): InvitationNotice[] {
  return notices.filter((notice) => !seen(noticeKey(token, notice, days)))
}
