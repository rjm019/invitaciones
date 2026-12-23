<?php

namespace App\Services\Design;

/**
 * Todo lo que se puede poner en invitacion.csv, en un solo lugar: secciones, campos,
 * adornos, bloques de texto, colores, fuentes y efectos. Lo usan el lector del CSV (orden
 * y alias), el builder (nombres en español → contrato en inglés) y el editor del gestor
 * (arma sus formularios con toArray()). Las claves de datos van en español porque son las
 * que la persona ve en el CSV; las del contrato (config) van en inglés.
 *
 * Agregar un tipo de sección: una entrada en SECTIONS + su componente en la web
 * (sectionRegistry) + sus defaults en el tema.
 */
final class Catalog
{
    public const VERSION = 1;

    /** Bloques de invitacion.csv que no son secciones. */
    public const RESERVED = ['evento', 'colores', 'fuentes', 'textos', 'pagina', 'pliego'];

    /**
     * Pliegos: hojas grandes que reúnen varias secciones (`pliego,<id>,<campo>,<valor>`; cada
     * sección entra a uno con su campo `pliego`). `value` es el del CSV; `to` el del config.
     */
    public const SHEET_FIELDS = [
        ['key' => 'forma', 'label' => 'Forma de la hoja', 'input' => 'select', 'help' => 'Vacío: la hoja lleva la forma de las tarjetas.', 'options' => [
            ['value' => 'troquel', 'label' => 'Troquelada', 'to' => 'troquel'],
            ['value' => 'perforado', 'label' => 'Boleto perforado', 'to' => 'perforado'],
            ['value' => 'barba', 'label' => 'Papel de barba', 'to' => 'deckle'],
            ['value' => 'recta', 'label' => 'Recta con filete', 'to' => 'straight'],
            ['value' => 'sobre', 'label' => 'Sobre (borde de arriba en V)', 'to' => 'envelope'],
        ]],
        ['key' => 'tono', 'label' => 'Tono del papel', 'input' => 'select', 'options' => [
            ['value' => 'papel', 'label' => 'Papel marfil', 'to' => 'paper'],
            ['value' => 'rosa', 'label' => 'Rosa claro', 'to' => 'rose'],
            ['value' => 'lino', 'label' => 'Lino', 'to' => 'linen'],
        ]],
        ['key' => 'giro', 'label' => 'Giro (grados)', 'input' => 'number', 'min' => -3, 'max' => 3, 'step' => 0.1, 'help' => 'De -3 a 3; vacío, la hoja alterna sola.'],
        ['key' => 'ancho', 'label' => 'Ancho (%)', 'input' => 'number', 'min' => 80, 'max' => 100, 'step' => 1, 'help' => 'De 80 a 100.'],
        ['key' => 'divisor', 'label' => 'Divisor entre secciones', 'input' => 'select', 'options' => [
            ['value' => 'ramita', 'label' => 'Ramita', 'to' => 'sprig'],
            ['value' => 'filete', 'label' => 'Filete', 'to' => 'rule'],
            ['value' => 'ninguno', 'label' => 'Ninguno', 'to' => 'none'],
        ]],
        ['key' => 'marco', 'label' => 'Marco', 'input' => 'text', 'max_length' => 120, 'help' => 'Marco de flores grabadas alrededor: peonias (el dibujo propio) o una imagen de la media. Vacío o ninguno: sin marco.'],
    ];

    /** Máximo de pliegos por invitación. */
    public const MAX_SHEETS = 20;

    /** Nombres viejos o alternativos de secciones → nombre del formato. */
    public const ALIASES = [
        'sobre' => 'portada',
        'familia' => 'bendicion',
        'save_the_date' => 'fecha',
        'dress_code' => 'vestimenta',
        'hoteles' => 'hospedaje',
        'spotify' => 'playlist',
        'solo_adultos' => 'sin_ninos',
        'dedicatorias' => 'dedicatoria',
        'regalos' => 'mesa_regalos',
        'mesa_de_regalos' => 'mesa_regalos',
    ];

    /** Paleta: nombre en el CSV → token CSS (--color-<token>). Los demás nombres pasan tal cual. */
    public const COLORS = [
        'fondo' => ['token' => 'bg', 'label' => 'Fondo', 'help' => 'El color del papel de toda la página.'],
        'texto' => ['token' => 'text', 'label' => 'Texto', 'help' => 'Párrafos, datos y nombres.'],
        'primario' => ['token' => 'primary', 'label' => 'Principal', 'help' => 'Títulos, números grandes y detalles dorados.'],
        'primario_fuerte' => ['token' => 'primary-strong', 'label' => 'Principal oscuro', 'help' => 'Bordes y detalles que necesitan más contraste.'],
        'primario_claro' => ['token' => 'primary-soft', 'label' => 'Principal claro', 'help' => 'Rellenos suaves y brillos.'],
        'acento' => ['token' => 'accent', 'label' => 'Acento', 'help' => 'El segundo color de la invitación (el azul en NAT).'],
        'acento_suave' => ['token' => 'accent-soft', 'label' => 'Acento suave', 'help' => 'Fondos claros de tarjetas y cuadros.'],
        'acento_fuerte' => ['token' => 'accent-strong', 'label' => 'Acento fuerte', 'help' => 'Botones del panel y el QR de la tarjeta.'],
        'superficie' => ['token' => 'surface', 'label' => 'Tarjetas', 'help' => 'Fondo de tarjetas y formularios.'],
        'marco' => ['token' => 'frame', 'label' => 'Marco', 'help' => 'Marcos y fondos de color (el del Dress Code).'],
        'sobre' => ['token' => 'envelope', 'label' => 'Sobre', 'help' => 'El color del sobre de la portada "Sobre con forro estampado"; vacío, usa el principal claro.'],
        'papel' => ['token' => 'paper', 'label' => 'Papel', 'help' => 'El de las franjas claras: con secciones difuminadas, una sección con este fondo se ve como una hoja que asoma por una rasgadura.'],
    ];

    /** Fuentes: rol en el CSV → rol CSS (--font-<rol>). */
    public const FONTS = [
        'script' => ['role' => 'script', 'label' => 'Manuscrita', 'help' => 'Títulos con trazo: "Itinerario", "Save the date".'],
        'script_mono' => ['role' => 'script-mono', 'label' => 'Manuscrita sencilla', 'help' => 'Frases y detalles.'],
        'serif' => ['role' => 'serif', 'label' => 'Texto', 'help' => 'Párrafos y datos.'],
        'caps' => ['role' => 'caps', 'label' => 'Mayúsculas', 'help' => 'Etiquetas y subtítulos espaciados.'],
        'display' => ['role' => 'display', 'label' => 'Números', 'help' => 'La fecha grande y la cuenta regresiva.'],
        'button' => ['role' => 'button', 'label' => 'Botones', 'help' => 'Los botones de la invitación.'],
        'engraved' => ['role' => 'engraved', 'label' => 'Grabado', 'help' => 'Mayúsculas finas de la imagen para WhatsApp.'],
    ];

    /** Efectos: nombre en el CSV → nombre en código. */
    public const EFFECTS = [
        'aparecer' => ['effect' => 'reveal', 'label' => 'Aparecer', 'help' => 'La sección entra suave al llegar a ella.'],
        'parallax' => ['effect' => 'parallax', 'label' => 'Profundidad', 'help' => 'La foto se mueve un poco más lento que la página.'],
        'flotar' => ['effect' => 'float', 'label' => 'Flotar', 'help' => 'Los adornos se mecen despacio.'],
        'brillo' => ['effect' => 'shine', 'label' => 'Brillo', 'help' => 'Un destello cruza los botones.'],
        'linea' => ['effect' => 'timeline-fill', 'label' => 'Línea que se llena', 'help' => 'La línea del itinerario se llena al bajar.'],
        'escribir' => ['effect' => 'typewriter', 'label' => 'Máquina de escribir', 'help' => 'El texto aparece letra por letra.'],
        'destellos' => ['effect' => 'sparkle', 'label' => 'Destellos', 'help' => 'Estrellitas doradas que titilan detrás.'],
        'cascada' => ['effect' => 'cascade', 'label' => 'Cascada', 'help' => 'Los elementos entran uno tras otro.'],
        'acercamiento' => ['effect' => 'ken-burns', 'label' => 'Acercamiento', 'help' => 'La foto se acerca muy despacio.'],
        'cambio_de_color' => ['effect' => 'color-shift', 'label' => 'Cambio de color', 'help' => 'El fondo pasa despacio por los tonos del tema.'],
        'horizonte' => ['effect' => 'skyline', 'label' => 'Horizonte de Nueva York', 'help' => 'Los edificios de Manhattan pasan despacio al pie de la sección y sus ventanas se encienden.'],
        'reflectores' => ['effect' => 'searchlights', 'label' => 'Reflectores', 'help' => 'Haces de luz que barren el cielo, como en un estreno.'],
        'luces' => ['effect' => 'city-lights', 'label' => 'Luces de ciudad', 'help' => 'Luces suaves y desenfocadas que flotan detrás.'],
        'escarcha' => ['effect' => 'glitter', 'label' => 'Escarcha', 'help' => 'Brillitos que caen despacio.'],
        'reflejo' => ['effect' => 'sheen', 'label' => 'Reflejo plateado', 'help' => 'De vez en cuando una luz cruza los títulos y los filos claros.'],
        'panoramica' => ['effect' => 'pan', 'label' => 'Panorámica', 'help' => 'La imagen de fondo se desliza despacio de lado a lado.'],
        'difuminar' => ['effect' => 'blend', 'label' => 'Difuminar (sin cortes)', 'help' => 'La sección deja de verse como tarjeta: llega a las orillas y se funde con las de arriba y abajo. Con color de fondo es una franja.'],
        'bola_disco' => ['effect' => 'disco-ball', 'label' => 'Bola disco', 'help' => 'Bolas de espejos que giran colgadas arriba, con destellos y sus reflejos de luz por toda la sección.'],
        'iconos' => ['effect' => 'city-icons', 'label' => 'Íconos de la ciudad', 'help' => 'La Estatua, un taxi, el Empire State, un pretzel… dibujados a los costados, que se mecen despacio.'],
        'taxi' => ['effect' => 'taxi', 'label' => 'Taxis', 'help' => 'Taxis que cruzan la sección por el pie, uno hacia cada lado.'],
        'franja_ciudad' => ['effect' => 'icon-strip', 'label' => 'Franja de la ciudad', 'help' => 'Una hilera de dibujos de Nueva York a lo largo de la orilla de arriba.'],
        'aparecer_zoom' => ['effect' => 'reveal-zoom', 'label' => 'Aparecer con acercamiento', 'help' => 'La sección entra creciendo desde un poco más chica.'],
        'aparecer_deslizar' => ['effect' => 'reveal-slide', 'label' => 'Aparecer deslizando', 'help' => 'La sección entra desde un costado (alterna izquierda y derecha).'],
        'aparecer_giro' => ['effect' => 'reveal-tilt', 'label' => 'Aparecer con giro', 'help' => 'La sección entra levantándose, como una tarjeta que se abre.'],
        'velo' => ['effect' => 'veil', 'label' => 'Velo', 'help' => 'Un tul marfil que ondea despacio sobre la sección.'],
        'luces_disco' => ['effect' => 'disco-lights', 'label' => 'Reflejos de bola disco', 'help' => 'Puntos de luz que recorren la sección, como los reflejos de una bola disco.'],
        'encaje_giratorio' => ['effect' => 'lace-spin', 'label' => 'Encaje que gira', 'help' => 'Carpetas de encaje que giran muy despacio en las esquinas, detrás del contenido.'],
        'encaje_ondulante' => ['effect' => 'lace-wave', 'label' => 'Encaje ondulante', 'help' => 'Las orillas de encaje de arriba y abajo se mecen como una tela con brisa.'],
        'encaje_dibujado' => ['effect' => 'lace-draw', 'label' => 'Encaje que se dibuja', 'help' => 'Al llegar a la sección, una flor de encaje se dibuja trazo a trazo en dos esquinas.'],
        'foco' => ['effect' => 'spotlight', 'label' => 'Foco de escenario', 'help' => 'Al llegar a la sección se enciende un haz de luz sobre el centro y los bordes se oscurecen, como cuando alguien canta.'],
        'foco_viaja' => ['effect' => 'spotlight-travel', 'label' => 'Foco que recorre', 'help' => 'El haz de luz de escenario se enciende y recorre la sección de lado a lado.'],
        'perlas_destello' => ['effect' => 'pearl-glint', 'label' => 'Perlas con destello', 'help' => 'Un collar de perlas al borde de arriba; un destello lo recorre perla por perla.'],
        'satin_brillo' => ['effect' => 'satin-sweep', 'label' => 'Brillo de satén', 'help' => 'Un barrido de brillo, como luz sobre satén, cruza el fondo de vez en cuando.'],
        'cortinaje_mece' => ['effect' => 'drape-sway', 'label' => 'Cortinaje que se mece', 'help' => 'Guirnaldas de gasa con perlas cuelgan arriba y se balancean con suavidad.'],
        'perlas_cuelgan' => ['effect' => 'pearl-strands', 'label' => 'Hilos de perlas', 'help' => 'Hilos de perlas caen desde arriba al entrar a la sección y se balancean.'],
        'petalos' => ['effect' => 'petals', 'label' => 'Pétalos que caen', 'help' => 'Pétalos blancos que caen muy despacio, meciéndose y girando.'],
        'polvo_luz' => ['effect' => 'light-dust', 'label' => 'Polvo de luz', 'help' => 'Motas de luz pequeñas que suben lentamente y se encienden y apagan.'],
        'tul_respira' => ['effect' => 'tulle-breathe', 'label' => 'Tul que respira', 'help' => 'Velos de tul en las orillas que ondean como cortinas con brisa.'],
        'bordado_aparece' => ['effect' => 'stitch-in', 'label' => 'Título bordado', 'help' => 'El título aparece de a poco y debajo se cose una línea de puntadas.'],
        'tinta' => ['effect' => 'ink', 'label' => 'Título en tinta', 'help' => 'Al llegar a la sección, el título aparece como tinta que se asienta en el papel (de transparente a firme, con un desplazamiento mínimo).'],
        'luz_rasante' => ['effect' => 'raking-light', 'label' => 'Luz rasante', 'help' => 'De vez en cuando una luz cálida y baja cruza la sección despacio y hace notar el relieve del papel.'],
        'papel_entra' => ['effect' => 'paper-in', 'label' => 'Papel que entra', 'help' => 'La tarjeta entra como si la sacaran de un sobre: sube y se endereza.'],
        'respira' => ['effect' => 'breathe', 'label' => 'Respirar', 'help' => 'El panel crece y se encoge apenas, como si respirara.'],
        'dibujo_vivo' => ['effect' => 'living-drawing', 'label' => 'Dibujo vivo', 'help' => 'Los dibujos de línea de la ubicación (iglesia y hacienda) se dibujan trazo a trazo al llegar y cobran vida: campanas que se mecen, árboles con brisa, aves y ventanas que se encienden.'],
        'maquina_escribir' => ['effect' => 'typewriter-title', 'label' => 'Título a máquina de escribir', 'help' => 'Al llegar a la sección, el título (y los nombres de la portada) se escriben letra por letra con un cursor de tinta. El texto completo siempre está ahí para los lectores de pantalla.'],
        'tinta_seca' => ['effect' => 'ink-dry', 'label' => 'Tinta que se seca', 'help' => 'Las letras del título aparecen húmedas, en el color de acento, y se asientan en la tinta de la página de izquierda a derecha.'],
        'caligrafia' => ['effect' => 'calligraphy', 'label' => 'Caligrafía que se traza', 'help' => 'El título (o el "&" de los nombres) se va descubriendo de izquierda a derecha, como si una pluma lo escribiera.'],
        'sello_estampado' => ['effect' => 'stamp', 'label' => 'Letras estampadas', 'help' => 'Las letras del título caen una tras otra y se asientan como un sello que se estampa en el papel.'],
        'pan_de_oro' => ['effect' => 'gold-leaf', 'label' => 'Brillo de pan de oro', 'help' => 'De vez en cuando un brillo dorado recorre el título, el monograma y los lacres de la sección.'],
        'papel_picado' => ['effect' => 'papel-picado', 'label' => 'Papel picado (banderines)', 'help' => 'Un tendedero de banderas de papel picado, de colores de la paleta, cuelga arriba y se mece con la brisa.'],
        'cempasuchil' => ['effect' => 'marigold', 'label' => 'Pétalos de cempasúchil', 'help' => 'Pétalos naranjas, rosas y amarillos que caen meciéndose.'],
        'flores_brotan' => ['effect' => 'bloom', 'label' => 'Flores que brotan', 'help' => 'Gerberas y cempasúchil brotan en las esquinas al llegar a la sección y luego se mecen apenas.'],
        'corazon_late' => ['effect' => 'heartbeat', 'label' => 'Corazón que late', 'help' => 'Un corazón sagrado arriba late con doble pulso y sus rayos giran muy despacio.'],
        'notas' => ['effect' => 'music-notes', 'label' => 'Notas musicales', 'help' => 'Notas musicales que suben desde abajo y se desvanecen.'],
        'sarape' => ['effect' => 'sarape-drift', 'label' => 'Sarape que se desliza', 'help' => 'Una franja de sarape al pie de la sección se desliza despacio de lado.'],
        'azulejos_voltean' => ['effect' => 'tile-flip', 'label' => 'Azulejos que se voltean', 'help' => 'Una cenefa de azulejos en la orilla de arriba; al llegar, se voltean uno tras otro.'],
        'mariachis' => ['effect' => 'mariachi-band', 'label' => 'Mariachis tocando', 'help' => 'Un trío de mariachis chico al pie de la sección: se mecen, rasguean y abren el acordeón, y las notas salen de sus instrumentos.'],
        'globos' => ['effect' => 'balloons', 'label' => 'Globos que suben', 'help' => 'Globos con su hilo suben desde abajo por los costados, meciéndose, y se pierden arriba, cada uno a su tiempo.'],
        'listones' => ['effect' => 'ribbon-curls', 'label' => 'Listones rizados', 'help' => 'Rizos de listón cuelgan de las dos esquinas de arriba y se mecen como resortes suaves.'],
        'lazo_se_ata' => ['effect' => 'bow-tie', 'label' => 'Moño que se ata', 'help' => 'Un moño arriba, al centro, se ata al llegar a la sección y luego mece sus colas.'],
        'nubes' => ['effect' => 'clouds', 'label' => 'Nubes que pasan', 'help' => 'Nubes suaves cruzan la sección muy despacio, en dos capas a distinta velocidad.'],
        'movil' => ['effect' => 'crib-mobile', 'label' => 'Móvil de cuna', 'help' => 'Un móvil de cuna chico cuelga arriba y se balancea con su luna, estrellas, nube y globo.'],
        'margaritas' => ['effect' => 'daisies', 'label' => 'Margaritas que brotan', 'help' => 'Una hilera de margaritas al pie brota una tras otra al llegar a la sección y luego se mece apenas.'],
        'burbujas' => ['effect' => 'bubbles', 'label' => 'Burbujas de jabón', 'help' => 'Burbujas de jabón, con su brillo, suben despacio y se desvanecen.'],
        'gansito' => ['effect' => 'goose-walk', 'label' => 'Gansito que pasea', 'help' => 'Un gansito con gorro y dos globos cruza la sección por el pie, andando de un lado a otro.'],
        'guirnalda' => ['effect' => 'garland', 'label' => 'Guirnalda de listón', 'help' => 'Un moño grande arriba, al centro, del que cuelgan dos listones en guirnalda con ramas de hojas, bayas y una margarita: se ata al llegar a la sección y luego se mece apenas.'],
        'ciguena' => ['effect' => 'stork-flight', 'label' => 'Cigüeñas que cruzan', 'help' => 'Una cigüeña con un bultito colgado del pico cruza la parte alta de la sección despacio, aleteando; más tarde otra, más chica, cruza en sentido contrario.'],
        'juguetes' => ['effect' => 'baby-icons', 'label' => 'Juguetes de bebé', 'help' => 'Un osito, un biberón, una sonaja, un patito, zapatitos y más, chicos, a los costados de la sección: entran uno tras otro y se mecen a destiempo.'],
        'franja_bebe' => ['effect' => 'baby-strip', 'label' => 'Hilera de juguetes', 'help' => 'Una hilera de cosas de bebé al pie de la sección, parejas en la base, como juguetes en una repisa; cada una se mece o da un saltito a su tiempo.'],
        'letterpress' => ['effect' => 'letterpress', 'label' => 'Prensa (letterpress)', 'help' => 'El título se imprime al llegar: baja apenas, como presionado contra el papel, y queda en bajorrelieve.'],
        'estrellas_fugaces' => ['effect' => 'shooting-stars', 'label' => 'Estrellas fugaces', 'help' => 'Cada pocos segundos una estrella de oro cruza en diagonal con su estela, detrás del contenido.'],
        'estallido_estrellas' => ['effect' => 'star-burst', 'label' => 'Estallido de estrellas', 'help' => 'Un solo estallido de estrellas que giran y se desvanecen: al abrir el sobre en las portadas "sobre con forro" (estrellas) y "sobre vaquero" (estrellas, moños, sombreros y herraduras) y, en las demás secciones, al llegar a ellas.'],
        'destello' => ['effect' => 'metal-glint', 'label' => 'Destello en metales', 'help' => 'Cada tanto un reflejo barre los lacres, la tiara y el estuche (en los diseños con piezas en foto).'],
        'lacre_estampado' => ['effect' => 'seal-stamp', 'label' => 'Lacres que se estampan', 'help' => 'Cada lacre cae y rebota apenas al llegar a él, como un sello que se estampa.'],
        'corona_desciende' => ['effect' => 'crown-drop', 'label' => 'Joya que desciende', 'help' => 'La tiara (o la joya) baja y se asienta al llegar a ella.'],
        'entrada_alterna' => ['effect' => 'slide-alternate', 'label' => 'Entran de un lado y de otro', 'help' => 'Los boletos de ubicación y hospedaje entran alternando desde la izquierda y la derecha.'],
        'piezas_caen' => ['effect' => 'drop-in', 'label' => 'Piezas que caen una a una', 'help' => 'Las polaroids de la galería caen ladeadas y se acomodan una tras otra.'],
        'iconos_rodeo' => ['effect' => 'rodeo-icons', 'label' => 'Sombreros y botas a los lados', 'help' => 'Sombrero, botas, herradura, moño, estrella de sheriff y caballito, chicos, a los costados de la sección: entran uno tras otro y se mecen a destiempo.'],
        'franja_rodeo' => ['effect' => 'rodeo-strip', 'label' => 'Hilera de rodeo', 'help' => 'Una hilera de sombreros, botas, herraduras y moños al pie de la sección; cada uno se mece o da un saltito a su tiempo.'],
        'banderitas' => ['effect' => 'pennants', 'label' => 'Banderines de feria', 'help' => 'Una guirnalda de banderines (rosa, vichy y cuero) cruza la parte alta de la sección; se despliegan al llegar y se mecen.'],
        'caballito' => ['effect' => 'rocking-horse', 'label' => 'Caballito mecedor', 'help' => 'Un caballito mecedor rosa con su silla entra por una esquina de abajo y se mece.'],
        'palmeras' => ['effect' => 'palm-trees', 'label' => 'Palmeras rosas a los lados', 'help' => 'Palmeras rosas en las dos orillas de la sección, meciéndose despacio.'],
        'franja_alberca' => ['effect' => 'pool-strip', 'label' => 'Alberca al pie', 'help' => 'Una franja de alberca al pie de la sección, con la pelota de playa y el flamenco inflable flotando.'],
        'reflejo_agua' => ['effect' => 'water-light', 'label' => 'Reflejo de agua', 'help' => 'La red de luz del agua, muy tenue, se desliza detrás del contenido.'],
        'iconos_alberca' => ['effect' => 'pool-icons', 'label' => 'Cosas de alberca a los lados', 'help' => 'Dona inflable, lentes de corazón, chancla, pelota, traje de baño y moño, chicos, a los costados.'],
        'calcomanias_playa' => ['effect' => 'beach-stickers', 'label' => 'Calcomanías de playa', 'help' => 'Conchas, estrella de mar, helado, patín, tabla de surf, sombrilla, bolsa y cosas de spa (bata, mascarilla, esmalte, toallas, flor) en las esquinas.'],
        'sol_playa' => ['effect' => 'beach-sun', 'label' => 'Sol de playa', 'help' => 'Un sol con carita asoma girando en la esquina de arriba.'],
        'convertible' => ['effect' => 'convertible', 'label' => 'Convertible rosa', 'help' => 'Un convertible rosa cruza al pie de la sección.'],
        'estrellas_estallan' => ['effect' => 'star-pop', 'label' => 'Estrellas que estallan al encenderse', 'help' => 'En el itinerario de constelación, cada estrella suelta chispas cuando se enciende.'],
    ];

