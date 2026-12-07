import { onBeforeUnmount } from 'vue'
import QRCode from 'qrcode'
import { createAssetResolver } from '@/services/assetService'
import { linkedImagePdf } from '@/services/cardPdfService'
import cottonTexture from '@/effects/assets/textura-algodon.svg?url'
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  cardStyle,
  drawShareCard,
  QR_LEVEL,
  shareCardText,
  shareFileName,
  shareMessage,
  shareCardDesign,
  shareRoute,
  type CardContext,
  type CardImage,
  type QrMatrix,
} from '@/services/shareCardService'
import { themeAssets } from '@/themes'
import type { ThemeFont, ThemeManifest } from '@/themes/types'
import type { PanelBrand, PanelInvitation } from '@/types/panel'

export interface ShareCard {
  /** El PDF que se manda: la imagen, y al tocarla se abre la invitación. */
  pdf: File
  /** La imagen sola (JPEG), para la vista previa o para descargarla. */
  image: File
  /** URL local de cada uno (se liberan al salir del panel). */
  previewUrl: string
  pdfUrl: string
}

/** Lo que el lienzo no puede leer de un archivo roto: la imagen se omite y ya. */
function loadImage(url: string | null): Promise<CardImage | null> {
  if (!url) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // en desarrollo la media viene de otro origen
    img.onload = () => resolve({ image: img, width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => resolve(null)
    img.src = url
  })
}

/** Los colores de la invitación que el panel puso en el documento (`--color-*`). */
function documentColors(): Record<string, string> {
  const style = getComputedStyle(document.documentElement)
  return Object.fromEntries(
    ['bg', 'text', 'primary', 'primary-soft', 'accent-strong'].map((t) => [
      t,
      style.getPropertyValue(`--color-${t}`).trim(),
    ]),
  )
}

/**
 * La invitación para WhatsApp, con el tema del evento (ver shareCardService): la imagen y
 * el PDF que la lleva con el enlace oculto (tocar cualquier parte la abre). Se arma al abrir
 * la vista previa; así el botón "Enviar" comparte de inmediato (Safari solo deja compartir
 * justo después del toque).
 */
export function useShareCard() {
  const urls = new Set<string>()
  onBeforeUnmount(() => urls.forEach((u) => URL.revokeObjectURL(u)))

  /**
   * `colors`: la paleta ya calculada (token → color). Sin ella se leen del documento, donde
   * el panel pone los de la invitación; el gestor, que tiene los suyos, la pasa.
   */
  async function render(
    brand: PanelBrand,
    theme: ThemeManifest,
    fonts: Record<string, ThemeFont>,
    invitation: Pick<PanelInvitation, 'id' | 'label' | 'passes' | 'url'>,
    colors?: Record<string, string>,
  ): Promise<ShareCard> {
    const resolve = createAssetResolver(brand.assets ?? {}, themeAssets(theme.id))
    const decor = theme.sections['hero-envelope']?.decor ?? {}
    const style = cardStyle(colors ?? documentColors(), fonts)
    // El diseño: el del evento (`tarjeta_diseno`), si no el del tema, si no el de siempre.
    const design = shareCardDesign(brand.card?.design, theme.shareCard)
    const stationery = design === 'papeleria'

    // Sin las fuentes cargadas, el lienzo usaría la letra del sistema.
    const fontsReady = Promise.all(
      [
        `40px "${style.script}"`,
        `40px "${style.serif}"`,
        `italic 40px "${style.serif}"`,
        `400 40px "${style.engraved}"`,
        `500 40px "${style.engraved}"`,
        `500 40px "${style.caps}"`,
      ].map((font) => document.fonts.load(font).catch(() => [])),
    )
    // El fondo propio del evento (con el sobre); si no hay, el papel del tema y su lacre. La
    // de papelería lleva su lacre aunque haya fondo, y las fibras de su papel.
    const own = resolve(brand.card?.background)
    const [background, paper, seal, frame, crest, texture] = await Promise.all([
      loadImage(own),
      loadImage(own || stationery ? null : resolve(theme.page?.image)),
      loadImage(own && !stationery ? null : resolve(decor.seal)),
      loadImage(stationery ? null : resolve(brand.card?.frame)),
      loadImage(resolve(brand.card?.seal)),
      loadImage(stationery ? cottonTexture : null),
    ])
    const pool =
      design === 'alberca'
        ? Object.fromEntries(
            await Promise.all(
              Object.entries({
                palm: 'palmera.svg',
                palmLight: 'palmera-clara.svg',
                ladder: 'escalerilla.svg',
                ball: 'pelota-playa.svg',
                flamingo: 'flamenco-inflable.svg',
              }).map(async ([key, file]) => [key, await loadImage(resolve(file))] as const),
            ),
          )
        : undefined
    await fontsReady

    // Corrección por diseño (ver QR_LEVEL): Q en la de siempre, L en la de papelería.
    const { modules } = QRCode.create(invitation.url, { errorCorrectionLevel: QR_LEVEL[design] })
    const qr: QrMatrix = { size: modules.size, data: modules.data }

    const canvas = document.createElement('canvas')
    canvas.width = CARD_WIDTH
    canvas.height = CARD_HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Este navegador no puede crear la imagen.')
    drawShareCard(
      ctx as unknown as CardContext,
      {
        background,
        paper,
        seal,
        qr,
        frame,
        crest,
        frameZone: brand.card?.frame_zone,
        design,
        texture,
        pool,
      },
      shareCardText(brand, invitation),
      style,
    )

    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.92))
    if (!blob) throw new Error('No se pudo crear la imagen.')
    const jpeg = new Uint8Array(await blob.arrayBuffer())
    const pdfBytes = linkedImagePdf(
      jpeg,
      CARD_WIDTH,
      CARD_HEIGHT,
      invitation.url,
      `Invitación · ${brand.title}`,
    )
    const image = new File([blob], shareFileName(invitation, 'jpg'), { type: 'image/jpeg' })
    const pdf = new File([pdfBytes], shareFileName(invitation, 'pdf'), { type: 'application/pdf' })
    const previewUrl = URL.createObjectURL(image)
    const pdfUrl = URL.createObjectURL(pdf)
    urls.add(previewUrl)
    urls.add(pdfUrl)
    return { pdf, image, previewUrl, pdfUrl }
  }

  /**
   * Manda el PDF con su mensaje (sin el enlace: va oculto en la invitación). En el celular
   * abre el menú de compartir; en la computadora lo descarga y abre WhatsApp con el mensaje
   * escrito. Devuelve qué se hizo, para decirlo en pantalla.
   */
  async function send(
    card: ShareCard,
    invitation: PanelInvitation,
  ): Promise<'shared' | 'downloaded' | 'cancelled'> {
    const text = shareMessage(invitation)
    if (shareRoute(navigator, card.pdf) === 'share') {
      try {
        await navigator.share({ files: [card.pdf], text })
        return 'shared'
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
        // Si el menú de compartir falla, se cae a descargar.
      }
    }
    download(card, 'pdf')
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
    return 'downloaded'
  }

  function download(card: ShareCard, what: 'pdf' | 'image'): void {
    const a = Object.assign(document.createElement('a'), {
      href: what === 'pdf' ? card.pdfUrl : card.previewUrl,
      download: (what === 'pdf' ? card.pdf : card.image).name,
    })
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  return { render, send, download }
}
