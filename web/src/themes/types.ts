import type {
  ButtonStyle,
  CardStyle,
  CornerStyle,
  DecorSprite,
  DesktopWidth,
  EdgeStyle,
  FilletStyle,
  PatternStyle,
  SectionBackground,
  SectionConfig,
  SilhouetteStyle,
  TextureStyle,
} from '@/types/event'

export interface ThemeFont {
  family: string
  /** Pesos disponibles en Google Fonts; omitir si la fuente solo tiene 400. */
  weights?: number[]
}

export interface ThemeSectionDefaults {
  variant?: string
  background?: SectionBackground
  effects?: string[]
  /** Ancho en escritorio si el layout no dice otra cosa (por defecto, toda la fila). */
  desktop?: DesktopWidth
  /** Ranura de decoración → nombre de archivo (se busca en media del evento y luego en assets del tema). */
  decor?: Record<string, string>
  /** Ranura de decoración → figuras de su imagen, para animarlas por separado. */
  sprites?: Record<string, DecorSprite>
  /** false = sin panel: la sección va directo sobre el papel (la portada). */
  panel?: boolean
  /**
   * Estampado propio de la sección cuando el layout no trae el suyo (`estampado`): gana sobre
   * `sectionPattern`. Con la página difuminada, una sección con fondo y estampado es una franja
   * estampada (p. ej. vichy) entre franjas lisas.
   */
  pattern?: PatternStyle
  /** Portada sobre con forro: costura, adornos, dibujo del forro y encabezado que pone el tema. */
  stitching?: SectionConfig['stitching']
  ornaments?: SectionConfig['ornaments']
  lining_pattern?: SectionConfig['lining_pattern']
  heading?: SectionConfig['heading']
  photo_card?: SectionConfig['photo_card']
  full_photo?: SectionConfig['full_photo']
  /** Clima: íconos sin luna de noche, si la sección no dice otra cosa. */
  no_moon?: SectionConfig['no_moon']
  /**
   * Color propio del panel (un token, p. ej. "panel-pearl"). La sección toma su turno en
   * la rotación de `panels`, así los fondos de las demás no se recorren.
   */
  panelColor?: string
}

/** Decoración que flota en las orillas de la página (mariposas, corazones…). */
export interface FloatingDecorItem {
  file: string
  /** Altura en la página, en % del alto total ("40%"). */
  top: string
  side: 'left' | 'right'
  /** Ancho (por ejemplo "1.6rem"). */
  size: string
  /** Voltear horizontalmente para que mire hacia el otro lado. */
  flip?: boolean
}

/** Decoración que cruza la pantalla de vez en cuando (mariposas en vuelo). */
export interface FlightItem {
  file: string
  /** Ancho (por ejemplo "1.6rem"). */
  size: string
  /** ltr = de izquierda a derecha. */
  direction: 'ltr' | 'rtl'
  /** Segundos de cada ciclo (vuela el 40 % y espera el resto). */
  duration: number
  /** Segundos antes del primer vuelo. */
  delay: number
  /** Voltear la imagen para que mire hacia donde vuela. */
  flip?: boolean
}

export interface ThemeManifest {
  id: string
  /** Nombre para el editor del gestor ("Jardín azul"). */
  label?: string
  /** Tema de fondo oscuro: el panel del dueño y la tarjeta para compartir van en su versión oscura. */
  dark?: boolean
  /** Rol tipográfico → fuente por defecto (el layout puede sobrescribirla en la pestaña tipografia). */
  fonts: Record<string, ThemeFont>
  /** Fondo de toda la página (debajo de las secciones). */
  page?: SectionBackground
  /** Decoraciones flotantes de toda la página. */
  floating?: FloatingDecorItem[]
  /** Decoraciones que cruzan la pantalla (también en el celular). */
  flights?: FlightItem[]
  /**
   * Confeti de papel metálico que cae despacio por toda la pantalla (con los colores de la
   * paleta). count: cuántos pedacitos a la vez. La invitación lo puede apagar o encender.
   */
  confetti?: { count?: number }
  /**
   * Lo que cae por toda la pantalla si la invitación no elige (bloque "pagina", `petalos`):
   * pétalos (`true`) o estrellitas (`'stars'`).
   */
  petals?: boolean | 'stars'
  /**
   * Fotos de estrella (archivos de la media o de los adornos) para las que caen: se reparten
   * entre ellas y giran despacio. Sin ellas, la estrellita dibujada en oro.
   */
  fallingStars?: string[]
  /**
   * Lo que el tema pone por defecto en los detalles que la invitación también puede elegir
   * (bloque "pagina"): la orilla de las franjas (`default`, o por color de fondo: `paper`,
   * `frame`…), el estilo de los botones, los títulos con brillo de metal y las esquinas de
   * los paneles.
   */
  edges?: { default?: EdgeStyle } & Record<string, EdgeStyle | undefined>
  buttons?: ButtonStyle
  metallic?: boolean
  corners?: CornerStyle
  /** Textura de tela del fondo de los paneles (terciopelo, satén, gasa, lino, papel). */
  texture?: TextureStyle
  /** Silueta y filete de las tarjetas, y títulos en relieve (los pone el tema, la invitación los cambia). */
  silhouette?: SilhouetteStyle
  fillet?: FilletStyle
  /** Forma de las tarjetas (papel de barba); la invitación la puede cambiar. */
  card?: CardStyle
  /**
   * Diseño de la imagen para WhatsApp que arma el panel ("Enviar"): `papeleria` (tarjeta con
   * muesca, filete y lacre) o `sobre` (el de siempre). La invitación lo cambia con `tarjeta_diseno`.
   */
  shareCard?: 'sobre' | 'papeleria' | 'alberca'
  /** Estampado de tela de toda la página (rayas, vichy, lunares). */
  pattern?: PatternStyle
  /**
   * Estampado por defecto de los paneles (las secciones con panel) cuando la sección no trae el
   * suyo en el layout (`estampado`). La portada y las secciones sin panel no lo llevan.
   */
  sectionPattern?: PatternStyle
  /**
   * Secciones difuminadas por defecto (como `pagina,,difuminar`): ninguna es tarjeta; las que
   * traen fondo son franjas y las demás van sobre el color liso de la página.
   */
  blend?: boolean
  relief?: boolean
  /**
   * Fondos que se turnan los paneles sin fondo propio (en el layout o en el tema), para
   * que dos secciones seguidas no se vean iguales.
   */
  panels?: SectionBackground[]
  /** Defaults por tipo de sección. */
  sections: Record<string, ThemeSectionDefaults>
}