    /** Otros nombres de efectos que ya aceptaba el Excel. */
    public const EFFECT_ALIASES = [
        'serenata' => 'mariachis',
        'cambio_color' => 'cambio_de_color',
        'colores' => 'cambio_de_color',
        'ciudad' => 'horizonte',
        'brillitos' => 'escarcha',
        'paneo' => 'panoramica',
        'integrar' => 'difuminar',
        'sin_cortes' => 'difuminar',
        'disco' => 'bola_disco',
        'reflejos_disco' => 'luces_disco',
        'polvo' => 'polvo_luz',
        'luciernagas' => 'polvo_luz',
        'bordado' => 'bordado_aparece',
        'foco_escenario' => 'foco',
        'saten' => 'satin_brillo',
        'luz' => 'luz_rasante',
        'banderines' => 'papel_picado',
        'petalos_cempasuchil' => 'cempasuchil',
        'lazo' => 'lazo_se_ata',
        'movil_cuna' => 'movil',
        'ganso' => 'gansito',
        'ciguenas' => 'ciguena',
        'cosas_bebe' => 'juguetes',
        'hilera_bebe' => 'franja_bebe',
    ];

    /** Palabras que apagan los efectos que el tema trae por defecto. */
    public const NO_EFFECTS = ['ninguno', 'none'];

    /** Bloques de texto que comparten todas las secciones (y el bloque global "textos"). */
    public const TEXTS = [
        'titulo' => ['block' => 'title', 'label' => 'Título'],
        'subtitulo' => ['block' => 'subtitle', 'label' => 'Subtítulo'],
        'texto' => ['block' => 'text', 'label' => 'Texto'],
        'boton' => ['block' => 'button', 'label' => 'Botón'],
    ];

    /** Lo que se puede cambiar de cada bloque de texto: <bloque>_fuente, _color, _tamano. */
    public const TEXT_PROPS = [
        'fuente' => ['prop' => 'font', 'label' => 'Letra'],
        'color' => ['prop' => 'color', 'label' => 'Color'],
        'tamano' => ['prop' => 'size', 'label' => 'Tamaño'],
    ];

    /** El tamaño de un texto va de 50 % a 250 % del que pone el tema. */
    public const TEXT_SIZE_MIN = 50;

    public const TEXT_SIZE_MAX = 250;

    /** Adornos del tema que se pueden cambiar o quitar (imagen_<adorno>): nombre en el CSV → ranura. */
    public const SLOTS = [
        'sobre' => ['slot' => 'envelope', 'label' => 'Sobre'],
        'tarjeta' => ['slot' => 'card', 'label' => 'Tarjeta'],
        'flores' => ['slot' => 'flowers', 'label' => 'Flores'],
        'corona' => ['slot' => 'crown', 'label' => 'Corona'],
        'mariposas' => ['slot' => 'butterflies', 'label' => 'Mariposas'],
        'mariposa' => ['slot' => 'butterfly', 'label' => 'Mariposa'],
        'lacre' => ['slot' => 'seal', 'label' => 'Sello de lacre'],
        'arco' => ['slot' => 'arch', 'label' => 'Arco'],
        'hojas' => ['slot' => 'leaves', 'label' => 'Hojas'],
        'divisor' => ['slot' => 'divider', 'label' => 'Divisor'],
        'lamina' => ['slot' => 'sheet', 'label' => 'Lámina de papel'],
        'sobre_atras' => ['slot' => 'envelope_back', 'label' => 'Sobre: solapa e interior (atrás)'],
        'sobre_frente' => ['slot' => 'envelope_front', 'label' => 'Sobre: bolsillo (al frente)'],
        'sobre_hoja' => ['slot' => 'envelope_sheet', 'label' => 'Sobre: hoja que sale'],
        'lazo' => ['slot' => 'bow', 'label' => 'Moño'],
        'destellos' => ['slot' => 'glitter', 'label' => 'Brillo'],
        'bola' => ['slot' => 'disco_ball', 'label' => 'Bola de espejos'],
        'bola_giro' => ['slot' => 'disco_strip', 'label' => 'Bola de espejos girando (8 cuadros en una tira)'],
        'marco' => ['slot' => 'frame', 'label' => 'Marco'],
        'estrellas' => ['slot' => 'stars', 'label' => 'Estrellas'],
        'mujer' => ['slot' => 'woman', 'label' => 'Figura de mujer'],
        'hombre' => ['slot' => 'man', 'label' => 'Figura de hombre'],
        'estatua' => ['slot' => 'statue', 'label' => 'Estatua'],
        'estampilla' => ['slot' => 'stamp', 'label' => 'Estampilla de la postal'],
        'puente' => ['slot' => 'bridge', 'label' => 'Puente'],
        'puerta' => ['slot' => 'door', 'label' => 'Puerta del elevador'],
        'paisaje' => ['slot' => 'landscape', 'label' => 'Paisaje del telón'],
        'cortinaje' => ['slot' => 'valance', 'label' => 'Cortinaje (guirnalda de gasa)'],
        'telon' => ['slot' => 'curtain', 'label' => 'Tela del telón'],
        'pliegues' => ['slot' => 'folds', 'label' => 'Pliegues de la cortina'],
        'tela' => ['slot' => 'cloth', 'label' => 'Tela arrugada al pie'],
        'alcatraz' => ['slot' => 'lily', 'label' => 'Alcatraz'],
        'tira_1' => ['slot' => 'strip_1', 'label' => 'Tira de cabina: primera foto'],
        'tira_2' => ['slot' => 'strip_2', 'label' => 'Tira de cabina: segunda foto'],
        'tira_3' => ['slot' => 'strip_3', 'label' => 'Tira de cabina: tercera foto'],
        'lazo_largo' => ['slot' => 'long_bow', 'label' => 'Moño de cola larga'],
        'ovalo' => ['slot' => 'oval', 'label' => 'Óvalo de encaje'],
        'liston' => ['slot' => 'ribbon', 'label' => 'Listón'],
        'relicario' => ['slot' => 'locket', 'label' => 'Relicario'],
        'querubines' => ['slot' => 'cherubs', 'label' => 'Querubines'],
        'encaje' => ['slot' => 'lace', 'label' => 'Carpeta de encaje'],
        'hacienda' => ['slot' => 'estate', 'label' => 'Dibujo de la hacienda'],
        'papel' => ['slot' => 'paper', 'label' => 'Papel del sobre central'],
        'iglesia' => ['slot' => 'church', 'label' => 'Dibujo de la iglesia'],
        'forro' => ['slot' => 'lining', 'label' => 'Damasco del forro del sobre'],
        'corazon' => ['slot' => 'sacred_heart', 'label' => 'Corazón sagrado'],
        'cempasuchil' => ['slot' => 'marigold', 'label' => 'Cempasúchil'],
        'nopal' => ['slot' => 'nopal', 'label' => 'Nopal'],
        'saguaro' => ['slot' => 'saguaro', 'label' => 'Cactus saguaro'],
        'azulejo' => ['slot' => 'tile', 'label' => 'Azulejo de talavera'],
        'hojalata' => ['slot' => 'tin', 'label' => 'Marco de hojalata'],
        'monarca' => ['slot' => 'monarch', 'label' => 'Mariposa monarca'],
        'pinata' => ['slot' => 'pinata', 'label' => 'Piñata'],
        'joyero_cerrado' => ['slot' => 'jewel_closed', 'label' => 'Joyero cerrado (foto)'],
        'foto_sobre' => ['slot' => 'envelope_photo', 'label' => 'Foto que asoma del sobre cerrado (si no hay, la misma de la portada)'],
        'foto_abierta' => ['slot' => 'open_photo', 'label' => 'Foto de la portada abierta (si no hay, la misma de la portada)'],
        'joyero_abierto' => ['slot' => 'jewel_open', 'label' => 'Joyero abierto (foto)'],
        'saxofon' => ['slot' => 'saxophone', 'label' => 'Saxofón'],
        'estuche' => ['slot' => 'gift_case', 'label' => 'Estuche de regalo (foto)'],
        'joya' => ['slot' => 'jewel', 'label' => 'Joya sobre terciopelo (foto)'],
        'clip' => ['slot' => 'clip', 'label' => 'Clip'],
        'sobre_bolsa' => ['slot' => 'envelope_pocket', 'label' => 'Sobre con forro: bolsillo (foto)'],
        'sobre_solapa' => ['slot' => 'envelope_flap', 'label' => 'Sobre con forro: solapa por fuera (foto)'],
        'sobre_forro' => ['slot' => 'envelope_flap_lining', 'label' => 'Sobre con forro: solapa por dentro (foto)'],
        'sobre_interior' => ['slot' => 'envelope_inside', 'label' => 'Sobre con forro: interior (foto)'],
        'sobre_cerrado' => ['slot' => 'envelope_closed', 'label' => 'Sobre cerrado (foto)'],
        'lacre_play' => ['slot' => 'seal_play', 'label' => 'Lacre de reproducir (foto)'],
        'lacre_pausa' => ['slot' => 'seal_pause', 'label' => 'Lacre de pausa (foto)'],
        'estrella' => ['slot' => 'star', 'label' => 'Estrella de cuatro puntas'],
        'estrella_cinco' => ['slot' => 'star_five', 'label' => 'Estrella de cinco puntas'],
        'cubierta' => ['slot' => 'cover', 'label' => 'Portada cerrada a pantalla completa (imagen)'],
    ];

    /** División entre secciones (la orilla de las franjas): nombre en el CSV → código. */
    public const EDGES = [
        'degradado' => ['value' => 'fade', 'label' => 'Degradado suave'],
        'hoja' => ['value' => 'torn', 'label' => 'Hoja rasgada'],
        'ciudad' => ['value' => 'city', 'label' => 'La ciudad (edificios)'],
        'ola' => ['value' => 'wave', 'label' => 'Ola'],
        'feston' => ['value' => 'scallop', 'label' => 'Festón (medias lunas)'],
        'recta' => ['value' => 'straight', 'label' => 'Recta'],
        'encaje' => ['value' => 'lace', 'label' => 'Encaje'],
        'picado' => ['value' => 'picado', 'label' => 'Papel picado'],
        'holan' => ['value' => 'ruffle', 'label' => 'Holán fruncido'],
    ];

    /** Estilos de botón de toda la invitación. */
    public const BUTTONS = [
        'degradado' => ['value' => 'gradient', 'label' => 'Degradado metálico'],
        'solido' => ['value' => 'solid', 'label' => 'Sólido'],
        'contorno' => ['value' => 'outline', 'label' => 'Contorno'],
        'deco' => ['value' => 'deco', 'label' => 'Art déco (doble filo)'],
        'boleto' => ['value' => 'ticket', 'label' => 'Boleto (con muescas)'],
        'neon' => ['value' => 'neon', 'label' => 'Neón'],
        'texto' => ['value' => 'link', 'label' => 'Texto subrayado'],
        'liston' => ['value' => 'ribbon', 'label' => 'Listón de satén'],
        'fino' => ['value' => 'fine', 'label' => 'Contorno fino (papelería)'],
        'talavera' => ['value' => 'talavera', 'label' => 'Azulejo de talavera'],
        'lazo' => ['value' => 'bow', 'label' => 'Lazo (pespunte y moñito)'],
        'inflable' => ['value' => 'inflatable', 'label' => 'Inflable (plástico brillante)'],
    ];

    /** Esquinas de los paneles. */
    public const CORNERS = [
        'deco' => ['value' => 'deco', 'label' => 'Escalonadas art déco'],
        'encaje' => ['value' => 'lace', 'label' => 'Encaje'],
        'flores' => ['value' => 'flowers', 'label' => 'Ramito de flores'],
        'ramitas' => ['value' => 'sprigs', 'label' => 'Ramita con margarita'],
        'buganvilias' => ['value' => 'bougainvillea', 'label' => 'Rama de buganvilia'],
        'ninguna' => ['value' => 'none', 'label' => 'Sin adorno'],
    ];

    /** Textura de tela del fondo de los paneles. */
    public const TEXTURES = [
        'terciopelo' => ['value' => 'velvet', 'label' => 'Terciopelo'],
        'satin' => ['value' => 'satin', 'label' => 'Satén'],
        'gasa' => ['value' => 'gauze', 'label' => 'Gasa'],
        'lino' => ['value' => 'linen', 'label' => 'Lino'],
        'papel' => ['value' => 'paper', 'label' => 'Papel'],
        'piedra' => ['value' => 'stone', 'label' => 'Piedra (beige con manchas suaves)'],
        'algodon' => ['value' => 'cotton', 'label' => 'Algodón (papel marfil con fibra)'],
        'amate' => ['value' => 'amate', 'label' => 'Papel amate (fibras cruzadas)'],
        'acuarela' => ['value' => 'watercolor', 'label' => 'Papel de acuarela (grano y manchas)'],
        'ninguna' => ['value' => 'none', 'label' => 'Sin textura'],
    ];

    /** Silueta de las tarjetas: esquinas cóncavas recortadas, como papelería fina. */
    public const SILHOUETTES = [
        'muesca' => ['value' => 'notch', 'label' => 'Con muescas (esquinas recortadas)'],
        'ninguna' => ['value' => 'none', 'label' => 'Recta'],
    ];

    /** Forma de la tarjeta de cada sección: papel de barba (deckle) en los cuatro lados. */
    public const CARDS = [
        'deckle' => ['value' => 'deckle', 'label' => 'Papel de barba (orilla irregular)'],
        'troquel' => ['value' => 'troquel', 'label' => 'Troquelada (esquinas cóncavas y orilla de color)'],
        'perforado' => ['value' => 'perforado', 'label' => 'Boleto perforado (perforaciones y filete de oro)'],
        'ninguna' => ['value' => 'none', 'label' => 'Recta'],
    ];

    /** Hilo de la página: un listón que une toda la invitación (`ninguno` = sin hilo). */
    public const PAGE_THREADS = [
        'liston' => ['value' => 'ribbon', 'label' => 'Listón'],
        'ninguno' => ['value' => null, 'label' => 'Sin hilo'],
    ];

    /** Cómo cruza el hilo una sección (`ninguno` = no la toca). */
    public const SECTION_THREADS = [
        'lacre' => ['value' => 'pin', 'label' => 'Lacre (la prende)'],
        'frente' => ['value' => 'front', 'label' => 'Por delante'],
        'ninguno' => ['value' => null, 'label' => 'Ninguno'],
    ];

    /** Filete fino por dentro de la silueta. */
    public const FILLETS = [
        'borgona' => ['value' => 'burgundy', 'label' => 'Borgoña'],
        'oro' => ['value' => 'gold', 'label' => 'Oro'],
        'pespunte' => ['value' => 'stitch', 'label' => 'Pespunte (costura de cuero)'],
        'ninguno' => ['value' => 'none', 'label' => 'Sin filete'],
    ];

    /** Estampado de tela sobre el color del panel o de la página (quieto). */
    public const PATTERNS = [
        'rayas' => ['value' => 'stripes', 'label' => 'Rayas'],
        'vichy' => ['value' => 'gingham', 'label' => 'Vichy (cuadros)'],
        'vichy_arriba' => ['value' => 'gingham-top', 'label' => 'Vichy arriba (se desvanece)'],
        'rayas_arriba' => ['value' => 'stripes-top', 'label' => 'Rayas arriba (se desvanecen)'],
        'lunares' => ['value' => 'dots', 'label' => 'Lunares'],
        'toile' => ['value' => 'toile', 'label' => 'Toile de rosas (dibujo a línea)'],
        'ninguno' => ['value' => 'none', 'label' => 'Sin estampado'],
    ];

    /** Valor de imagen_<adorno> que quita ese adorno. */
    public const NO_IMAGE = 'ninguna';

    /** Campos que puede tener cualquier sección, en el orden en que se escriben. */
    private const COMMON = [
        ['key' => 'visible', 'label' => 'Visible', 'input' => 'toggle'],
        ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'max_length' => 120],
        ['key' => 'subtitulo', 'label' => 'Subtítulo', 'input' => 'text', 'max_length' => 160],
        ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 1200],
        ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'max_length' => 60],
        ['key' => 'variante', 'label' => 'Variante', 'input' => 'select'],
        ['key' => 'pliego', 'label' => 'Pliego', 'input' => 'text', 'max_length' => 30, 'help' => 'El id de un pliego (bloque "pliego"): la sección va plana sobre esa hoja. Vacío: va suelta.'],
        ['key' => 'hilo', 'label' => 'Hilo (listón)', 'input' => 'select', 'help' => 'Cómo la cruza el listón: lacre (la prende), frente (pasa por delante). Solo con el hilo de la página.', 'options' => [
            ['value' => 'lacre', 'label' => 'Lacre (la prende)'],
            ['value' => 'frente', 'label' => 'Por delante'],
            ['value' => 'ninguno', 'label' => 'Ninguno'],
        ]],
        ['key' => 'marco', 'label' => 'Marco', 'input' => 'text', 'max_length' => 120, 'help' => 'Marco de flores grabadas alrededor: peonias (el dibujo propio) o una imagen de la media'],
        ['key' => 'adorno_arriba', 'label' => 'Adorno sobre la orilla de arriba', 'input' => 'text', 'max_length' => 120, 'help' => 'Una imagen de la media (p. ej. una tira de flores con fondo transparente) que se repite a lo ancho, montada sobre la división con la sección de arriba'],
        ['key' => 'fondo', 'label' => 'Imagen de fondo', 'input' => 'image'],
        ['key' => 'fondo_ajuste', 'label' => 'Cómo va la imagen', 'input' => 'select', 'options' => [
            ['value' => 'cubrir', 'label' => 'Cubrir la sección'],
            ['value' => 'mosaico', 'label' => 'Mosaico (para texturas)'],
            ['value' => 'completa', 'label' => 'Completa (la imagen entera, sin recortar)'],
        ]],
        ['key' => 'alto', 'label' => 'Alto de la sección', 'input' => 'select', 'options' => [
            ['value' => 'pantalla', 'label' => 'Pantalla completa'],
        ]],
        ['key' => 'color_fondo', 'label' => 'Color de fondo', 'input' => 'color'],
        ['key' => 'overlay', 'label' => 'Oscurecer la imagen', 'input' => 'range', 'min' => 0, 'max' => 1, 'step' => 0.05],
        ['key' => 'fijo', 'label' => 'Fondo quieto al bajar', 'input' => 'toggle'],
        ['key' => 'efectos', 'label' => 'Animaciones', 'input' => 'chips'],
        ['key' => 'orilla', 'label' => 'División con las vecinas', 'input' => 'select', 'help' => 'La forma de sus orillas cuando es franja (secciones difuminadas, con color de fondo).', 'options' => [
            ['value' => 'degradado', 'label' => 'Degradado suave'],
            ['value' => 'hoja', 'label' => 'Hoja rasgada'],
            ['value' => 'ciudad', 'label' => 'La ciudad (edificios)'],
            ['value' => 'ola', 'label' => 'Ola'],
            ['value' => 'feston', 'label' => 'Festón (medias lunas)'],
            ['value' => 'recta', 'label' => 'Recta'],
            ['value' => 'encaje', 'label' => 'Encaje'],
            ['value' => 'picado', 'label' => 'Papel picado'],
            ['value' => 'holan', 'label' => 'Holán fruncido'],
        ]],
        ['key' => 'silueta', 'label' => 'Silueta de la tarjeta', 'input' => 'select', 'help' => 'Vacío: la de toda la invitación.', 'options' => [
            ['value' => 'muesca', 'label' => 'Con muescas (esquinas recortadas)'],
            ['value' => 'ninguna', 'label' => 'Recta'],
        ]],
        ['key' => 'tarjeta', 'label' => 'Forma de la tarjeta', 'input' => 'select', 'help' => 'Vacío: la de toda la invitación.', 'options' => [
            ['value' => 'deckle', 'label' => 'Papel de barba (orilla irregular)'],
            ['value' => 'troquel', 'label' => 'Troquelada (esquinas cóncavas y orilla de color)'],
            ['value' => 'perforado', 'label' => 'Boleto perforado (perforaciones y filete de oro)'],
            ['value' => 'ninguna', 'label' => 'Recta'],
        ]],
        ['key' => 'filete', 'label' => 'Filete interior', 'input' => 'select', 'help' => 'Vacío: el de toda la invitación.', 'options' => [
            ['value' => 'borgona', 'label' => 'Borgoña'],
            ['value' => 'oro', 'label' => 'Oro'],
            ['value' => 'pespunte', 'label' => 'Pespunte (costura de cuero)'],
            ['value' => 'ninguno', 'label' => 'Sin filete'],
        ]],
        ['key' => 'estampado', 'label' => 'Estampado de tela', 'input' => 'select', 'help' => 'Vacío: el de toda la invitación.', 'options' => [
            ['value' => 'rayas', 'label' => 'Rayas'],
            ['value' => 'vichy', 'label' => 'Vichy (cuadros)'],
            ['value' => 'vichy_arriba', 'label' => 'Vichy arriba (se desvanece)'],
            ['value' => 'rayas_arriba', 'label' => 'Rayas arriba (se desvanecen)'],
            ['value' => 'lunares', 'label' => 'Lunares'],
            ['value' => 'toile', 'label' => 'Toile de rosas (dibujo a línea)'],
            ['value' => 'ninguno', 'label' => 'Sin estampado'],
        ]],
        ['key' => 'escritorio', 'label' => 'En computadora', 'input' => 'select', 'options' => [
            ['value' => 'completo', 'label' => 'Toda la fila'],
            ['value' => 'mitad', 'label' => 'Media fila (junto a otra)'],
        ]],
    ];

    /** Bloque "evento": datos generales, agrupados como los muestra el editor. */
    private const EVENT_GROUPS = [
        ['label' => 'Evento', 'fields' => [
            ['key' => 'tipo', 'label' => 'Tipo de evento', 'input' => 'select', 'options' => [
                ['value' => 'xv', 'label' => 'XV años'],
                ['value' => 'boda', 'label' => 'Boda'],
                ['value' => 'graduacion', 'label' => 'Graduación'],
                ['value' => 'bautizo', 'label' => 'Bautizo'],
                ['value' => 'baby_shower', 'label' => 'Baby shower'],
                ['value' => 'cumple', 'label' => 'Cumpleaños'],
                ['value' => 'otro', 'label' => 'Otro'],
            ]],
            ['key' => 'tema', 'label' => 'Diseño base', 'input' => 'theme', 'required' => true],
            ['key' => 'festejada', 'label' => 'Nombre completo', 'input' => 'text', 'max_length' => 120],
            ['key' => 'festejada_corto', 'label' => 'Nombre corto (el del sobre)', 'input' => 'text', 'max_length' => 40],
            ['key' => 'monograma', 'label' => 'Monograma (iniciales)', 'input' => 'text', 'placeholder' => 'I M', 'help' => 'Las iniciales del sello y del monograma (de una a tres letras). Vacío: salen del nombre corto ("Isabella & Mateo" → I M).', 'max_length' => 8],
            ['key' => 'pareja', 'label' => 'Nombre de la pareja', 'input' => 'text', 'max_length' => 120],
            ['key' => 'subtitulo', 'label' => 'Frase de la portada', 'input' => 'text', 'placeholder' => 'mis xv años', 'max_length' => 80],
            ['key' => 'titulo', 'label' => 'Título (pestaña del navegador)', 'input' => 'text', 'max_length' => 120],
            ['key' => 'inicia', 'label' => 'Fecha y hora', 'input' => 'datetime', 'required' => true],
            ['key' => 'zona_horaria', 'label' => 'Zona horaria', 'input' => 'timezone', 'placeholder' => 'America/Mexico_City'],
        ]],
        ['label' => 'Salón', 'fields' => [
            ['key' => 'salon', 'label' => 'Nombre del salón', 'input' => 'text', 'max_length' => 120],
            ['key' => 'salon_nombre_visible', 'label' => 'Nombre como se ve en la invitación', 'input' => 'text', 'max_length' => 120],
            ['key' => 'salon_ciudad', 'label' => 'Ciudad', 'input' => 'text', 'placeholder' => 'Pachuca, Hidalgo', 'help' => 'También sirve para el clima.', 'max_length' => 120],
            ['key' => 'salon_direccion', 'label' => 'Dirección', 'input' => 'text', 'max_length' => 200],
            ['key' => 'salon_maps', 'label' => 'Enlace de Google Maps', 'input' => 'url'],
            ['key' => 'salon_foto', 'label' => 'Foto del salón', 'input' => 'image'],
            ['key' => 'clima_coordenadas', 'label' => 'Coordenadas (opcional)', 'input' => 'text', 'placeholder' => '20.1170, -98.7333', 'help' => 'Solo si el clima de la ciudad no es exacto.'],
        ]],
        ['label' => 'Confirmaciones', 'fields' => [
            ['key' => 'rsvp_modo', 'label' => 'Cómo confirman', 'input' => 'select', 'options' => [
                ['value' => 'token', 'label' => 'Con su enlace personal (lo normal)'],
                ['value' => 'whatsapp', 'label' => 'Por WhatsApp'],
                ['value' => 'open', 'label' => 'Formulario abierto'],
                ['value' => 'off', 'label' => 'Sin confirmación'],
            ]],
            ['key' => 'rsvp_limite', 'label' => 'Fecha límite', 'input' => 'date'],
            ['key' => 'rsvp_whatsapp', 'label' => 'WhatsApp para confirmar', 'input' => 'phone', 'placeholder' => '5217711234567'],
            ['key' => 'rsvp_pedir_cancion', 'label' => 'Pedir canción', 'input' => 'toggle', 'hidden' => true],
            ['key' => 'rsvp_pedir_mensaje', 'label' => 'Pedir mensaje', 'input' => 'toggle', 'hidden' => true],
        ]],
        ['label' => 'Música', 'fields' => [
            ['key' => 'musica_fuente', 'label' => 'De dónde sale la música', 'input' => 'select', 'options' => [
                ['value' => 'archivo', 'label' => 'Una canción (MP3)'],
                ['value' => 'spotify', 'label' => 'Una playlist de Spotify'],
            ]],
            ['key' => 'musica_audio', 'label' => 'Canción (MP3)', 'input' => 'audio', 'help' => 'Ideal de 3 MB o menos.'],
            ['key' => 'musica_inicio', 'label' => 'Segundo en que empieza la canción', 'input' => 'audio_start', 'min' => 0, 'max' => 36000, 'step' => 1, 'help' => 'Segundo en que empieza la canción (por ejemplo 45 para saltarse la intro). Solo con un MP3.'],
            ['key' => 'spotify', 'label' => 'Enlace de Spotify', 'input' => 'url', 'help' => 'En Spotify: Compartir → Copiar enlace.'],
        ]],
        ['label' => 'Compartir', 'fields' => [
            ['key' => 'mensaje_whatsapp', 'label' => 'Mensaje de WhatsApp', 'input' => 'textarea', 'help' => 'Usa {familia}, {, familia}, {pases} y {enlace}.', 'max_length' => 600],
            ['key' => 'titulo_panel', 'label' => 'Título del panel del cliente', 'input' => 'text', 'max_length' => 80],
            ['key' => 'tarjeta_diseno', 'label' => 'Diseño de la tarjeta para WhatsApp', 'input' => 'select', 'options' => [
                ['value' => 'sobre', 'label' => 'Sobre al centro (o enmarcada, con marco)'],
                ['value' => 'papeleria', 'label' => 'Tarjeta de papelería (muesca, filete, lacre y QR en medallón)'],
                ['value' => 'alberca', 'label' => 'Pool party (palmeras, alberca y QR en un flotador)'],
            ], 'help' => 'Sin elegir: el del tema. En papelería, el fondo va detrás de la tarjeta y el sello es su lacre.'],
            ['key' => 'tarjeta_fondo', 'label' => 'Fondo de la tarjeta para WhatsApp', 'input' => 'image'],
            ['key' => 'tarjeta_marco', 'label' => 'Marco de la tarjeta (imagen con transparencia)', 'input' => 'image', 'help' => 'Con marco, la tarjeta usa el diseño con papel grabado: fondo a toda la hoja y los datos dentro del marco.'],
            ['key' => 'tarjeta_sello', 'label' => 'Sello de la tarjeta (óvalo o monograma)', 'input' => 'image'],
            ['key' => 'tarjeta_zona_arriba', 'label' => 'Papel del marco: arriba (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 0.1, 'help' => 'Cuánto de la imagen del marco queda fuera del papel interior.'],
            ['key' => 'tarjeta_zona_derecha', 'label' => 'Papel del marco: derecha (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 0.1],
            ['key' => 'tarjeta_zona_abajo', 'label' => 'Papel del marco: abajo (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 0.1],
            ['key' => 'tarjeta_zona_izquierda', 'label' => 'Papel del marco: izquierda (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 0.1],
            ['key' => 'tarjeta_frase', 'label' => 'Frase de la tarjeta', 'input' => 'text', 'max_length' => 80],
            ['key' => 'tarjeta_texto', 'label' => 'Segunda frase de la tarjeta', 'input' => 'text', 'max_length' => 80],
        ]],
    ];

    /** Bloque "pagina". */
    private const PAGE = [
        ['key' => 'fondo', 'label' => 'Papel de la página', 'input' => 'image', 'help' => 'Escribe ninguna para quitar el papel que pone el tema y dejar solo el color de fondo.'],
        ['key' => 'decoracion', 'label' => 'Adornos que flotan y vuelan', 'input' => 'toggle'],
        ['key' => 'fondo_mosaico', 'label' => 'Papel en mosaico (tamaño)', 'input' => 'text', 'help' => 'El papel se repite como tela o estampado en vez de estirarse. SI = 320 px, o escribe el ancho de cada repetición en px (40 a 2000).', 'max_length' => 4],
        ['key' => 'hilo', 'label' => 'Hilo', 'input' => 'select', 'help' => 'Listón que une toda la invitación', 'options' => [
            ['value' => 'liston', 'label' => 'Listón'],
            ['value' => 'ninguno', 'label' => 'Sin hilo'],
        ]],
        ['key' => 'derecho', 'label' => 'Todo derecho (sin piezas inclinadas)', 'input' => 'toggle', 'help' => 'Las hojas, fotos, etiquetas y demás piezas que van ligeramente giradas se ven derechas.'],
        ['key' => 'ramita', 'label' => 'Ramita de flores (adorno)', 'input' => 'text', 'max_length' => 120, 'help' => 'ninguna la quita; o el nombre de una imagen de la media'],
        ['key' => 'difuminar', 'label' => 'Secciones difuminadas (sin cortes)', 'input' => 'toggle', 'help' => 'Ninguna sección se ve como tarjeta: todas se funden entre sí. Las que tienen color de fondo son franjas.'],
        ['key' => 'orilla', 'label' => 'División entre secciones', 'input' => 'select', 'help' => 'La orilla de las franjas (con secciones difuminadas). Cada sección puede cambiar la suya.', 'options' => [
            ['value' => 'degradado', 'label' => 'Degradado suave'],
            ['value' => 'hoja', 'label' => 'Hoja rasgada'],
            ['value' => 'ciudad', 'label' => 'La ciudad (edificios)'],
            ['value' => 'ola', 'label' => 'Ola'],
            ['value' => 'feston', 'label' => 'Festón (medias lunas)'],
            ['value' => 'recta', 'label' => 'Recta'],
            ['value' => 'encaje', 'label' => 'Encaje'],
            ['value' => 'picado', 'label' => 'Papel picado'],
            ['value' => 'holan', 'label' => 'Holán fruncido'],
        ]],
        ['key' => 'botones', 'label' => 'Estilo de los botones', 'input' => 'select', 'options' => [
            ['value' => 'degradado', 'label' => 'Degradado metálico'],
            ['value' => 'solido', 'label' => 'Sólido'],
            ['value' => 'contorno', 'label' => 'Contorno'],
            ['value' => 'deco', 'label' => 'Art déco (doble filo)'],
            ['value' => 'boleto', 'label' => 'Boleto (con muescas)'],
            ['value' => 'neon', 'label' => 'Neón'],
            ['value' => 'texto', 'label' => 'Texto subrayado'],
            ['value' => 'liston', 'label' => 'Listón de satén'],
            ['value' => 'talavera', 'label' => 'Azulejo de talavera'],
            ['value' => 'lazo', 'label' => 'Lazo (pespunte y moñito)'],
            ['value' => 'cuero', 'label' => 'Cuero con pespunte'],
            ['value' => 'inflable', 'label' => 'Inflable (plástico brillante)'],
        ]],
        ['key' => 'petalos', 'label' => 'Pétalos que caen (sutiles)', 'input' => 'select', 'help' => 'Ocho pétalos con los colores de la paleta, o estrellitas doradas que titilan, bajan despacio por toda la invitación.', 'options' => [
            ['value' => 'SI', 'label' => 'Pétalos'],
            ['value' => 'estrellas', 'label' => 'Estrellitas doradas'],
            ['value' => 'NO', 'label' => 'No'],
        ]],
        ['key' => 'confeti', 'label' => 'Confeti que cae', 'input' => 'select', 'help' => 'Pedacitos de papel metálico con los colores de la paleta.', 'options' => [
            ['value' => 'SI', 'label' => 'Sí'],
            ['value' => 'NO', 'label' => 'No'],
        ]],
        ['key' => 'metalico', 'label' => 'Títulos con brillo de metal', 'input' => 'select', 'options' => [
            ['value' => 'SI', 'label' => 'Sí'],
            ['value' => 'NO', 'label' => 'No'],
        ]],
        ['key' => 'esquinas', 'label' => 'Esquinas de los paneles', 'input' => 'select', 'options' => [
            ['value' => 'deco', 'label' => 'Escalonadas art déco'],
            ['value' => 'encaje', 'label' => 'Encaje'],
            ['value' => 'flores', 'label' => 'Ramito de flores'],
            ['value' => 'ramitas', 'label' => 'Ramita con margarita'],
            ['value' => 'buganvilias', 'label' => 'Rama de buganvilia'],
            ['value' => 'ninguna', 'label' => 'Sin adorno'],
        ]],
        ['key' => 'textura', 'label' => 'Textura de tela de los paneles', 'input' => 'select', 'help' => 'El fondo de cada panel con trama de tela: brillo en las crestas y sombra en los valles.', 'options' => [
            ['value' => 'terciopelo', 'label' => 'Terciopelo'],
            ['value' => 'satin', 'label' => 'Satén'],
            ['value' => 'gasa', 'label' => 'Gasa'],
            ['value' => 'lino', 'label' => 'Lino'],
            ['value' => 'papel', 'label' => 'Papel'],
            ['value' => 'piedra', 'label' => 'Piedra (beige con manchas suaves)'],
            ['value' => 'algodon', 'label' => 'Algodón (papel marfil con fibra)'],
            ['value' => 'amate', 'label' => 'Papel amate (fibras cruzadas)'],
            ['value' => 'acuarela', 'label' => 'Papel de acuarela (grano y manchas)'],
            ['value' => 'ninguna', 'label' => 'Sin textura'],
        ]],
        ['key' => 'silueta', 'label' => 'Silueta de las tarjetas', 'input' => 'select', 'help' => 'Con muescas: las esquinas de cada tarjeta se recortan en cóncavo, como una tarjeta de papelería fina.', 'options' => [
            ['value' => 'muesca', 'label' => 'Con muescas (esquinas recortadas)'],
            ['value' => 'ninguna', 'label' => 'Recta'],
        ]],
        ['key' => 'tarjeta', 'label' => 'Forma de las tarjetas', 'input' => 'select', 'help' => 'Papel de barba: cada sección es una tarjeta de papel con la orilla irregular en los cuatro lados, no una franja.', 'options' => [
            ['value' => 'deckle', 'label' => 'Papel de barba (orilla irregular)'],
            ['value' => 'troquel', 'label' => 'Troquelada (esquinas cóncavas y orilla de color)'],
            ['value' => 'perforado', 'label' => 'Boleto perforado (perforaciones y filete de oro)'],
            ['value' => 'ninguna', 'label' => 'Recta'],
        ]],
        ['key' => 'filete', 'label' => 'Filete interior de la tarjeta', 'input' => 'select', 'help' => 'Una línea fina por dentro que sigue la silueta.', 'options' => [
            ['value' => 'borgona', 'label' => 'Borgoña'],
            ['value' => 'oro', 'label' => 'Oro'],
            ['value' => 'pespunte', 'label' => 'Pespunte (costura de cuero)'],
            ['value' => 'ninguno', 'label' => 'Sin filete'],
        ]],
        ['key' => 'estampado', 'label' => 'Estampado de tela de los paneles', 'input' => 'select', 'help' => 'Rayas, cuadros vichy o lunares sobre el color de cada panel, en un tono más claro. Quieto.', 'options' => [
            ['value' => 'rayas', 'label' => 'Rayas'],
            ['value' => 'vichy', 'label' => 'Vichy (cuadros)'],
            ['value' => 'vichy_arriba', 'label' => 'Vichy arriba (se desvanece)'],
            ['value' => 'rayas_arriba', 'label' => 'Rayas arriba (se desvanecen)'],
            ['value' => 'lunares', 'label' => 'Lunares'],
            ['value' => 'toile', 'label' => 'Toile de rosas (dibujo a línea)'],
            ['value' => 'ninguno', 'label' => 'Sin estampado'],
        ]],
        ['key' => 'relieve', 'label' => 'Títulos en relieve (letterpress)', 'input' => 'select', 'help' => 'Los títulos se ven impresos en el papel: una luz y una sombra finas, sin movimiento.', 'options' => [
            ['value' => 'SI', 'label' => 'Sí'],
            ['value' => 'NO', 'label' => 'No'],
        ]],
    ];

    /**
     * Cada tipo de sección. `fields`: campos de contenido que usa (además de los comunes de
     * diseño). `list`: su lista (lugares, hoteles…). `linked`: claves de "evento" que el
     * editor muestra dentro de la sección. `slots`: adornos del tema. `texts`: bloques de
     * texto (comunes y propios), en el orden en que aparecen.
     */
    private const SECTIONS = [
        'portada' => [
            'type' => 'hero-envelope', 'label' => 'Portada', 'icon' => 'envelope',
            'description' => 'El sobre que se abre con el nombre y el salón.',
            'fields' => [
                ['key' => 'boton', 'label' => 'Texto para abrir', 'input' => 'text', 'placeholder' => 'Toca para abrir', 'max_length' => 60],
                ['key' => 'titulo', 'label' => 'Encabezado de la tarjeta', 'input' => 'text', 'placeholder' => 'Con todo el corazón', 'max_length' => 80, 'help' => 'Lo usa "Sobre con lacre y tarjeta de papelería".'],
                ['key' => 'texto', 'label' => 'Frase antes de la fecha', 'input' => 'textarea', 'max_length' => 200, 'help' => 'Lo usa "Sobre con lacre y tarjeta de papelería".'],
                ['key' => 'imagen', 'label' => 'Foto de la portada', 'input' => 'image', 'help' => 'La usan "Estatua de la Libertad" detrás del nombre y "Sobre vertical con listón" en la tarjeta que sale del sobre; también "Sobre con forro" y "Sobre con lacre" con "Foto en la tarjeta".'],
                ['key' => 'foto_tarjeta', 'label' => 'Foto en la tarjeta del sobre', 'input' => 'toggle', 'help' => 'Con foto de portada: "Sobre con forro" la muestra en grande en lugar del monograma y "Sobre con lacre", arriba de los nombres. Sin elegir: lo que ponga el tema.'],
                ['key' => 'foto_completa', 'label' => 'Foto completa al abrir', 'input' => 'toggle', 'help' => 'Lo usa "Sobre con forro": con foto de portada, la portada abierta la muestra entera, sin recortes ni arco, con los textos debajo. Sin elegir: lo que ponga el tema.'],
                ['key' => 'iniciales', 'label' => 'Iniciales en el papel picado', 'input' => 'text', 'placeholder' => 'M D', 'max_length' => 8, 'help' => 'Las usa "Collage tapado por papel picado": van caladas al centro de la hoja. Vacío: las del monograma o del nombre corto. Escribe NO para dejar el corazón.'],
                ['key' => 'variante', 'label' => 'Cómo abre', 'input' => 'select', 'options' => [
                    ['value' => 'sobre', 'label' => 'Sobre'],
                    ['value' => 'elevador', 'label' => 'Elevador art déco'],
                    ['value' => 'estatua', 'label' => 'Estatua de la Libertad'],
                    ['value' => 'telon', 'label' => 'Telón de terciopelo'],
                    ['value' => 'encaje', 'label' => 'Sobre de encaje'],
                    ['value' => 'sobre-central', 'label' => 'Sobre que abre desde el centro hacia arriba'],
                    ['value' => 'sobre-lacre', 'label' => 'Sobre con lacre y tarjeta de papelería'],
                    ['value' => 'sobre-liston', 'label' => 'Sobre vertical con listón y moño que se desata'],
                    ['value' => 'sobre-forro', 'label' => 'Sobre con forro estampado y tarjeta troquelada'],
                    ['value' => 'papel-picado', 'label' => 'Collage tapado por papel picado'],
                    ['value' => 'lazo', 'label' => 'Medallón amarrado con un moño'],
                    ['value' => 'sobre-vaquero', 'label' => 'Sobre rosa con foto y sombrero'],
                    ['value' => 'flotador', 'label' => 'Pool party: palmeras y alberca con flamenco'],
                    ['value' => 'sobre-alberca', 'label' => 'Pool party: sobre con alberca, sello y foto'],
                    ['value' => 'cabina', 'label' => 'Cabina de fotos: tira que sale de un marco dorado'],
                ]],
                ['key' => 'costura', 'label' => 'Costura del sobre', 'input' => 'select', 'help' => 'La usa "Sobre con forro". Sin elegir: lo que ponga el tema.', 'options' => [
                    ['value' => 'puntos', 'label' => 'Puntitos dorados'],
                    ['value' => 'ninguna', 'label' => 'Sin costura'],
                ]],
                ['key' => 'adornos', 'label' => 'Adornos alrededor del sobre', 'input' => 'select', 'help' => 'Los usa "Sobre con forro". Sin elegir: lo que ponga el tema.', 'options' => [
                    ['value' => 'celeste', 'label' => 'Estrellas doradas'],
                    ['value' => 'ninguno', 'label' => 'Sin adornos'],
                ]],
                ['key' => 'forro', 'label' => 'Dibujo del forro del sobre', 'input' => 'select', 'help' => 'Lo usa "Sobre con forro"; una imagen propia en el adorno "forro" gana. Sin elegir: lo que ponga el tema.', 'options' => [
                    ['value' => 'toile', 'label' => 'Toile de rosas'],
                    ['value' => 'estrellas', 'label' => 'Estrellas'],
                ]],
                ['key' => 'encabezado', 'label' => 'Encabezado sobre el sobre cerrado', 'input' => 'select', 'help' => 'Lo usa "Sobre con forro": arriba van el encabezado (vacío: Invitación), la frase y la fecha corta. Sin elegir: lo que ponga el tema.', 'options' => [
                    ['value' => 'arriba', 'label' => 'Arriba del sobre'],
                    ['value' => 'ninguno', 'label' => 'Sin encabezado'],
                ]],
            ],
            'linked' => ['festejada_corto', 'festejada', 'subtitulo'],
            'slots' => ['sobre', 'tarjeta', 'flores', 'corona', 'mariposas', 'lacre', 'puerta', 'estatua', 'paisaje', 'cortinaje', 'telon', 'pliegues', 'tela', 'alcatraz', 'papel', 'forro', 'encaje', 'cempasuchil', 'nopal', 'saguaro', 'corazon', 'azulejo', 'sobre_bolsa', 'sobre_solapa', 'sobre_forro', 'sobre_interior', 'estrella', 'estrella_cinco', 'cubierta', 'foto_abierta', 'foto_sobre', 'marco', 'lazo', 'lazo_largo', 'ovalo', 'liston', 'relicario', 'tira_1', 'tira_2', 'tira_3'],
            'texts' => ['subtitulo' => 'Frase (mis xv años)', 'nombre' => ['block' => 'name', 'label' => 'Nombre grande'], 'lugar' => ['block' => 'place', 'label' => 'Salón y ciudad'], 'para' => ['block' => 'to', 'label' => 'Nombre en el sobre'], 'boton' => 'Texto para abrir', 'titulo' => 'Encabezado de la tarjeta («Con todo el corazón»)', 'texto' => 'Frase antes de la fecha', 'fecha' => ['block' => 'date', 'label' => 'Fecha'], 'rol' => ['block' => 'role', 'label' => 'Quiénes son (papás)'], 'nombres' => ['block' => 'names', 'label' => 'Nombres de los papás']],
        ],
        'musica' => [
            'type' => 'music-player', 'label' => 'Música', 'icon' => 'music',
            'description' => 'El reproductor con la canción que suena al abrir el sobre.',
            'fields' => [['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Dale play', 'max_length' => 60], ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'controles-oro', 'label' => 'Controles dorados'], ['value' => 'vinilo', 'label' => 'Tocadiscos'], ['value' => 'lacre', 'label' => 'Lacre como botón de play'], ['value' => 'mariachi', 'label' => 'Trío de mariachis'], ['value' => 'movil', 'label' => 'Móvil de cuna'], ['value' => 'herradura', 'label' => 'Herradura con moño'], ['value' => 'lentes', 'label' => 'Lentes de corazón'], ['value' => 'saxofon', 'label' => 'Talón con saxofón y lacre']]], ['key' => 'solo_audio', 'label' => 'Solo escuchar (sin reproductor)', 'input' => 'toggle', 'help' => 'La canción suena, pero esta sección no se ve. Queda un botón pequeño flotante para pausarla. Solo con canción en MP3.']],
            'linked' => ['musica_fuente', 'musica_audio', 'musica_inicio', 'spotify'],
            'slots' => ['saxofon', 'lacre_play', 'lacre_pausa'],
            'texts' => ['titulo' => 'Título'],
        ],
        'bendicion' => [
            'type' => 'blessing', 'label' => 'Bendición y familia', 'icon' => 'dove',
            'description' => 'Un mensaje y los nombres de papás y padrinos.',
            'fields' => [
                ['key' => 'texto', 'label' => 'Mensaje', 'input' => 'textarea', 'placeholder' => 'Con la bendición de Dios…', 'max_length' => 600],
                ['key' => 'subtitulo', 'label' => 'Subtítulo', 'input' => 'text', 'help' => 'Vacío: la frase de la portada.', 'max_length' => 80],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'programa', 'label' => 'Programa de teatro'], ['value' => 'editorial', 'label' => 'Editorial (padrinos en columnas)'], ['value' => 'retablo', 'label' => 'Retablo de hojalata'], ['value' => 'medallon', 'label' => 'Medallón con moñito'], ['value' => 'vellum', 'label' => 'Tarjeta bajo papel vegetal con lacre que se descubre'], ['value' => 'corona', 'label' => 'Tarjeta con doble filete coronada con una tiara']]],
            ],
            'list' => ['key' => 'familia', 'label' => 'Familia', 'item_label' => 'Grupo', 'max' => 12, 'fields' => [
                ['key' => 'rol', 'label' => 'Quiénes son', 'input' => 'text', 'placeholder' => 'Mis papás', 'required' => true, 'max_length' => 60],
                ['key' => 'nombres', 'label' => 'Nombres (uno por línea)', 'input' => 'lines', 'required' => true, 'max_length' => 400],
                ['key' => 'memoria', 'label' => 'En memoria', 'input' => 'toggle', 'help' => 'Escribe SI para mostrarlo con una estrella y letra más suave: un homenaje a quien ya no está.'],
            ]],
            'slots' => ['arco', 'hojas', 'divisor', 'lazo', 'corazon', 'flores', 'lacre', 'corona', 'estrella', 'estrella_cinco'],
            'texts' => ['texto' => 'Mensaje', 'subtitulo' => 'Subtítulo', 'rol' => ['block' => 'role', 'label' => 'Quiénes son'], 'nombres' => ['block' => 'names', 'label' => 'Nombres'], 'firma' => ['block' => 'signature', 'label' => 'Firma (diseños Papel vegetal y Moño dorado)']],
        ],
        'fecha' => [
            'type' => 'save-the-date', 'label' => 'Fecha', 'icon' => 'calendar-days',
            'description' => 'La fecha grande, el calendario del mes y "Agregar a mi calendario".',
            'fields' => [['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Save the date', 'max_length' => 60], ['key' => 'texto', 'label' => 'Texto del talón (diseño Boleto)', 'input' => 'text', 'max_length' => 60], ['key' => 'subtitulo', 'label' => 'Palabra grande (diseño Tarjeta con cuenta)', 'input' => 'text', 'placeholder' => 'XV', 'help' => 'Vacío: XV si el evento es de quince años.', 'max_length' => 20], ['key' => 'boton', 'label' => 'Texto del botón (diseños Tarjeta con cuenta y Sobre con estrellas)', 'input' => 'text', 'placeholder' => 'Guardar la fecha', 'max_length' => 40], ['key' => 'cuenta', 'label' => 'Cuenta regresiva (diseños Tarjeta con cuenta y Sobre con estrellas)', 'input' => 'toggle', 'help' => 'Sin elegir: se muestra. Escribe NO para quitarla.'], ['key' => 'hora', 'label' => 'Hora (diseños Tarjeta con cuenta y Sobre con estrellas)', 'input' => 'toggle', 'help' => 'Sin elegir: se muestra. Escribe NO para quitarla (p. ej. si la misa y la recepción van a horas distintas).'], ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'boleto', 'label' => 'Boleto de Broadway'], ['value' => 'calendario', 'label' => 'Calendario en un sobre'], ['value' => 'toalla', 'label' => 'Toalla de playa'], ['value' => 'editorial', 'label' => 'Tarjeta editorial (número grande y filetes)'], ['value' => 'loteria', 'label' => 'Carta de lotería que se voltea'], ['value' => 'globos', 'label' => 'Racimo de globos'], ['value' => 'tarjeta-cuenta', 'label' => 'Tarjeta con palabra en foil y cuenta regresiva'], ['value' => 'sobre-celeste', 'label' => 'Sobre cerrado con estrellas'], ['value' => 'bola-espejos', 'label' => 'Bola de espejos con la fecha en serif grande'], ['value' => 'hoja', 'label' => 'Calendario en una hoja con moño']]]],
            'linked' => ['inicia', 'zona_horaria'],
            'slots' => ['destellos', 'corazon', 'sobre_cerrado', 'lacre', 'estrella', 'estrella_cinco', 'bola_giro', 'lazo'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Talón del boleto', 'subtitulo' => 'Palabra grande', 'fecha' => ['block' => 'date', 'label' => 'Fecha grande'], 'anio' => ['block' => 'year', 'label' => 'Año y hora (diseño Tarjeta con cuenta)'], 'numeros' => ['block' => 'digits', 'label' => 'Números de la cuenta'], 'unidades' => ['block' => 'units', 'label' => 'Días, h, min'], 'calendario' => ['block' => 'calendar', 'label' => 'Calendario'], 'boton' => 'Botón'],
        ],
        'foto' => [
            'type' => 'photo-arch', 'label' => 'Foto', 'icon' => 'camera', 'repeatable' => true,
            'description' => 'Una foto recortada dentro del marco en arco.',
            'fields' => [
                ['key' => 'imagen', 'label' => 'Foto (de preferencia sin fondo)', 'input' => 'image'],
                ['key' => 'titulo', 'label' => 'Iniciales o apodo', 'input' => 'text', 'help' => 'Va en la esquina de la foto.', 'max_length' => 20],
                ['key' => 'texto', 'label' => 'Leyenda (diseños Polaroid que crece y Marco dorado)', 'input' => 'text', 'max_length' => 80],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'ventana', 'label' => 'Ventana de rascacielos'], ['value' => 'camafeo', 'label' => 'Camafeo de encaje'], ['value' => 'nicho', 'label' => 'Nicho de hojalata con flores'], ['value' => 'retrato', 'label' => 'Retrato colgado de un moño'], ['value' => 'expandir', 'label' => 'Polaroid que crece hasta pantalla completa'], ['value' => 'marco-oro', 'label' => 'Arco con marco dorado y estrellas']]],
            ],
            'slots' => ['marco', 'estrellas', 'mariposas', 'encaje', 'hojalata', 'flores', 'cempasuchil', 'monarca', 'estrella', 'estrella_cinco'],
            'texts' => ['titulo' => 'Iniciales', 'texto' => 'Leyenda'],
        ],
        'galeria' => [
            'type' => 'gallery', 'label' => 'Galería', 'icon' => 'images', 'repeatable' => true,
            'description' => 'Fotos que se abren a pantalla completa; puede haber varias galerías repartidas por la invitación, cada una con su presentación.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Galería', 'max_length' => 60],
                ['key' => 'subtitulo', 'label' => 'Subtítulo', 'input' => 'text', 'max_length' => 120],
                ['key' => 'variante', 'label' => 'Presentación', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Cuadrícula'], ['value' => 'marcos', 'label' => 'Marcos de plata'], ['value' => 'carrusel', 'label' => 'Carrusel (se desliza de lado)'], ['value' => 'diapositivas', 'label' => 'Se cambian solas (como un gif)'], ['value' => 'bastidor', 'label' => 'Bastidores de bordado'], ['value' => 'editorial', 'label' => 'Editorial (marcos finos y pies de foto)'], ['value' => 'collage', 'label' => 'Collage de polaroids con washi'], ['value' => 'medallones', 'label' => 'Medallones en un listón'], ['value' => 'cartel', 'label' => 'Carteles de rancho'], ['value' => 'arco-globos', 'label' => 'Arco de globos'], ['value' => 'capas-globos', 'label' => 'Arco de globos con fotos en capas (se deslizan)'], ['value' => 'mazo', 'label' => 'Mazo de polaroids que se deslizan'], ['value' => 'clip', 'label' => 'Polaroids con clip dorado (se desliza de lado)'], ['value' => 'tiras', 'label' => 'Dos tiras de cabina de fotos']]],
            ],
            'list' => ['key' => 'fotos', 'label' => 'Fotos', 'item_label' => 'Foto', 'max' => 24, 'fields' => [
                ['key' => 'foto', 'label' => 'Foto', 'input' => 'image', 'required' => true],
                ['key' => 'pie', 'label' => 'Pie de foto', 'input' => 'text', 'max_length' => 120],
            ]],
            'slots' => ['marco', 'divisor', 'flores', 'cempasuchil', 'monarca', 'clip'],
            'texts' => ['titulo' => 'Título', 'subtitulo' => 'Subtítulo', 'pie' => ['block' => 'caption', 'label' => 'Pie de foto']],
            'hidden_without' => 'Agrega al menos una foto.',
        ],
        'video' => [
            'type' => 'video', 'label' => 'Video', 'icon' => 'play', 'repeatable' => true,
            'description' => 'Un video de YouTube, Instagram o Facebook, o un MP4 propio (hasta 40 MB). No se carga nada de la red hasta que el invitado toca play.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Video', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 400],
                ['key' => 'fuente', 'label' => 'De dónde sale', 'input' => 'select', 'options' => [['value' => 'youtube', 'label' => 'YouTube'], ['value' => 'archivo', 'label' => 'Archivo propio (MP4)'], ['value' => 'instagram', 'label' => 'Instagram'], ['value' => 'facebook', 'label' => 'Facebook']]],
                ['key' => 'enlace', 'label' => 'Enlace del video', 'input' => 'url', 'placeholder' => 'https://youtu.be/…', 'help' => 'Para YouTube (también Shorts), Instagram (reel o video) y Facebook (video). Solo https.'],
                ['key' => 'archivo', 'label' => 'Archivo MP4 (H.264, máx. 40 MB)', 'input' => 'video', 'help' => 'Solo con "Archivo propio". Se sube tal cual, sin comprimir.'],
                ['key' => 'poster', 'label' => 'Portada (opcional)', 'input' => 'image', 'help' => 'Se ve antes del play. Sin portada, un fondo con el ícono de la red.'],
                ['key' => 'formato', 'label' => 'Formato', 'input' => 'select', 'options' => [['value' => 'horizontal', 'label' => 'Horizontal (16:9)'], ['value' => 'vertical', 'label' => 'Vertical (9:16)']]],
                ['key' => 'variante', 'label' => 'Marco', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásico'], ['value' => 'encaje', 'label' => 'Óvalo de encaje y perlas']]],
            ],
            'slots' => ['divisor'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto', 'boton' => 'Botón'],
            'hidden_without' => 'Pega el enlace del video o elige un MP4 (el enlace debe ser de YouTube, Instagram o Facebook).',
        ],
        'publicacion' => [
            'type' => 'social-post', 'label' => 'Publicación de redes', 'icon' => 'share-nodes', 'repeatable' => true,
            'description' => 'Una publicación de Instagram, Facebook o YouTube ("Síguenos en…"). Se carga la publicación solo al tocarla.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Síguenos', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'placeholder' => 'Síguenos en…', 'max_length' => 400],
                ['key' => 'red', 'label' => 'Red', 'input' => 'select', 'options' => [['value' => 'instagram', 'label' => 'Instagram'], ['value' => 'facebook', 'label' => 'Facebook'], ['value' => 'youtube', 'label' => 'YouTube']]],
                ['key' => 'enlace', 'label' => 'Enlace de la publicación', 'input' => 'url', 'placeholder' => 'https://www.instagram.com/reel/…', 'help' => 'Solo https y de la red elegida.'],
                ['key' => 'poster', 'label' => 'Portada (opcional)', 'input' => 'image', 'help' => 'Se ve antes de tocar. Sin portada, un fondo con el ícono de la red.'],
                ['key' => 'variante', 'label' => 'Marco', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásico'], ['value' => 'encaje', 'label' => 'Óvalo de encaje y perlas']]],
            ],
            'slots' => ['divisor'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto', 'boton' => 'Botón'],
            'hidden_without' => 'Pega el enlace de la publicación (debe ser de la red elegida).',
        ],
        'ubicacion' => [
            'type' => 'location', 'label' => 'Ubicación', 'icon' => 'location-dot', 'repeatable' => true,
            'description' => 'El salón (o varios lugares) con su botón a Maps. Puede haber una por lugar.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Ubicación', 'max_length' => 60],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => 'Ver en Maps', 'max_length' => 40],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'metro', 'label' => 'Letrero del metro'], ['value' => 'grabado', 'label' => 'Hacienda en grabado'], ['value' => 'papeleria', 'label' => 'Tarjetitas de papel con dibujo de línea'], ['value' => 'placa', 'label' => 'Placa de talavera con corazón de encaje'], ['value' => 'caminito', 'label' => 'Caminito con carriola'], ['value' => 'letrero', 'label' => 'Letrero de rancho'], ['value' => 'escalerilla', 'label' => 'Letrero de alberca con escalerilla'], ['value' => 'bolsillo', 'label' => 'Tarjeta que sale de un bolsillo de sobre'], ['value' => 'boleto', 'label' => 'Boleto perforado (uno por lugar)'], ['value' => 'caligrafia', 'label' => 'Nombre del lugar en caligrafía']]],
                ['key' => 'acomodo', 'label' => 'Acomodo de los lugares', 'input' => 'select', 'help' => 'Lado a lado (en el celular se apilan) o uno debajo del otro.', 'options' => [['value' => 'lado a lado', 'label' => 'Lado a lado'], ['value' => 'uno debajo del otro', 'label' => 'Uno debajo del otro']]],
                ['key' => 'calendario', 'label' => 'Botón "Agregar al calendario"', 'input' => 'select', 'options' => [['value' => 'SI', 'label' => 'Sí'], ['value' => 'NO', 'label' => 'No']]],
            ],
            'linked' => ['salon', 'salon_nombre_visible', 'salon_ciudad', 'salon_direccion', 'salon_maps', 'salon_foto'],
            'list' => ['key' => 'lugares', 'label' => 'Más lugares (opcional)', 'item_label' => 'Lugar', 'max' => 6, 'help' => 'Para misa y recepción por separado. Sin lugares, se muestra el salón.', 'fields' => [
                ['key' => 'tipo', 'label' => 'Tipo de lugar', 'input' => 'select', 'help' => 'Pone la etiqueta y el ícono por defecto.', 'options' => [['value' => 'ceremonia religiosa', 'label' => 'Ceremonia religiosa'], ['value' => 'ceremonia civil', 'label' => 'Ceremonia civil'], ['value' => 'recepcion', 'label' => 'Recepción'], ['value' => 'ceremonia y recepcion', 'label' => 'Ceremonia y recepción'], ['value' => 'otro', 'label' => 'Otro']]],
                ['key' => 'etiqueta', 'label' => 'Qué es', 'input' => 'text', 'placeholder' => 'Ceremonia', 'max_length' => 40, 'help' => 'Si lo escribes, gana sobre el tipo.'],
                ['key' => 'lugar', 'label' => 'Nombre del lugar', 'input' => 'text', 'required' => true, 'max_length' => 120],
                ['key' => 'hora', 'label' => 'Hora', 'input' => 'time'],
                ['key' => 'direccion', 'label' => 'Dirección', 'input' => 'text', 'max_length' => 200],
                ['key' => 'maps', 'label' => 'Enlace de Google Maps', 'input' => 'url'],
                ['key' => 'foto', 'label' => 'Foto', 'input' => 'image'],
            ]],
            'slots' => ['hacienda', 'iglesia', 'azulejo', 'flores', 'saxofon'],
            'texts' => ['titulo' => 'Título', 'etiqueta' => ['block' => 'label', 'label' => 'Qué es (Ceremonia)'], 'lugar' => ['block' => 'place', 'label' => 'Nombre del lugar'], 'detalle' => ['block' => 'detail', 'label' => 'Hora y dirección'], 'boton' => 'Botón'],
        ],
        'frase' => [
            'type' => 'quote', 'label' => 'Frase', 'icon' => 'quote-left', 'repeatable' => true,
            'description' => 'Una frase corta con el divisor del tema.',
            'fields' => [
                ['key' => 'texto', 'label' => 'Frase', 'input' => 'textarea', 'placeholder' => 'Hoy comienza el capítulo más bonito de mi historia', 'max_length' => 400], ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'neon', 'label' => 'Letrero de neón'], ['value' => 'picado', 'label' => 'Bandera de papel picado'], ['value' => 'nube', 'label' => 'Nube'], ['value' => 'lamina', 'label' => 'Lámina de papel'], ['value' => 'sobre-imagen', 'label' => 'Sobre que se abre (con imágenes)'], ['value' => 'deckle', 'label' => 'Tarjeta de papel de barba con ramita'], ['value' => 'spa', 'label' => 'Letrero de spa que cuelga'], ['value' => 'carta', 'label' => 'Carta (un renglón por parte, para textos largos)']]],
                ['key' => 'zona_arriba', 'label' => 'Zona segura: arriba (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 1, 'help' => 'Con la lámina: cuánto de la imagen se deja libre arriba.'],
                ['key' => 'zona_derecha', 'label' => 'Zona segura: derecha (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 1],
                ['key' => 'zona_abajo', 'label' => 'Zona segura: abajo (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 1],
                ['key' => 'zona_izquierda', 'label' => 'Zona segura: izquierda (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 1],
                ['key' => 'proporcion', 'label' => 'Proporción de la lámina (ancho / alto)', 'input' => 'number', 'min' => 0.1, 'max' => 10, 'step' => 0.01, 'help' => 'Por ejemplo 0.72. Vacío: se mide de la imagen.'], ],
            'slots' => ['divisor', 'lamina'],
            'texts' => ['texto' => 'Frase'],
        ],
        'capa' => [
            'type' => 'layer', 'label' => 'Capa de imagen', 'icon' => 'images', 'repeatable' => true,
            'description' => 'Fotos que se quedan quietas mientras la página pasa por encima, como si siempre hubieran estado debajo; cada foto es otra capa.',
            'fields' => [
                ['key' => 'imagen', 'label' => 'Primera foto', 'input' => 'image', 'help' => 'Se ve completa al llegar a ella y las demás secciones pasan por encima.'],
                ['key' => 'titulo', 'label' => 'Título (opcional)', 'input' => 'text', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto (opcional)', 'input' => 'textarea', 'max_length' => 300],
                ['key' => 'variante', 'label' => 'Alto de cada capa', 'input' => 'select', 'options' => [['value' => 'media', 'label' => 'Media pantalla'], ['value' => 'alta', 'label' => 'Casi toda la pantalla'], ['value' => 'pantalla', 'label' => 'Pantalla completa']]],
                ['key' => 'oscurecer', 'label' => 'Oscurecer las fotos', 'input' => 'toggle', 'help' => 'Apagado (lo normal), la foto se ve tal cual. Encendido, lleva una sombra arriba y abajo para que se lea un texto encima.'],
            ],
            'list' => ['key' => 'fotos', 'label' => 'Más capas', 'item_label' => 'Foto', 'max' => 8, 'help' => 'Cada foto es otra capa: al bajar, la siguiente pasa por encima de la anterior.', 'fields' => [
                ['key' => 'foto', 'label' => 'Foto', 'input' => 'image', 'required' => true],
            ]],
            'slots' => [],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto'],
        ],
        'itinerario' => [
            'type' => 'itinerary', 'label' => 'Itinerario', 'icon' => 'clock',
            'description' => 'Los momentos de la fiesta con su hora.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Itinerario', 'max_length' => 60],
                ['key' => 'en_vivo', 'label' => 'Resaltar el momento actual', 'input' => 'select', 'help' => 'El día del evento marca "Ahora" y "Sigue" según la hora.', 'options' => [['value' => 'SI', 'label' => 'Sí'], ['value' => 'NO', 'label' => 'No']]],
                ['key' => 'variante', 'label' => 'Acomodo', 'input' => 'select', 'options' => [
                    ['value' => 'zigzag', 'label' => 'Zigzag'],
                    ['value' => 'lista', 'label' => 'Lista'],
                    ['value' => 'avenida', 'label' => 'Letreros de calle'],
                    ['value' => 'grabado', 'label' => 'Grabado con íconos de línea'],
                    ['value' => 'minuto', 'label' => 'Minuta editorial (hora en versalitas)'],
                    ['value' => 'sello', 'label' => 'Hilo con un lacre que baja y dibujos de línea'],
                    ['value' => 'tendedero', 'label' => 'Tendedero de banderas de papel picado'],
                    ['value' => 'ropita', 'label' => 'Tendedero de ropita'],
                    ['value' => 'reata', 'label' => 'Herraduras en una reata'],
                    ['value' => 'hilo', 'label' => 'Hilo vertical con la hora en serif y puntos de oro rosa'],
                    ['value' => 'constelacion', 'label' => 'Constelación: hilo de puntos dorados con estrellas'],
                ]],
            ],
            'list' => ['key' => 'momentos', 'label' => 'Momentos', 'item_label' => 'Momento', 'max' => 12, 'fields' => [
                ['key' => 'hora', 'label' => 'Hora', 'input' => 'time', 'required' => true],
                ['key' => 'actividad', 'label' => 'Qué pasa', 'input' => 'text', 'placeholder' => 'Recepción', 'required' => true, 'max_length' => 60],
                ['key' => 'icono', 'label' => 'Ícono', 'input' => 'icon'],
            ]],
            'slots' => ['marco', 'estatua', 'puente', 'divisor', 'lacre', 'estrella', 'estrella_cinco', 'corona'],
            'texts' => ['titulo' => 'Título', 'hora' => ['block' => 'time', 'label' => 'Horas'], 'actividad' => ['block' => 'activity', 'label' => 'Actividades']],
        ],
        'vestimenta' => [
            'type' => 'dress-code', 'label' => 'Código de vestimenta', 'icon' => 'shirt',
            'description' => 'Qué ponerse, con las figuras y los colores sugeridos.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Dress Code', 'max_length' => 60],
                ['key' => 'subtitulo', 'label' => 'Tipo de vestimenta', 'input' => 'text', 'placeholder' => 'Formal', 'max_length' => 80],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 600],
                ['key' => 'lista_hombre', 'label' => 'Lista bajo la figura de hombre (uno por línea, hasta 6)', 'input' => 'lines', 'placeholder' => "Traje formal\nCorbata o moño", 'max_length' => 300],
                ['key' => 'lista_mujer', 'label' => 'Lista bajo la figura de mujer (uno por línea, hasta 6)', 'input' => 'lines', 'placeholder' => "Vestido largo\nTacones", 'max_length' => 300],
                ['key' => 'restricciones', 'label' => 'Qué evitar (uno por línea, hasta 6)', 'input' => 'lines', 'placeholder' => "Blanco o marfil\nTacones de aguja en el jardín", 'max_length' => 400],
                ['key' => 'colores', 'label' => 'Colores sugeridos', 'input' => 'colors', 'help' => 'De 1 a 4.'],
                ['key' => 'paleta_titulo', 'label' => 'Encabezado de los colores', 'input' => 'text', 'placeholder' => 'Paleta sugerida', 'max_length' => 60, 'help' => 'Lo usa "Página de revista".'],
                ['key' => 'iconos', 'label' => 'Íconos grabados de la vestimenta', 'input' => 'toggle'],
                ['key' => 'accesorio_titulo', 'label' => 'Accesorio especial: título', 'input' => 'text', 'placeholder' => 'Toque vaquero', 'max_length' => 60, 'help' => 'Un recuadro aparte para pedir algo especial (un accesorio, un color, un disfraz). Sin título ni texto no aparece.'],
                ['key' => 'accesorio_texto', 'label' => 'Accesorio especial: texto', 'input' => 'textarea', 'max_length' => 300],
                ['key' => 'accesorio_dibujos', 'label' => 'Accesorio especial: dibujos', 'input' => 'text', 'placeholder' => 'sombrero bota paliacate', 'max_length' => 80, 'help' => 'Hasta 4, separados por espacio: sombrero, bota, paliacate, herradura, tiara, vestido, traje, zapatilla, flor, corazon.'],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'vitrinas', 'label' => 'Escaparates de la Quinta Avenida'], ['value' => 'muestrario', 'label' => 'Muestrario de telas'], ['value' => 'editorial', 'label' => 'Página de revista'], ['value' => 'sarape', 'label' => 'Sarape con listones de colores'], ['value' => 'lazos', 'label' => 'Un moño por color'], ['value' => 'botas', 'label' => 'Sombrero y botas colgando'], ['value' => 'traje-bano', 'label' => 'Tendedero de alberca'], ['value' => 'cintas', 'label' => 'Cintas colgantes por color'], ['value' => 'nota-clip', 'label' => 'Polaroid con tiara y nota prendida con clip']]],
                ['key' => 'enlace', 'label' => 'Enlace de ejemplos', 'input' => 'url', 'placeholder' => 'https://…', 'help' => 'Un tablero o una galería con ideas de vestimenta. Solo https. Sin enlace, el botón no aparece.'],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => 'Ver ejemplos', 'max_length' => 40],
            ],
            'list' => ['key' => 'referencias', 'label' => 'Fotos de referencia (opcional)', 'item_label' => 'Foto', 'max' => 4, 'fields' => [
                ['key' => 'foto', 'label' => 'Foto', 'input' => 'image', 'required' => true],
                ['key' => 'pie', 'label' => 'Pie de foto', 'input' => 'text', 'max_length' => 120],
            ]],
            'slots' => ['lacre', 'tarjeta', 'mujer', 'hombre', 'encaje', 'joya', 'clip'],
            'texts' => ['titulo' => 'Título', 'subtitulo' => 'Tipo de vestimenta', 'texto' => 'Texto', 'boton' => 'Botón', 'accesorio' => ['block' => 'accessory', 'label' => 'Accesorio especial']],
        ],
        'sin_ninos' => [
            'type' => 'no-kids', 'label' => 'Solo adultos', 'icon' => 'user-group',
            'description' => 'Aviso amable de que la celebración es sin niños.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Sin niños', 'max_length' => 60],
                ['key' => 'subtitulo', 'label' => 'Etiqueta', 'input' => 'text', 'placeholder' => 'Solo adultos', 'max_length' => 40],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 600],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'cordon', 'label' => 'Cordón de terciopelo'], ['value' => 'deckle', 'label' => 'Tarjeta de papel de barba con ramita']]],
            ],
            'slots' => ['lazo'],
            'texts' => ['titulo' => 'Título', 'subtitulo' => 'Etiqueta', 'texto' => 'Texto'],
        ],
        'clima' => [
            'type' => 'weather', 'label' => 'Clima', 'icon' => 'cloud-sun',
            'description' => 'El clima del día en la ciudad del salón.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'El clima', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 300],
                ['key' => 'sin_luna', 'label' => 'Íconos sin luna de noche', 'input' => 'toggle', 'help' => 'Las horas de noche se muestran con una estrella o una nube. Sin elegir: lo que ponga el tema.'],
            ],
            'linked' => ['salon_ciudad', 'clima_coordenadas'],
            'texts' => ['titulo' => 'Título', 'lugar' => ['block' => 'place', 'label' => 'Ciudad'], 'datos' => ['block' => 'data', 'label' => 'Temperaturas'], 'texto' => 'Texto'],
            'hidden_without' => 'Necesita la fecha del evento y la ciudad del salón; se quita sola un día después del evento.',
        ],
        'hospedaje' => [
            'type' => 'hotels', 'label' => 'Hospedaje', 'icon' => 'bed',
            'description' => 'Hoteles recomendados con su botón a Maps y para llamar.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Hospedaje', 'max_length' => 60],
                ['key' => 'subtitulo', 'label' => 'Subtítulo', 'input' => 'text', 'max_length' => 120],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 600],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => 'Ver en Maps', 'max_length' => 40],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'colgantes', 'label' => 'Colgantes de hotel'], ['value' => 'papeleria', 'label' => 'Fichas de hotel de papelería'], ['value' => 'azulejo', 'label' => 'Tarjetas con cenefa de azulejos'], ['value' => 'deckle', 'label' => 'Hojas de papel de barba apiladas con ramita'], ['value' => 'perforado', 'label' => 'Un boleto perforado por hotel']]],
            ],
            'list' => ['key' => 'hoteles', 'label' => 'Hoteles', 'item_label' => 'Hotel', 'max' => 8, 'fields' => [
                ['key' => 'nombre', 'label' => 'Nombre', 'input' => 'text', 'required' => true, 'max_length' => 120],
                ['key' => 'nota', 'label' => 'Nota corta', 'input' => 'text', 'placeholder' => 'A unos pasos del salón', 'max_length' => 120],
                ['key' => 'direccion', 'label' => 'Dirección', 'input' => 'text', 'max_length' => 200],
                ['key' => 'maps', 'label' => 'Enlace de Google Maps', 'input' => 'url'],
                ['key' => 'telefono', 'label' => 'Teléfono', 'input' => 'phone'],
                ['key' => 'foto', 'label' => 'Foto', 'input' => 'image'],
                ['key' => 'distancia', 'label' => 'Distancia al salón (opcional)', 'input' => 'text', 'placeholder' => 'A 10 min del salón', 'max_length' => 80],
                ['key' => 'precio', 'label' => 'Precio (opcional)', 'input' => 'text', 'placeholder' => 'Desde $1,800 por noche', 'max_length' => 80],
                ['key' => 'reserva', 'label' => 'Enlace para reservar (opcional)', 'input' => 'url', 'placeholder' => 'https://…', 'help' => 'Solo https.'],
            ]],
            'slots' => ['tarjeta', 'divisor', 'azulejo'],
            'texts' => ['titulo' => 'Título', 'subtitulo' => 'Subtítulo', 'texto' => 'Texto', 'nombre' => ['block' => 'name', 'label' => 'Nombre del hotel'], 'nota' => ['block' => 'note', 'label' => 'Nota'], 'direccion' => ['block' => 'address', 'label' => 'Dirección'], 'boton' => 'Botón'],
            'hidden_without' => 'Agrega al menos un hotel.',
        ],
        'lluvia_sobres' => [
            'type' => 'envelope-rain', 'label' => 'Lluvia de sobres', 'icon' => 'envelope',
            'description' => 'Los datos para regalar en un sobre o por transferencia, con botón para copiar la cuenta.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Lluvia de sobres', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 400],
                ['key' => 'banco', 'label' => 'Banco', 'input' => 'text', 'placeholder' => 'BBVA', 'max_length' => 60],
                ['key' => 'cuenta', 'label' => 'CLABE o tarjeta', 'input' => 'text', 'max_length' => 30, 'help' => 'Se ve de 4 en 4 dígitos, con botón para copiar.'],
                ['key' => 'titular', 'label' => 'A nombre de', 'input' => 'text', 'max_length' => 120],
                ['key' => 'sobre_fisico', 'label' => 'También habrá caja para sobres en el salón', 'input' => 'toggle'],
                ['key' => 'solo_con_enlace', 'label' => 'Datos bancarios solo en las invitaciones personales', 'input' => 'toggle', 'help' => 'Así nadie los ve con el enlace general. Viene encendido.'],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'sobre', 'label' => 'Sobre art déco'], ['value' => 'lamina', 'label' => 'Lámina de papel'], ['value' => 'sobre-imagen', 'label' => 'Sobre que se abre (con imágenes)'], ['value' => 'perforado', 'label' => 'Boleto perforado con un sobrecito']]],
                ['key' => 'zona_arriba', 'label' => 'Zona segura: arriba (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 1, 'help' => 'Con la lámina: cuánto de la imagen se deja libre arriba.'],
                ['key' => 'zona_derecha', 'label' => 'Zona segura: derecha (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 1],
                ['key' => 'zona_abajo', 'label' => 'Zona segura: abajo (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 1],
                ['key' => 'zona_izquierda', 'label' => 'Zona segura: izquierda (%)', 'input' => 'number', 'min' => 0, 'max' => 45, 'step' => 1],
                ['key' => 'proporcion', 'label' => 'Proporción de la lámina (ancho / alto)', 'input' => 'number', 'min' => 0.1, 'max' => 10, 'step' => 0.01, 'help' => 'Por ejemplo 0.72. Vacío: se mide de la imagen.'],
                ['key' => 'hoja_x', 'label' => 'Hoja del sobre: centro horizontal (%)', 'input' => 'number', 'min' => 0, 'max' => 100, 'step' => 0.1, 'help' => 'Con el sobre que se abre: dónde queda la hoja dentro del sobre cerrado, en % de la imagen.', 'hidden' => true],
                ['key' => 'hoja_y', 'label' => 'Hoja del sobre: centro vertical (%)', 'input' => 'number', 'min' => 0, 'max' => 100, 'step' => 0.1, 'hidden' => true],
                ['key' => 'hoja_ancho', 'label' => 'Hoja del sobre: ancho (%)', 'input' => 'number', 'min' => 10, 'max' => 100, 'step' => 0.1, 'hidden' => true],
                ['key' => 'hoja_giro', 'label' => 'Hoja del sobre: giro cerrada (grados)', 'input' => 'number', 'min' => -45, 'max' => 45, 'step' => 0.1, 'hidden' => true],
                ['key' => 'portada_x', 'label' => 'Texto del sobre cerrado: horizontal (%)', 'input' => 'number', 'min' => 0, 'max' => 100, 'step' => 0.1, 'help' => 'Dónde queda el texto del sobre cerrado, en % del lienzo. Vacío: centro de la hoja visible.'],
                ['key' => 'portada_y', 'label' => 'Texto del sobre cerrado: vertical (%)', 'input' => 'number', 'min' => 0, 'max' => 100, 'step' => 0.1],
                ['key' => 'vista_gestor', 'label' => 'Qué sobre se acomoda en el gestor', 'input' => 'select', 'help' => 'Solo cambia la vista previa del gestor, no la invitación.', 'options' => [['value' => 'cerrado', 'label' => 'Sobre cerrado'], ['value' => 'abierto', 'label' => 'Sobre abierto']]],
            ],
            'slots' => ['divisor', 'lamina', 'sobre_atras', 'sobre_frente', 'sobre_hoja'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto', 'cuenta' => ['block' => 'account', 'label' => 'Datos bancarios'], 'portada_titulo' => ['block' => 'covertitle', 'label' => 'Título del sobre cerrado', 'field' => 'titulo'], 'portada_texto' => ['block' => 'covertext', 'label' => 'Texto del sobre cerrado', 'field' => 'texto']],
            'hidden_without' => 'Escribe un texto o los datos de la cuenta.',
        ],
        'mesa_regalos' => [
            'type' => 'gifts', 'label' => 'Mesa de regalos', 'icon' => 'gift',
            'description' => 'Las tiendas con su mesa de regalos (la lluvia de sobres ahora es una sección aparte).',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Mesa de regalos', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'placeholder' => 'Tu presencia es mi mejor regalo; si quieres consentirme, aquí van algunas ideas.', 'max_length' => 600],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => 'Ver mesa', 'max_length' => 40],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [
                    ['value' => 'tarjetas', 'label' => 'Tarjetas'],
                    ['value' => 'bolsas', 'label' => 'Bolsas de la Quinta Avenida'],
                    ['value' => 'etiqueta', 'label' => 'Etiquetas de papel rasgado'],
                    ['value' => 'sobre', 'label' => 'Sobre entreabierto'],
                    ['value' => 'volteo', 'label' => 'Tarjetas que se voltean para ver los datos'],
                    ['value' => 'pinata', 'label' => 'Piñata que se rompe y suelta las tarjetas'],
                    ['value' => 'cajas', 'label' => 'Cajas de regalo'],
                    ['value' => 'joyero', 'label' => 'Joyero de terciopelo que se abre y tarjetas de papel de barba'],
                    ['value' => 'estuche', 'label' => 'Estuche de regalo con el título en arco y sobrecitos que giran'],
                ]],
                ['key' => 'sobres_titulo', 'label' => '(Antiguo) Título de la lluvia de sobres', 'input' => 'text', 'placeholder' => 'Lluvia de sobres', 'max_length' => 60],
                ['key' => 'sobres_texto', 'label' => '(Antiguo) Texto de la lluvia de sobres', 'input' => 'textarea', 'max_length' => 400],
                ['key' => 'banco', 'label' => '(Antiguo) Banco', 'input' => 'text', 'placeholder' => 'BBVA', 'max_length' => 60],
                ['key' => 'cuenta', 'label' => '(Antiguo) CLABE o tarjeta', 'input' => 'text', 'max_length' => 30, 'help' => 'Se ve de 4 en 4 dígitos, con botón para copiar.'],
                ['key' => 'titular', 'label' => '(Antiguo) A nombre de', 'input' => 'text', 'max_length' => 120],
                ['key' => 'sobre_fisico', 'label' => '(Antiguo) También habrá caja para sobres en el salón', 'input' => 'toggle'],
                ['key' => 'solo_con_enlace', 'label' => '(Antiguo) Datos bancarios solo en las invitaciones personales', 'input' => 'toggle', 'help' => 'Así nadie los ve con el enlace general. Viene encendido.'],
            ],
            'list' => ['key' => 'tiendas', 'label' => 'Tiendas', 'item_label' => 'Tienda', 'max' => 8, 'fields' => [
                ['key' => 'tienda', 'label' => 'Tienda', 'input' => 'select', 'options' => [
                    ['value' => 'liverpool', 'label' => 'Liverpool'],
                    ['value' => 'amazon', 'label' => 'Amazon'],
                    ['value' => 'palacio', 'label' => 'El Palacio de Hierro'],
                    ['value' => 'sears', 'label' => 'Sears'],
                    ['value' => 'costco', 'label' => 'Costco'],
                    ['value' => 'otra', 'label' => 'Otra'],
                ]],
                ['key' => 'nombre', 'label' => 'Nombre (si es otra)', 'input' => 'text', 'max_length' => 80],
                ['key' => 'nota', 'label' => 'Nota', 'input' => 'text', 'placeholder' => 'Ver lista de deseos', 'max_length' => 120],
                ['key' => 'enlace', 'label' => 'Enlace de la mesa', 'input' => 'url'],
                ['key' => 'numero_evento', 'label' => 'Número de evento', 'input' => 'text', 'max_length' => 30, 'help' => 'El de Liverpool, con botón para copiar.'],
            ]],
            'slots' => ['lazo', 'divisor', 'pinata', 'joyero_cerrado', 'joyero_abierto', 'estuche', 'sobre_cerrado', 'lacre', 'estrella', 'estrella_cinco'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto', 'tienda' => ['block' => 'store', 'label' => 'Tiendas'], 'sobres' => ['block' => 'envelope', 'label' => 'Lluvia de sobres'], 'cuenta' => ['block' => 'account', 'label' => 'Datos bancarios'], 'boton' => 'Botón'],
            'hidden_without' => 'Agrega una tienda o los datos de la lluvia de sobres.',
        ],
        'playlist' => [
            'type' => 'spotify', 'label' => 'Playlist', 'icon' => 'headphones',
            'description' => 'La playlist de Spotify con su lista de canciones.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Mi playlist', 'max_length' => 60],
                ['key' => 'subtitulo', 'label' => 'Subtítulo', 'input' => 'text', 'max_length' => 120],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 400],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => 'Abrir en Spotify', 'max_length' => 40],
                ['key' => 'variante', 'label' => 'Tamaño', 'input' => 'select', 'options' => [
                    ['value' => 'completa', 'label' => 'Completa (unas 7 canciones)'],
                    ['value' => 'lista', 'label' => 'Lista (3 canciones)'],
                    ['value' => 'compacta', 'label' => 'Compacta (solo portada)'],
                ]],
            ],
            'linked' => ['spotify'],
            'texts' => ['titulo' => 'Título', 'subtitulo' => 'Subtítulo', 'texto' => 'Texto', 'boton' => 'Botón'],
            'hidden_without' => 'Falta el enlace de Spotify (en Música).',
        ],
        'cuenta_regresiva' => [
            'type' => 'countdown', 'label' => 'Cuenta regresiva', 'icon' => 'hourglass-half',
            'description' => 'Días, horas, minutos y segundos para el evento.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Inicia la cuenta regresiva', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Frase', 'input' => 'textarea', 'max_length' => 400],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'tablero', 'label' => 'Tablero de Grand Central'], ['value' => 'corazon', 'label' => 'Corazón de encaje'], ['value' => 'banda', 'label' => 'Banda con números en serif'], ['value' => 'azulejos', 'label' => 'Azulejos de talavera'], ['value' => 'cubos', 'label' => 'Cubos de juguete'], ['value' => 'banderines', 'label' => 'Banderines de feria'], ['value' => 'pelotas', 'label' => 'Pelotas de playa'], ['value' => 'lacres', 'label' => 'Cuatro lacres dorados'], ['value' => 'deckle', 'label' => 'Tarjeta de papel de barba con ramita'], ['value' => 'arco', 'label' => 'Reloj en serif sobre un arco'], ['value' => 'odometro', 'label' => 'Odómetro en una línea']]],
            ],
            'linked' => ['inicia'],
            'slots' => ['corona', 'mariposa', 'encaje', 'azulejo', 'flores', 'lacre'],
            'texts' => ['titulo' => 'Título', 'numeros' => ['block' => 'digits', 'label' => 'Números'], 'unidades' => ['block' => 'units', 'label' => 'Días, horas…'], 'texto' => 'Frase'],
        ],
        'confirmacion' => [
            'type' => 'rsvp', 'label' => 'Confirmación', 'icon' => 'circle-check',
            'description' => 'El formulario para confirmar asistencia, con la fecha límite.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Confirmación', 'max_length' => 60],
                ['key' => 'subtitulo', 'label' => 'Subtítulo', 'input' => 'text', 'max_length' => 160],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => '¡Confirma aquí!', 'max_length' => 40],
                ['key' => 'boton_enviar', 'label' => 'Texto del botón de envío', 'input' => 'text', 'placeholder' => 'Enviar', 'max_length' => 40],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'pase', 'label' => 'Pase VIP'], ['value' => 'tarjeta-rsvp', 'label' => 'Tarjeta de respuesta con lacre'], ['value' => 'carpeta', 'label' => 'Tarjeta sobre una carpeta de encaje'], ['value' => 'vichy', 'label' => 'Tarjeta con orilla vichy'], ['value' => 'deckle', 'label' => 'Tarjeta de papel de barba con ramita'], ['value' => 'perforado', 'label' => 'Boleto de respuesta con talón y lacre'], ['value' => 'pulsera', 'label' => 'Tarjeta con pulsera de fiesta']]],
            ],
            'linked' => ['rsvp_modo', 'rsvp_limite', 'rsvp_whatsapp'],
            'slots' => ['tarjeta', 'flores', 'cempasuchil', 'lacre'],
            'texts' => ['titulo' => 'Título', 'subtitulo' => 'Subtítulo', 'fecha_limite' => ['block' => 'deadline', 'label' => 'Fecha límite'], 'boton' => 'Botón'],
        ],
        'dedicatoria' => [
            'type' => 'dedications', 'label' => 'Dedicatoria', 'icon' => 'pen-nib',
            'description' => 'Cada invitado deja un mensaje (uno por enlace).',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Dedicatoria', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'placeholder' => 'Escribe unos buenos deseos…', 'max_length' => 400],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => 'Enviar', 'max_length' => 40],
                ['key' => 'muro', 'label' => 'Mostrar las dedicatorias recibidas', 'input' => 'select', 'help' => 'Con "Sí", la invitación muestra el nombre y el mensaje de cada dedicatoria (las más recientes primero). Quien administra puede quitar una eliminando su invitación. Sin elegir: no.', 'options' => [['value' => 'SI', 'label' => 'Sí'], ['value' => 'NO', 'label' => 'No']]],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'postal', 'label' => 'Postal de correo aéreo'], ['value' => 'muro', 'label' => 'Notas de papel en dos columnas'], ['value' => 'exvoto', 'label' => 'Laminitas de exvoto'], ['value' => 'deseos', 'label' => 'Deseos colgados de globos'], ['value' => 'deckle', 'label' => 'Tarjeta de papel de barba con ramita'], ['value' => 'carta', 'label' => 'Hoja de carta con lacre y renglones']]],
            ],
            'slots' => ['divisor', 'estampilla'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto', 'mensaje' => ['block' => 'message', 'label' => 'Mensaje enviado y del muro'], 'autor' => ['block' => 'author', 'label' => 'Quién lo envía'], 'boton' => 'Botón'],
        ],
        'trivia' => [
            'type' => 'trivia', 'label' => 'Trivia', 'icon' => 'circle-question',
            'description' => 'Preguntas sobre la festejada: cada invitación responde una vez y el panel muestra el ranking. La respuesta correcta nunca sale en la invitación.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Trivia', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'placeholder' => '¿Qué tanto conoces a la festejada?', 'max_length' => 400],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => 'Empezar', 'max_length' => 40],
                ['key' => 'cierra', 'label' => 'Cierra el', 'input' => 'datetime', 'help' => 'Después de esa fecha ya no se puede responder. Sin fecha, cierra cuando empieza el evento.'],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'tarjetas', 'label' => 'Tarjetas de papel con encaje'], ['value' => 'papeleria', 'label' => 'Cartas de papel con filete'], ['value' => 'juego', 'label' => 'Tarjetas de juego']]],
            ],
            'list' => ['key' => 'preguntas', 'label' => 'Preguntas', 'item_label' => 'Pregunta', 'max' => 10, 'fields' => [
                ['key' => 'pregunta', 'label' => 'Pregunta', 'input' => 'text', 'required' => true, 'max_length' => 200],
                ['key' => 'opcion_1', 'label' => 'Opción 1', 'input' => 'text', 'required' => true, 'max_length' => 100],
                ['key' => 'opcion_2', 'label' => 'Opción 2', 'input' => 'text', 'required' => true, 'max_length' => 100],
                ['key' => 'opcion_3', 'label' => 'Opción 3 (opcional)', 'input' => 'text', 'max_length' => 100],
                ['key' => 'opcion_4', 'label' => 'Opción 4 (opcional)', 'input' => 'text', 'max_length' => 100],
                ['key' => 'correcta', 'label' => 'Respuesta correcta', 'input' => 'select', 'required' => true, 'options' => [
                    ['value' => '1', 'label' => 'Opción 1'], ['value' => '2', 'label' => 'Opción 2'],
                    ['value' => '3', 'label' => 'Opción 3'], ['value' => '4', 'label' => 'Opción 4'],
                ]],
            ]],
            'slots' => ['divisor'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto', 'pregunta' => ['block' => 'question', 'label' => 'Preguntas'], 'opcion' => ['block' => 'option', 'label' => 'Opciones'], 'resultado' => ['block' => 'result', 'label' => 'Resultado'], 'boton' => 'Botón'],
            'hidden_without' => 'Agrega al menos una pregunta con sus opciones y la respuesta correcta.',
        ],
        'album' => [
            'type' => 'guest-album', 'label' => 'Álbum de los invitados', 'icon' => 'camera',
            'description' => 'Desde el día del evento cada invitación sube hasta 2 fotos; el dueño elige cuáles se muestran en el panel. A los 5–20 días del evento el álbum se borra y la invitación se cierra. En una muestra se ve un álbum de ejemplo (fotos de la lista) y la subida se simula sin guardar nada.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Álbum', 'max_length' => 60],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'placeholder' => 'Comparte tus mejores fotos de la fiesta.', 'max_length' => 400],
                ['key' => 'boton', 'label' => 'Texto del botón', 'input' => 'text', 'placeholder' => 'Elegir fotos', 'max_length' => 40],
                ['key' => 'album_dias', 'label' => 'Días que sigue abierto después del evento', 'input' => 'range', 'min' => 5, 'max' => 20, 'step' => 1, 'help' => 'Se cuentan desde el día siguiente al evento (5 por defecto, de 5 a 20). Al terminar el último día se borra el álbum completo y la invitación ya no abre.'],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'papeleria', 'label' => 'Papelería (fotos como tarjetas)']]],
                ['key' => 'album_max_mb', 'label' => 'Espacio máximo del álbum (MB)', 'input' => 'text', 'placeholder' => '300', 'max_length' => 5, 'help' => 'Al llegar al tope ya no se aceptan más fotos (300 MB por defecto, unas 1,000 fotos).'],
            ],
            'list' => ['key' => 'fotos', 'label' => 'Fotos de ejemplo (solo para muestras)', 'item_label' => 'Foto', 'max' => 8, 'fields' => [
                ['key' => 'foto', 'label' => 'Foto', 'input' => 'image', 'required' => true],
            ]],
            'slots' => ['marco', 'divisor'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto', 'boton' => 'Botón'],
        ],
        'historia' => [
            'type' => 'story', 'label' => 'Historia', 'icon' => 'book-open', 'repeatable' => true,
            'description' => 'Un mensaje de bienvenida y, si quieres, los momentos de su historia (año, título, texto y foto).',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Nuestra historia', 'max_length' => 80],
                ['key' => 'subtitulo', 'label' => 'Subtítulo', 'input' => 'text', 'max_length' => 120],
                ['key' => 'texto', 'label' => 'Mensaje de bienvenida', 'input' => 'textarea', 'max_length' => 1200],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'editorial', 'label' => 'Editorial (capitular y foto con marco)'], ['value' => 'cronologia', 'label' => 'Línea de tiempo con los años como pestañas']]],
            ],
            'list' => ['key' => 'momentos', 'label' => 'Momentos', 'item_label' => 'Momento', 'max' => 8, 'fields' => [
                ['key' => 'anio', 'label' => 'Año o fecha', 'input' => 'text', 'placeholder' => '2019', 'max_length' => 20],
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'required' => true, 'max_length' => 80],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 500],
                ['key' => 'foto', 'label' => 'Foto (opcional)', 'input' => 'image'],
            ]],
            'slots' => ['divisor'],
            'texts' => ['titulo' => 'Título', 'subtitulo' => 'Subtítulo', 'texto' => 'Mensaje de bienvenida', 'anio' => ['block' => 'year', 'label' => 'Años'], 'momento' => ['block' => 'moment', 'label' => 'Título de cada momento'], 'detalle' => ['block' => 'detail', 'label' => 'Texto de cada momento']],
        ],
        'informacion' => [
            'type' => 'faq', 'label' => 'Información adicional', 'icon' => 'circle-info',
            'description' => 'Preguntas y respuestas (transporte, estacionamiento, niños…) en un acordeón.',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => 'Información adicional', 'max_length' => 80],
                ['key' => 'subtitulo', 'label' => 'Subtítulo', 'input' => 'text', 'max_length' => 120],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 600],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'editorial', 'label' => 'Editorial (filetes finos)']]],
            ],
            'list' => ['key' => 'preguntas', 'label' => 'Preguntas', 'item_label' => 'Pregunta', 'max' => 12, 'fields' => [
                ['key' => 'pregunta', 'label' => 'Pregunta', 'input' => 'text', 'required' => true, 'max_length' => 160],
                ['key' => 'respuesta', 'label' => 'Respuesta', 'input' => 'textarea', 'required' => true, 'max_length' => 600],
            ]],
            'slots' => ['divisor'],
            'texts' => ['titulo' => 'Título', 'subtitulo' => 'Subtítulo', 'texto' => 'Texto', 'pregunta' => ['block' => 'question', 'label' => 'Preguntas'], 'respuesta' => ['block' => 'answer', 'label' => 'Respuestas']],
            'hidden_without' => 'Agrega al menos una pregunta con su respuesta.',
        ],
        'cierre' => [
            'type' => 'closing', 'label' => 'Cierre', 'icon' => 'heart', 'repeatable' => true,
            'description' => 'La despedida: "¡Te esperamos!".',
            'fields' => [
                ['key' => 'titulo', 'label' => 'Título', 'input' => 'text', 'placeholder' => '¡Te esperamos!', 'max_length' => 80],
                ['key' => 'texto', 'label' => 'Texto', 'input' => 'textarea', 'max_length' => 400],
                ['key' => 'imagen', 'label' => 'Foto de fondo', 'input' => 'image', 'help' => 'La usa "Foto a sangre con listón" (vacío, la foto principal de la invitación) "Sobre marfil", que la muestra enmarcada como despedida, y "Foto entera", que la muestra sin nada encima.'],
                ['key' => 'variante', 'label' => 'Diseño', 'input' => 'select', 'options' => [['value' => 'clasica', 'label' => 'Clásica'], ['value' => 'marquesina', 'label' => 'Marquesina de Broadway'], ['value' => 'bordado', 'label' => 'Tela bordada con alcatraces'], ['value' => 'lacre', 'label' => 'Lacre grande con el monograma'], ['value' => 'serenata', 'label' => 'Serenata de mariachis con papel picado'], ['value' => 'paseo', 'label' => 'Paseo del gansito con la carriola'], ['value' => 'liston', 'label' => 'Foto a sangre con un listón de satén que baja'], ['value' => 'sobre-marfil', 'label' => 'Sobre marfil con lacre dorado y una rosa'], ['value' => 'neon', 'label' => 'Foto a sangre con bola de espejos y letrero de neón'], ['value' => 'retrato', 'label' => 'Foto entera con el título debajo (limpio, sin velo ni adornos)'], ['value' => 'querubines', 'label' => 'Querubines de línea y los nombres']]],
            ],
            'slots' => ['flores', 'corona', 'tela', 'alcatraz', 'saguaro', 'nopal', 'lacre', 'sobre_cerrado', 'estrella', 'estrella_cinco', 'bola', 'querubines'],
            'texts' => ['titulo' => 'Título', 'texto' => 'Texto', 'firma' => ['block' => 'signature', 'label' => 'Firma']],
        ],
    ];

    /** Límites de un diseño (contra archivos gigantes o pegados por error). */
    public const LIMITS = ['sections' => 60, 'fields' => 120, 'items' => 100, 'value' => 4000, 'canvas' => 60];

    /**
     * Campos de un elemento del lienzo (filas `lienzo-N` de invitacion.csv), en el orden en
     * que se escriben. Los `e_*` son solo de escritorio y, vacíos, heredan del celular.
     */
    public const CANVAS_FIELDS = [
        'objetivo', 'tipo', 'forma', 'texto', 'imagen', 'color', 'letra', 'tamano', 'alineacion', 'borde', 'radio',
        'x', 'y', 'ancho', 'alto', 'rotacion', 'escala', 'escala_y', 'voltear_h', 'voltear_v', 'opacidad', 'capa', 'bloqueado',
        'oculto', 'eliminado',
        'e_x', 'e_y', 'e_ancho', 'e_alto', 'e_rotacion', 'e_escala', 'e_escala_y', 'e_opacidad', 'e_oculto', 'e_eliminado',
    ];

    /** Una sección conocida, o null. */
    public static function section(string $kind): ?array
    {
        return self::SECTIONS[$kind] ?? null;
    }

    /** @return list<string> */
    public static function kinds(): array
    {
        return array_keys(self::SECTIONS);
    }

    /** "sobre" → "portada"; un nombre desconocido se queda igual. */
    public static function canonicalKind(string $kind): string
    {
        return self::ALIASES[$kind] ?? $kind;
    }

    /** Tipo de sección en el contrato ("itinerario" → "itinerary"); uno desconocido pasa en kebab-case. */
    public static function type(string $kind): string
    {
        return self::SECTIONS[$kind]['type'] ?? str_replace('_', '-', $kind);
    }

    /** Tipo del contrato → nombre en el formato ("itinerary" → "itinerario"), o null. */
    public static function kindOfType(string $type): ?string
    {
        foreach (self::SECTIONS as $kind => $def) {
            if ($def['type'] === $type) {
                return $kind;
            }
        }

        return null;
    }

    public static function repeatable(string $kind): bool
    {
        return (bool) (self::SECTIONS[$kind]['repeatable'] ?? false);
    }

    /**
     * Bloques de texto de una sección: nombre en el CSV → bloque del contrato.
     * Una sección desconocida tiene los comunes.
     *
     * @return array<string, array{block: string, label: string}>
     */
    public static function textBlocks(string $kind): array
    {
        $texts = self::SECTIONS[$kind]['texts'] ?? array_map(fn ($t) => $t['label'], self::TEXTS);
        $out = [];
        foreach ($texts as $key => $def) {
            $out[$key] = is_array($def)
                ? $def
                : ['block' => self::TEXTS[$key]['block'] ?? str_replace('_', '-', $key), 'label' => $def];
        }

        return $out;
    }

    /**
     * Adornos de una sección: nombre en el CSV → ranura del tema.
     *
     * @return array<string, array{slot: string, label: string}>
     */
    public static function slots(string $kind): array
    {
        $out = [];
        foreach (self::SECTIONS[$kind]['slots'] ?? [] as $key) {
            $out[$key] = self::SLOTS[$key];
        }

        return $out;
    }

    /** @return list<array<string, mixed>> */
    public static function listFields(string $kind): array
    {
        return self::SECTIONS[$kind]['list']['fields'] ?? [];
    }

    /**
     * Orden en que se escriben los campos de una sección: visible, sus campos de contenido,
     * los comunes, colores, adornos y estilos de texto. Lo demás va al final (alfabético).
     *
     * @return list<string>
     */
    public static function fieldOrder(string $kind): array
    {
        $order = ['visible'];
        foreach (self::SECTIONS[$kind]['fields'] ?? [] as $field) {
            $order[] = $field['key'];
        }
        foreach (self::COMMON as $field) {
            $order[] = $field['key'];
        }
        foreach (array_keys(self::COLORS) as $color) {
            $order[] = 'color_'.$color;
        }
        foreach (array_keys(self::slots($kind)) as $slot) {
            $order[] = 'imagen_'.$slot;
        }
        foreach (array_keys(self::textBlocks($kind)) as $block) {
            foreach (array_keys(self::TEXT_PROPS) as $prop) {
                $order[] = $block.'_'.$prop;
            }
        }

        return array_values(array_unique($order));
    }

    /** @return list<string> */
    public static function itemFieldOrder(string $kind): array
    {
        return array_map(fn ($f) => $f['key'], self::listFields($kind));
    }

    /** @return list<string> */
    public static function eventOrder(): array
    {
        $order = [];
        foreach (self::EVENT_GROUPS as $group) {
            foreach ($group['fields'] as $field) {
                $order[] = $field['key'];
            }
        }

        return $order;
    }

    /** @return list<string> */
    public static function textsOrder(): array
    {
        $order = [];
        foreach (array_keys(self::TEXTS) as $block) {
            foreach (array_keys(self::TEXT_PROPS) as $prop) {
                $order[] = $block.'_'.$prop;
            }
        }

        return $order;
    }

    /** @return list<string> */
    public static function sheetOrder(): array
    {
        return array_map(fn ($f) => $f['key'], self::SHEET_FIELDS);
    }

    /** @return list<string> */
    public static function pageOrder(): array
    {
        return array_map(fn ($f) => $f['key'], self::PAGE);
    }

    /** Tipo de control de un campo de "evento" (url, image, audio…), o null si no se conoce. */
    public static function eventInput(string $key): ?string
    {
        foreach (self::EVENT_GROUPS as $group) {
            foreach ($group['fields'] as $field) {
                if ($field['key'] === $key) {
                    return $field['input'];
                }
            }
        }

        return null;
    }

    /** Tipo de control de un campo de una sección o de su lista. */
    public static function fieldInput(string $kind, string $key, bool $item = false): ?string
    {
        $fields = $item ? self::listFields($kind) : [...(self::SECTIONS[$kind]['fields'] ?? []), ...self::COMMON];
        foreach ($fields as $field) {
            if ($field['key'] === $key) {
                return $field['input'];
            }
        }
        if (! $item && str_starts_with($key, 'imagen_')) {
            return 'image';
        }

        return null;
    }

    /**
     * El catálogo para el editor (JSON, claves en snake_case como el resto de la API).
     *
     * @return array<string, mixed>
     */
    public static function toArray(): array
    {
        $sections = [];
        foreach (self::SECTIONS as $kind => $def) {
            $sections[] = [
                'id' => $kind,
                'type' => $def['type'],
                'label' => $def['label'],
                'description' => $def['description'],
                'icon' => $def['icon'],
                'repeatable' => (bool) ($def['repeatable'] ?? false),
                'fields' => $def['fields'] ?? [],
                'list' => $def['list'] ?? null,
                'linked' => $def['linked'] ?? [],
                'slots' => array_map(
                    fn ($key, $slot) => ['key' => $key, 'slot' => $slot['slot'], 'label' => $slot['label']],
                    array_keys(self::slots($kind)),
                    self::slots($kind),
                ),
                'texts' => array_map(
                    fn ($key, $text) => array_filter(['key' => $key, 'block' => $text['block'], 'label' => $text['label'], 'field' => $text['field'] ?? null], fn ($v) => $v !== null),
                    array_keys(self::textBlocks($kind)),
                    self::textBlocks($kind),
                ),
                'hidden_without' => $def['hidden_without'] ?? null,
            ];
        }

        return [
            'version' => self::VERSION,
            'reserved' => self::RESERVED,
            'event_groups' => self::EVENT_GROUPS,
            'colors' => array_map(
                fn ($key, $c) => ['key' => $key, 'token' => $c['token'], 'label' => $c['label'], 'help' => $c['help']],
                array_keys(self::COLORS),
                self::COLORS,
            ),
            'fonts' => array_map(
                fn ($key, $f) => ['key' => $key, 'role' => $f['role'], 'label' => $f['label'], 'help' => $f['help']],
                array_keys(self::FONTS),
                self::FONTS,
            ),
            'texts' => array_map(
                fn ($key, $t) => ['key' => $key, 'block' => $t['block'], 'label' => $t['label']],
                array_keys(self::TEXTS),
                self::TEXTS,
            ),
            'text_props' => array_map(
                fn ($key, $p) => ['key' => $key, 'prop' => $p['prop'], 'label' => $p['label']],
                array_keys(self::TEXT_PROPS),
                self::TEXT_PROPS,
            ),
            'text_size' => ['min' => self::TEXT_SIZE_MIN, 'max' => self::TEXT_SIZE_MAX],
            'common' => self::COMMON,
            'effects' => array_map(
                fn ($key, $e) => ['key' => $key, 'effect' => $e['effect'], 'label' => $e['label'], 'help' => $e['help']],
                array_keys(self::EFFECTS),
                self::EFFECTS,
            ),
            'page' => self::PAGE,
            'sheet_fields' => self::SHEET_FIELDS,
            'sections' => $sections,
            'no_image' => self::NO_IMAGE,
            'limits' => self::LIMITS,
        ];
    }
}
