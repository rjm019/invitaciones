"""Arma en eventos/ (fuera de git) la boda de ejemplo "Isabella & Mateo" con el tema `lacre`.

Es una invitación regular, no una muestra: sin `demo`, con panel y clave, y la confirmación,
las dedicatorias, la trivia y el álbum sí se guardan. Datos ficticios; los lugares y el
hospedaje son los mismos de la versión en encaje. Las fotos son libres (CC0, ver
CREDITOS.md).

    python3 deploy/bodas-ejemplo/armar.py

Cada corrida reescribe el diseño (invitacion.csv) y las fotos. La clave del panel y los
tokens de las invitaciones se generan al azar **solo la primera vez** (no se versionan) y
se imprimen; si el evento ya existe, se conservan los suyos y se vuelven a imprimir.
"""
import csv
import io
import os
import secrets
import shutil
import string
import sys
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
ALNUM = string.ascii_letters + string.digits


def write(path, header, rows):
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator='\r\n')
    w.writerow(header)
    w.writerows(rows)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8-sig', newline='') as f:
        f.write(buf.getvalue())
    os.replace(tmp, path)


def read(path):
    if not os.path.exists(path):
        return []
    with open(path, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def token():
    # 12 alfanuméricos, como InvitationStore::PATTERN.
    return ''.join(secrets.choice(ALNUM) for _ in range(12))


def panel_key():
    # Sin espacios ni caracteres que se confundan (como passwordService).
    alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
    return '-'.join(''.join(secrets.choice(alphabet) for _ in range(4)) for _ in range(3))


def install(slug, design, guests, media, credits='CREDITOS.md', dedications=None, extra_settings=None):
    d = os.path.join(ROOT, 'eventos', slug)
    os.makedirs(os.path.join(d, 'media'), exist_ok=True)
    rows = [list(i) if len(i) == 4 else [i[0], '', i[1], i[2]] for i in design]
    write(os.path.join(d, 'invitacion.csv'), ['seccion', 'elemento', 'campo', 'valor'], rows)

    # Ajustes: la clave del panel de antes se conserva (la del dueño); si no hay, una nueva.
    settings = {r['clave']: r['valor'] for r in read(os.path.join(d, 'ajustes.csv'))}
    settings.pop('demo', None)
    settings['publicado'] = 'SI'
    settings.setdefault('clave_panel', panel_key())
    for k, v in (extra_settings or {}).items():
        settings.setdefault(k, v)
    write(os.path.join(d, 'ajustes.csv'), ['clave', 'valor'], list(settings.items()))

    # Invitaciones: solo la primera vez (después las maneja el panel).
    invitations = read(os.path.join(d, 'invitaciones.csv'))
    if not invitations:
        now = datetime.now().strftime('%Y-%m-%d %H:%M')
        invitations = [
            {'id': str(i), 'token': token(), 'invitados': str(n), 'para': label, 'creada': now}
            for i, (label, n) in enumerate(guests, 1)
        ]
        write(os.path.join(d, 'invitaciones.csv'), ['id', 'token', 'invitados', 'para', 'creada'],
              [[r['id'], r['token'], r['invitados'], r['para'], r['creada']] for r in invitations])

    # Dedicatorias de ejemplo (opcional): solo si el archivo no existe; cada una va ligada
    # al id de un enlace (una por enlace) y la fecha es la de la instalación.
    path = os.path.join(d, 'dedicatorias.csv')
    if dedications and not os.path.exists(path):
        now = datetime.now().strftime('%Y-%m-%d %H:%M')
        by_id = {r['id']: r for r in invitations}
        write(path, ['invitacion', 'para', 'nombre', 'dedicatoria', 'fecha'],
              [[i, by_id[i]['para'], name, text, now] for i, name, text in dedications if i in by_id])

    # Sin `media` ni `credits`: el evento trae sus propias fotos y no se copian las de ejemplo.
    if media:
        src = os.path.join(HERE, media)
        for name in sorted(os.listdir(src)):
            shutil.copy2(os.path.join(src, name), os.path.join(d, 'media', name))
    if credits:
        shutil.copy2(os.path.join(HERE, credits), os.path.join(d, 'CREDITOS.md'))

    print('eventos/%s listo' % slug)
    print('  panel:  /panel/%s  clave: %s' % (slug, settings['clave_panel']))
    for r in invitations:
        print('  invitación: /i/%s  (%s, %s pases)' % (r['token'], r['para'], r['invitados']))


def trivia(questions):
    rows = []
    for n, (q, opts, ok) in enumerate(questions, 1):
        rows.append(('trivia', str(n), 'pregunta', q))
        for i, o in enumerate(opts, 1):
            rows.append(('trivia', str(n), 'opcion_%d' % i, o))
        rows.append(('trivia', str(n), 'correcta', str(ok)))
    return rows


LACRE = [
    ('evento', 'tipo', 'boda'),
    ('evento', 'tema', 'lacre'),
    ('evento', 'festejada', 'Isabella & Mateo'),
    ('evento', 'festejada_corto', 'Isabella & Mateo'),
    ('evento', 'pareja', 'Isabella & Mateo'),
    ('evento', 'monograma', 'I M'),
    ('evento', 'subtitulo', 'nos casamos'),
    ('evento', 'titulo', 'Isabella & Mateo · Nuestra boda'),
    ('evento', 'inicia', '2027-10-23 17:00'),
    ('evento', 'zona_horaria', 'America/Mexico_City'),
    ('evento', 'salon', 'Hacienda Santa Elena'),
    ('evento', 'salon_ciudad', 'San Miguel de Allende'),
    ('evento', 'salon_direccion', 'Camino a la Cañada 120'),
    ('evento', 'salon_maps', 'https://maps.google.com/?q=San+Miguel+de+Allende'),
    ('evento', 'rsvp_modo', 'token'),
    ('evento', 'rsvp_limite', '2027-09-25'),
    ('evento', 'musica_fuente', 'spotify'),
    ('evento', 'spotify', 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO'),
    ('evento', 'tarjeta_frase', 'Nuestra boda'),

    ('portada', 'visible', 'SI'),
    ('portada', 'titulo', 'Con todo el corazón'),
    ('portada', 'texto', 'Tenemos el honor de invitarles a celebrar nuestro matrimonio el día'),
    ('portada', 'boton', 'Toca para abrir'),
    ('portada', 'efectos', 'maquina_escribir sello_estampado caligrafia'),

    ('musica', 'visible', 'SI'),
    ('musica', 'titulo', 'Nuestra canción'),
    ('musica', 'efectos', 'aparecer pan_de_oro'),

    ('bendicion', 'visible', 'SI'),
    ('bendicion', 'texto', 'Con la bendición de Dios y el cariño de quienes nos enseñaron a amar, unimos nuestras vidas.'),
    ('bendicion', '1', 'rol', 'Papás de la novia'),
    ('bendicion', '1', 'nombres', 'Elena Carrillo de Ruiz\nJavier Ruiz Arriaga'),
    ('bendicion', '2', 'rol', 'Papás del novio'),
    ('bendicion', '2', 'nombres', 'Lucía Fernández de Montoya\nAndrés Montoya Lara'),
    ('bendicion', '3', 'rol', 'Padrinos de velación'),
    ('bendicion', '3', 'nombres', 'Marina Solís\nGabriel Ortega'),
    ('bendicion', '4', 'rol', 'Padrinos de anillos'),
    ('bendicion', '4', 'nombres', 'Daniela Ruiz Carrillo\nRodrigo Ibarra'),
    ('bendicion', '5', 'rol', 'Padrinos de lazo'),
    ('bendicion', '5', 'nombres', 'Teresa Lara\nManuel Montoya'),

    ('historia', 'visible', 'SI'),
    ('historia', 'titulo', 'Nuestra historia'),
    ('historia', 'texto', 'Nos conocimos entre los pasillos de una librería de Guanajuato, buscando el mismo libro de poemas. Él lo dejó en el estante; ella se lo llevó. Diez años, tres mudanzas y un perro después, seguimos discutiendo quién de los dos lo leyó primero. Ahora queremos escribir el capítulo más importante con ustedes cerca.'),
    ('historia', '1', 'anio', '2017'),
    ('historia', '1', 'titulo', 'El mismo libro'),
    ('historia', '1', 'texto', 'Una tarde de lluvia en Guanajuato y un poemario de segunda mano.'),
    ('historia', '1', 'foto', 'manos.webp'),
    ('historia', '2', 'anio', '2020'),
    ('historia', '2', 'titulo', 'Canelo llega a casa'),
    ('historia', '2', 'texto', 'Un cachorro de ojos tristes que hoy será el paje de los anillos.'),
    ('historia', '2', 'foto', 'bosque.webp'),
    ('historia', '3', 'anio', '2026'),
    ('historia', '3', 'titulo', 'La pregunta'),
    ('historia', '3', 'texto', 'Al atardecer, en el mirador de San Miguel. Ella dijo que sí antes de que él terminara.'),
    ('historia', '3', 'foto', 'pareja.webp'),

    # Capas de fotos: la página pasa por encima de ellas (profundidad); el texto, sobre un velo.
    ('capa', 'visible', 'SI'),
    ('capa', 'imagen', 'pareja.webp'),
    ('capa', 'titulo', 'Diez años después'),
    ('capa', 'texto', 'De Guanajuato a San Miguel de Allende, con el mismo libro en la maleta.'),
    ('capa', 'variante', 'media'),

    ('fecha', 'visible', 'SI'),
    ('fecha', 'titulo', 'Reserva la fecha'),

    ('ubicacion', 'visible', 'SI'),
    ('ubicacion', 'titulo', 'Dónde'),
    ('ubicacion', 'boton', 'Ver ubicación'),
    ('ubicacion', 'acomodo', 'lado a lado'),
    ('ubicacion', 'calendario', 'SI'),
    ('ubicacion', '1', 'tipo', 'ceremonia religiosa'),
    ('ubicacion', '1', 'etiqueta', 'Ceremonia'),
    ('ubicacion', '1', 'lugar', 'Parroquia de San Rafael'),
    ('ubicacion', '1', 'hora', '17:00'),
    ('ubicacion', '1', 'direccion', 'Calle del Cardo 8, Centro'),
    ('ubicacion', '1', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende+Centro'),
    ('ubicacion', '2', 'tipo', 'recepcion'),
    ('ubicacion', '2', 'etiqueta', 'Recepción'),
    ('ubicacion', '2', 'lugar', 'Hacienda Santa Elena'),
    ('ubicacion', '2', 'hora', '19:00'),
    ('ubicacion', '2', 'direccion', 'Camino a la Cañada 120, San Miguel de Allende'),
    ('ubicacion', '2', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende'),

    ('cuenta_regresiva', 'visible', 'SI'),
    ('cuenta_regresiva', 'titulo', 'Faltan'),
    ('cuenta_regresiva', 'texto', 'para decirnos que sí frente a ustedes'),

    ('itinerario', 'visible', 'SI'),
    ('itinerario', 'titulo', 'Itinerario'),
    ('itinerario', 'en_vivo', 'SI'),
    ('itinerario', '1', 'hora', '17:00'), ('itinerario', '1', 'actividad', 'Ceremonia religiosa'),
    ('itinerario', '2', 'hora', '18:15'), ('itinerario', '2', 'actividad', 'Traslado a la hacienda'),
    ('itinerario', '3', 'hora', '19:00'), ('itinerario', '3', 'actividad', 'Cóctel en el jardín'),
    ('itinerario', '4', 'hora', '20:30'), ('itinerario', '4', 'actividad', 'Cena'),
    ('itinerario', '5', 'hora', '22:00'), ('itinerario', '5', 'actividad', 'Primer baile'),
    ('itinerario', '6', 'hora', '23:30'), ('itinerario', '6', 'actividad', 'Corte del pastel'),
    ('itinerario', '7', 'hora', '2:00'), ('itinerario', '7', 'actividad', 'Tornaboda'),

    ('vestimenta', 'visible', 'SI'),
    ('vestimenta', 'titulo', 'Código de vestimenta'),
    ('vestimenta', 'subtitulo', 'Formal'),
    ('vestimenta', 'texto', 'Vestido largo o de cóctel para ellas; traje oscuro para ellos. La noche en la hacienda refresca: un chal o un saco no sobran.'),
    ('vestimenta', 'colores', '#4E5136 #A99C88 #6E1F2C #B08D57'),
    ('vestimenta', 'restricciones', 'El blanco y el marfil son para la novia\nTacón de aguja: el cóctel es en el jardín\nMezclilla y tenis'),
    ('vestimenta', '1', 'foto', 'dama.webp'), ('vestimenta', '1', 'pie', 'Largo, en tonos tierra'),
    ('vestimenta', '2', 'foto', 'retrato.webp'), ('vestimenta', '2', 'pie', 'Traje oscuro, sin corbata de moño'),
    ('vestimenta', '3', 'foto', 'novia-ramo.webp'), ('vestimenta', '3', 'pie', 'Flores y texturas naturales'),

    ('hospedaje', 'visible', 'SI'),
    ('hospedaje', 'titulo', 'Hospedaje'),
    ('hospedaje', 'subtitulo', 'Para que nadie maneje de regreso'),
    ('hospedaje', 'texto', 'Tres lugares cerca de la parroquia y de la hacienda; al llamar, menciona «Boda Isabella y Mateo».'),
    ('hospedaje', 'boton', 'Reservar'),
    ('hospedaje', '1', 'nombre', 'Casa de la Cañada'),
    ('hospedaje', '1', 'foto', 'hotel-vestibulo.webp'),
    ('hospedaje', '1', 'nota', 'A cinco minutos de la hacienda'),
    ('hospedaje', '1', 'direccion', 'Camino a la Cañada 98, San Miguel de Allende'),
    ('hospedaje', '1', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende'),
    ('hospedaje', '1', 'telefono', '+52 415 000 0101'),
    ('hospedaje', '2', 'nombre', 'Hotel Portal del Jardín'),
    ('hospedaje', '2', 'foto', 'hotel-cuarto.webp'),
    ('hospedaje', '2', 'nota', 'En el centro, junto a la parroquia'),
    ('hospedaje', '2', 'direccion', 'Jardín Principal 4, Centro'),
    ('hospedaje', '2', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende+Centro'),
    ('hospedaje', '2', 'telefono', '+52 415 000 0202'),
    ('hospedaje', '3', 'nombre', 'Posada del Cantador'),
    ('hospedaje', '3', 'foto', 'hotel-patio.webp'),
    ('hospedaje', '3', 'nota', 'A 10 minutos en auto'),
    ('hospedaje', '3', 'direccion', 'Calle del Cantador 15, San Miguel de Allende'),
    ('hospedaje', '3', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende'),
    ('hospedaje', '3', 'telefono', '+52 415 000 0303'),

    ('galeria', 'visible', 'SI'),
    ('galeria', 'titulo', 'Momentos'),
    ('galeria', 'subtitulo', 'Antes del sí'),
    ('galeria', '1', 'foto', 'pasillo.webp'), ('galeria', '1', 'pie', 'El pasillo de San Rafael'),
    ('galeria', '2', 'foto', 'manos.webp'), ('galeria', '2', 'pie', 'Siempre de la mano'),
    ('galeria', '3', 'foto', 'ramo.webp'), ('galeria', '3', 'pie', 'Las flores del jardín'),
    ('galeria', '4', 'foto', 'bosque.webp'), ('galeria', '4', 'pie', 'Una caminata en la Cañada'),
    ('galeria', '5', 'foto', 'anillos-manos.webp'), ('galeria', '5', 'pie', 'Los anillos'),

    ('mesa_regalos', 'visible', 'SI'),
    ('mesa_regalos', 'titulo', 'Mesa de regalos'),
    ('mesa_regalos', 'texto', 'Su presencia es el mejor regalo. Si desean tener un detalle con nosotros, les dejamos algunas opciones.'),
    ('mesa_regalos', 'boton', 'Ver mesa'),
    ('mesa_regalos', '1', 'tienda', 'liverpool'),
    ('mesa_regalos', '1', 'nota', 'Mesa de regalos de la boda'),
    ('mesa_regalos', '1', 'numero_evento', '51234567'),
    ('mesa_regalos', '1', 'enlace', 'https://mesaderegalos.liverpool.com.mx/'),
    ('mesa_regalos', '2', 'tienda', 'amazon'),
    ('mesa_regalos', '2', 'nota', 'Lista de bodas'),
    ('mesa_regalos', '2', 'numero_evento', '3IM7QZ2K9BODA'),
    ('mesa_regalos', '2', 'enlace', 'https://www.amazon.com.mx/wedding/home'),
    ('mesa_regalos', 'sobres_titulo', 'Transferencia'),
    ('mesa_regalos', 'sobres_texto', 'Si lo prefieren, también pueden hacernos una transferencia.'),
    ('mesa_regalos', 'banco', 'Banco Ejemplo'),
    ('mesa_regalos', 'cuenta', '123456789012345678'),
    ('mesa_regalos', 'titular', 'Isabella Ruiz Carrillo'),
    ('mesa_regalos', 'sobre_fisico', 'SI'),

    ('informacion', 'visible', 'SI'),
    ('informacion', 'titulo', 'Preguntas frecuentes'),
    ('informacion', '1', 'pregunta', '¿Habrá transporte entre la parroquia y la hacienda?'),
    ('informacion', '1', 'respuesta', 'Sí. Al terminar la ceremonia, dos camionetas saldrán del atrio a las 18:15 y harán viajes de regreso al centro desde la 1:00.'),
    ('informacion', '2', 'pregunta', '¿Hay estacionamiento?'),
    ('informacion', '2', 'respuesta', 'La hacienda tiene estacionamiento con valet sin costo. En el centro conviene dejar el auto en el estacionamiento de Calle del Cardo.'),
    ('informacion', '3', 'pregunta', '¿Pueden ir niños?'),
    ('informacion', '3', 'respuesta', 'Queremos que sea una noche para adultos; los únicos pequeños invitados son nuestros sobrinos de la familia cercana.'),
    ('informacion', '4', 'pregunta', '¿A qué hora conviene llegar a la parroquia?'),
    ('informacion', '4', 'respuesta', 'Quince minutos antes: la ceremonia empieza puntual a las 17:00.'),
    ('informacion', '5', 'pregunta', '¿Cómo es el clima en octubre?'),
    ('informacion', '5', 'respuesta', 'De día es templado y por la noche baja a unos 12 °C. Trae algo para cubrirte en el jardín.'),
    ('informacion', '6', 'pregunta', '¿Hasta cuándo puedo confirmar?'),
    ('informacion', '6', 'respuesta', 'Hasta el 25 de septiembre de 2027, desde tu invitación personal.'),

    ('trivia', 'visible', 'SI'),
    ('trivia', 'titulo', 'Cuánto nos conoces'),
    ('trivia', 'texto', 'Diez preguntas sobre nosotros y sobre esta invitación.'),
    ('trivia', 'boton', 'Empezar'),
] + trivia([
    ('¿Dónde se conocieron Isabella y Mateo?', ['En una librería de Guanajuato', 'En una boda de amigos', 'En la universidad'], 1),
    ('¿Qué libro buscaban los dos aquella tarde?', ['Una novela de misterio', 'Un poemario de segunda mano', 'Una guía de viaje'], 2),
    ('¿Cómo se llama su perro, el paje de los anillos?', ['Canelo', 'Firulais', 'Bruno'], 1),
    ('¿Dónde le pidió Mateo matrimonio a Isabella?', ['En la playa', 'En un restaurante', 'En el mirador de San Miguel'], 3),
    ('¿En qué parroquia es la ceremonia?', ['San Francisco', 'San Rafael', 'La Merced'], 2),
    ('¿A qué hora salen las camionetas a la hacienda?', ['17:00', '18:15', '20:30'], 2),
    ('¿Qué colores sugieren para vestir?', ['Pastel y blanco', 'Olivo, taupe, vino y oro', 'Negro y plata'], 2),
    ('¿Qué conviene evitar en los zapatos?', ['El tacón de aguja', 'Los zapatos cerrados', 'El color negro'], 1),
    ('¿Qué pasa al tocar «Agregar al calendario»?', ['Se confirma tu asistencia', 'La hora queda guardada en tu calendario', 'Suena la canción'], 2),
    ('¿Hasta cuándo puedes confirmar tu asistencia?', ['25 de septiembre de 2027', '23 de octubre de 2027', 'No hace falta'], 1),
]) + [
    ('confirmacion', 'visible', 'SI'),
    ('confirmacion', 'titulo', 'Confirma tu asistencia'),
    ('confirmacion', 'subtitulo', 'Nos ayudará mucho saber si nos acompañas'),

    ('capa-2', 'visible', 'SI'),
    ('capa-2', 'imagen', 'anillos-manos.webp'),
    ('capa-2', 'titulo', 'Te esperamos'),
    ('capa-2', 'texto', 'Sábado 23 de octubre de 2027 · San Miguel de Allende'),
    ('capa-2', 'variante', 'media'),
    ('capa-2', 'efectos', 'letterpress'),

    ('dedicatoria', 'visible', 'SI'),
    ('dedicatoria', 'titulo', 'Unas palabras para nosotros'),
    ('dedicatoria', 'texto', 'Un deseo, un recuerdo o un consejo. Lo leeremos juntos el día después.'),
    ('dedicatoria', 'muro', 'NO'),

    ('album', 'visible', 'SI'),
    ('album', 'titulo', 'Álbum de la boda'),
    ('album', 'texto', 'El día de la boda, sube hasta 2 fotos de la fiesta; nosotros elegimos las que se quedan.'),
    ('album', 'boton', 'Elegir fotos'),

    ('cierre', 'visible', 'SI'),
    ('cierre', 'titulo', 'Los esperamos'),
    ('cierre', 'texto', 'Gracias por ser parte de nuestra historia. Este día no sería el mismo sin ustedes.'),
]

# ---------------------------------------------------------------- Versión en encaje (salvia y marfil)
def _t(n, q, opts, ok):
    r = [('trivia', str(n), 'pregunta', q)]
    for i, o in enumerate(opts, 1):
        r.append(('trivia', str(n), 'opcion_%d' % i, o))
    r.append(('trivia', str(n), 'correcta', str(ok)))
    return r


_trivia = []
for _n, (_q, _o, _ok) in enumerate([
    ('¿Dónde se conocieron Isabella y Mateo?', ['En una librería de Guanajuato', 'En una boda de amigos', 'En el trabajo'], 2),
    ('¿Qué pidieron en su primera cita?', ['Pizza con piña', 'Chilaquiles y café', 'Sushi'], 2),
    ('¿Cuál es el postre favorito de Mateo?', ['Pay de limón', 'Tres leches', 'Flan napolitano', 'Helado de vainilla'], 1),
    ('¿Quién dijo "te quiero" primero?', ['Isabella', 'Mateo'], 2),
    ('¿Dónde ves el código de vestimenta en esta invitación?', ['En su propia sección, con retazos de tela de los colores sugeridos', 'Solo se avisa por WhatsApp', 'No hay código'], 1),
    ('¿Qué pasa al tocar «Agregar al calendario»?', ['Nada, es de adorno', 'Se guarda la hora del evento en tu calendario', 'Se confirma tu asistencia'], 2),
    ('¿Cuántas fotos puede subir cada invitado al álbum?', ['1', '2', '10', 'Las que quiera'], 2),
    ('¿Qué sección te avisa el clima del día de la boda?', ['La de hospedaje', 'La de clima', 'La de la mesa de regalos'], 2),
    ('¿Cómo se llama su perro, que será el paje de los anillos?', ['Canelo', 'Firulais', 'Max'], 1),
    ('¿Qué hace la sección «Itinerario» el día de la boda?', ['Marca «Ahora» y «Sigue» según la hora', 'Cambia la música', 'Se apaga'], 1),
], 1):
    _trivia += _t(_n, _q, _o, _ok)

ENCAJE = [
    ('evento', 'tipo', 'boda'),
    ('evento', 'tema', 'encaje'),
    ('evento', 'festejada', 'Isabella & Mateo'),
    ('evento', 'festejada_corto', 'Isabella & Mateo'),
    ('evento', 'pareja', 'Isabella & Mateo'),
    ('evento', 'subtitulo', 'nos casamos'),
    ('evento', 'titulo', 'Isabella & Mateo · Nuestra boda'),
    ('evento', 'inicia', '2027-10-23 17:00'),
    ('evento', 'zona_horaria', 'America/Mexico_City'),
    ('evento', 'salon', 'Hacienda Santa Elena'),
    ('evento', 'salon_ciudad', 'San Miguel de Allende'),
    ('evento', 'salon_direccion', 'Camino a la Cañada 120'),
    ('evento', 'salon_maps', 'https://maps.google.com/?q=San+Miguel+de+Allende'),
    ('evento', 'rsvp_modo', 'token'),
    ('evento', 'rsvp_limite', '2027-09-25'),
    ('evento', 'musica_fuente', 'spotify'),
    ('evento', 'spotify', 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO'),
    ('evento', 'tarjeta_frase', 'Nuestra boda'),
    ('portada', 'visible', 'SI'),
    ('portada', 'efectos', 'flotar polvo_luz'),
    # Una sola portada: el sobre del centro. Para volver al telón basta cambiar 'sobre-central' por 'telon'
    # (la imagen de abajo es el paisaje al óleo del telón).
    ('portada', 'variante', 'sobre-central'),
    ('portada', 'imagen', 'paisaje.webp'),
    ('portada', 'boton', 'Toca para abrir'),
    ('musica', 'visible', 'SI'),
    ('musica', 'efectos', 'aparecer satin_brillo'),
    ('musica', 'titulo', 'Nuestra canción'),
    ('bendicion', 'visible', 'SI'),
    ('bendicion', 'efectos', 'aparecer velo encaje_giratorio'),
    ('bendicion', 'color_fondo', 'papel'),
    ('bendicion', 'texto', 'Con la bendición de Dios y el amor de nuestras familias, te invitamos a celebrar el día más especial de nuestra vida.'),
    ('bendicion', '1', 'rol', 'Papás de la novia'),
    ('bendicion', '1', 'nombres', 'Elena Carrillo\nJavier Ruiz'),
    ('bendicion', '2', 'rol', 'Papás del novio'),
    ('bendicion', '2', 'nombres', 'Lucía Fernández\nAndrés Montoya'),
    ('bendicion', '3', 'rol', 'Padrinos de velación'),
    ('bendicion', '3', 'nombres', 'Marina Solís\nGabriel Ortega'),
    ('fecha', 'visible', 'SI'),
    ('fecha', 'efectos', 'aparecer perlas_destello bordado_aparece'),
    ('fecha', 'variante', 'calendario'),
    ('fecha', 'titulo', 'Save the date'),
    ('foto', 'visible', 'SI'),
    ('foto', 'efectos', 'aparecer encaje_ondulante respira'),
    ('foto', 'variante', 'camafeo'),
    ('foto', 'imagen', 'pareja.webp'),
    ('foto', 'titulo', 'I & M'),
    ('capa', 'visible', 'SI'),
    ('capa', 'variante', 'alta'),
    ('capa', 'imagen', 'oleo-capa.webp'),
    ('capa', 'titulo', 'Un paisaje para empezar'),
    ('galeria', 'visible', 'SI'),
    ('galeria', 'efectos', 'aparecer cascada foco_viaja'),
    ('galeria', 'variante', 'bastidor'),
    ('galeria', 'titulo', 'Nuestra historia'),
    ('galeria', '1', 'foto', 'pasillo.webp'),
    ('galeria', '2', 'foto', 'ramo.webp'),
    ('galeria', '3', 'foto', 'anillos-manos.webp'),
    ('galeria', '4', 'foto', 'manos.webp'),
    ('galeria', '5', 'foto', 'biblia.webp'),
    ('galeria', '6', 'foto', 'iglesia.webp'),
    ('frase', 'visible', 'SI'),
    ('frase', 'efectos', 'aparecer foco bordado_aparece'),
    ('frase', 'texto', 'Hoy comienza el capítulo más bonito de nuestra historia.'),
    ('ubicacion', 'visible', 'SI'),
    ('ubicacion', 'efectos', 'aparecer'),
    ('ubicacion', 'color_fondo', 'papel'),
    ('ubicacion', 'variante', 'grabado'),
    ('ubicacion', 'titulo', 'La ceremonia'),
    ('ubicacion', 'boton', 'Ver ubicación'),
    ('ubicacion', 'calendario', 'SI'),
    ('ubicacion', '1', 'tipo', 'ceremonia religiosa'),
    ('ubicacion', '1', 'lugar', 'Parroquia de San Rafael'),
    ('ubicacion', '1', 'hora', '17:00'),
    ('ubicacion', '1', 'direccion', 'Calle del Cardo 8, Centro'),
    ('ubicacion', '1', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende+Centro'),
    ('ubicacion-2', 'visible', 'SI'),
    ('ubicacion-2', 'efectos', 'aparecer encaje_dibujado'),
    ('ubicacion-2', 'color_fondo', 'panel'),
    ('ubicacion-2', 'variante', 'grabado'),
    ('ubicacion-2', 'titulo', 'La recepción'),
    ('ubicacion-2', 'boton', 'Ver ubicación'),
    ('ubicacion-2', 'calendario', 'SI'),
    ('ubicacion-2', '1', 'tipo', 'recepcion'),
    ('ubicacion-2', '1', 'lugar', 'Hacienda Santa Elena'),
    ('ubicacion-2', '1', 'hora', '19:00'),
    ('ubicacion-2', '1', 'direccion', 'Camino a la Cañada 120'),
    ('ubicacion-2', '1', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende'),
    ('itinerario', 'visible', 'SI'),
    ('itinerario', 'efectos', 'aparecer linea cascada satin_brillo'),
    ('itinerario', 'variante', 'grabado'),
    ('itinerario', 'en_vivo', 'SI'),
    ('itinerario', 'titulo', 'Itinerario'),
    ('itinerario', '1', 'hora', '17:00'), ('itinerario', '1', 'actividad', 'Ceremonia'), ('itinerario', '1', 'icono', 'church'),
    ('itinerario', '2', 'hora', '19:00'), ('itinerario', '2', 'actividad', 'Cóctel de bienvenida'), ('itinerario', '2', 'icono', 'champagne-glasses'),
    ('itinerario', '3', 'hora', '20:30'), ('itinerario', '3', 'actividad', 'Cena'), ('itinerario', '3', 'icono', 'utensils'),
    ('itinerario', '4', 'hora', '22:00'), ('itinerario', '4', 'actividad', 'Vals y pastel'), ('itinerario', '4', 'icono', 'cake-candles'),
    ('itinerario', '5', 'hora', '22:30'), ('itinerario', '5', 'actividad', 'Baile'), ('itinerario', '5', 'icono', 'music'),
    ('vestimenta', 'visible', 'SI'),
    ('vestimenta', 'efectos', 'aparecer cascada encaje_ondulante'),
    ('vestimenta', 'color_fondo', 'panel-alt'),
    ('vestimenta', 'variante', 'muestrario'),
    ('vestimenta', 'titulo', 'Código de vestimenta'),
    ('vestimenta', 'subtitulo', 'Formal'),
    ('vestimenta', 'texto', 'Te sugerimos tonos salvia, arena y terracota; el blanco es solo para la novia.'),
    ('vestimenta', 'colores', '#7C8967 #D9CBA8 #B9805F'),
    ('vestimenta', 'enlace', 'https://www.pinterest.com/'),
    ('vestimenta', 'boton', 'Ver ejemplos'),
    ('sin_ninos', 'visible', 'SI'),
    ('sin_ninos', 'efectos', 'aparecer polvo_luz'),
    ('sin_ninos', 'titulo', 'Una noche para adultos'),
    ('sin_ninos', 'subtitulo', 'Solo adultos'),
    ('sin_ninos', 'texto', 'Amamos a sus pequeños, pero este día es solo para adultos. Gracias por entenderlo.'),
    ('capa-2', 'visible', 'SI'),
    ('capa-2', 'variante', 'media'),
    ('capa-2', 'imagen', 'encaje-capa.webp'),
    ('clima', 'visible', 'SI'),
    ('clima', 'efectos', 'aparecer tul_respira'),
    ('clima', 'color_fondo', 'panel-alt'),
    ('clima', 'titulo', 'El clima del gran día'),
    ('hospedaje', 'visible', 'SI'),
    ('hospedaje', 'efectos', 'aparecer cascada cortinaje_mece'),
    ('hospedaje', 'color_fondo', 'papel'),
    ('hospedaje', 'titulo', 'Hospedaje'),
    ('hospedaje', 'subtitulo', 'Para que nadie maneje de regreso'),
    ('hospedaje', '1', 'nombre', 'Casa de la Cañada'),
    ('hospedaje', '1', 'foto', 'hotel-vestibulo.webp'),
    ('hospedaje', '1', 'nota', 'A cinco minutos de la hacienda'),
    ('hospedaje', '1', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende'),
    ('hospedaje', '2', 'nombre', 'Hotel Portal del Jardín'),
    ('hospedaje', '2', 'foto', 'hotel-cuarto.webp'),
    ('hospedaje', '2', 'nota', 'En el centro, junto a la parroquia'),
    ('hospedaje', '2', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende+Centro'),
    ('hospedaje', '3', 'nombre', 'Posada del Cantador'),
    ('hospedaje', '3', 'foto', 'hotel-patio.webp'),
    ('hospedaje', '3', 'nota', 'A 10 minutos en auto'),
    ('hospedaje', '3', 'maps', 'https://maps.google.com/?q=San+Miguel+de+Allende'),
    ('lluvia_sobres', 'visible', 'SI'),
    ('lluvia_sobres', 'efectos', 'aparecer petalos'),
    ('lluvia_sobres', 'titulo', 'Lluvia de sobres'),
    ('lluvia_sobres', 'texto', 'Si prefieres, puedes darnos tu regalo en un sobre o por transferencia.'),
    ('lluvia_sobres', 'banco', 'Banco Ejemplo'),
    ('lluvia_sobres', 'cuenta', '123456789012345678'),
    ('lluvia_sobres', 'titular', 'Isabella Ruiz Carrillo'),
    ('lluvia_sobres', 'sobre_fisico', 'SI'),
    ('mesa_regalos', 'visible', 'SI'),
    ('mesa_regalos', 'efectos', 'aparecer cascada perlas_destello'),
    ('mesa_regalos', 'variante', 'etiqueta'),
    ('mesa_regalos', 'texto', 'Tu presencia es nuestro mejor regalo; si quieres consentirnos, aquí hay algunas ideas.'),
    ('mesa_regalos', '1', 'tienda', 'liverpool'),
    ('mesa_regalos', '1', 'numero_evento', '51234567'),
    ('mesa_regalos', '1', 'enlace', 'https://www.liverpool.com.mx/'),
    ('mesa_regalos', '2', 'tienda', 'amazon'),
    ('mesa_regalos', '2', 'nota', 'Lista de deseos'),
    ('mesa_regalos', '2', 'enlace', 'https://www.amazon.com.mx/'),
    ('mesa_regalos', '3', 'tienda', 'palacio'),
    ('mesa_regalos', '3', 'numero_evento', '70123456'),
    ('mesa_regalos', '3', 'enlace', 'https://www.elpalaciodehierro.com/'),
    ('playlist', 'visible', 'SI'),
    ('playlist', 'efectos', 'aparecer foco'),
    ('playlist', 'color_fondo', 'papel'),
    ('playlist', 'titulo', 'La playlist de la boda'),
    ('playlist', 'texto', 'Guárdala y llega cantando.'),
    ('playlist', 'variante', 'lista'),
    ('cuenta_regresiva', 'visible', 'SI'),
    ('cuenta_regresiva', 'efectos', 'aparecer cascada perlas_cuelgan'),
    ('cuenta_regresiva', 'variante', 'corazon'),
    ('cuenta_regresiva', 'titulo', 'Faltan'),
    ('cuenta_regresiva', 'texto', 'El gran día está cada vez más cerca.'),
    ('galeria-2', 'visible', 'SI'),
    ('galeria-2', 'efectos', 'aparecer'),
    ('galeria-2', 'color_fondo', 'papel'),
    ('galeria-2', 'variante', 'carrusel'),
    ('galeria-2', 'titulo', 'Un paseo por el jardín'),
    ('galeria-2', '1', 'foto', 'bosque.webp'),
    ('galeria-2', '2', 'foto', 'desierto.webp'),
    ('galeria-2', '3', 'foto', 'hacienda.webp'),
    ('galeria-2', '4', 'foto', 'abrazo.webp'),
    ('video', 'visible', 'SI'),
    ('video', 'efectos', 'aparecer foco'),
    ('video', 'variante', 'encaje'),
    ('video', 'titulo', 'Nuestro video'),
    ('video', 'texto', 'Un adelanto de lo que viene.'),
    ('video', 'fuente', 'youtube'),
    ('video', 'enlace', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'),
    ('video', 'poster', 'pasillo.webp'),
    ('publicacion', 'visible', 'SI'),
    ('publicacion', 'efectos', 'aparecer respira'),
    ('publicacion', 'color_fondo', 'papel'),
    ('publicacion', 'variante', 'encaje'),
    ('publicacion', 'titulo', 'Síguenos'),
    ('publicacion', 'texto', 'Etiqueta tus fotos con #IsabellaYMateo.'),
    ('publicacion', 'red', 'instagram'),
    ('publicacion', 'enlace', 'https://www.instagram.com/p/DemoIsabellaMateo/'),
    ('publicacion', 'poster', 'ramo.webp'),
    ('trivia', 'visible', 'SI'),
    ('trivia', 'efectos', 'aparecer encaje_ondulante'),
    ('trivia', 'variante', 'tarjetas'),
    ('trivia', 'titulo', 'Trivia de los novios'),
    ('trivia', 'texto', '¿Qué tanto conoces a Isabella y Mateo? De paso, descubre todo lo que tiene tu invitación.'),
    ('trivia', 'boton', 'Empezar'),
] + _trivia + [
    ('album', 'visible', 'SI'),
    ('album', 'efectos', 'aparecer'),
    ('album', 'color_fondo', 'panel'),
    ('album', 'titulo', 'Álbum de los invitados'),
    ('album', 'texto', 'Desde el día de la boda, sube hasta 2 fotos de la fiesta; nosotros elegimos las que se quedan.'),
    ('album', 'boton', 'Elegir fotos'),
    ('album', '1', 'foto', 'desierto.webp'),
    ('album', '2', 'foto', 'hacienda.webp'),
    ('album', '3', 'foto', 'abrazo.webp'),
    ('album', '4', 'foto', 'dama.webp'),
    ('album', '5', 'foto', 'novia-ramo.webp'),
    ('album', '6', 'foto', 'manos.webp'),
    ('confirmacion', 'visible', 'SI'),
    ('confirmacion', 'efectos', 'aparecer respira petalos'),
    ('confirmacion', 'subtitulo', '¡Agradecemos que confirmes tu asistencia!'),
    ('dedicatoria', 'visible', 'SI'),
    ('dedicatoria', 'efectos', 'aparecer bordado_aparece polvo_luz'),
    ('dedicatoria', 'titulo', 'Unas palabras para nosotros'),
    ('dedicatoria', 'texto', 'Escríbenos un deseo, un recuerdo o un consejo. Lo guardaremos para siempre.'),
    ('capa-3', 'visible', 'SI'),
    ('capa-3', 'variante', 'media'),
    ('capa-3', 'imagen', 'terciopelo.webp'),
    ('cierre', 'visible', 'SI'),
    ('cierre', 'efectos', 'aparecer petalos polvo_luz'),
    ('cierre', 'variante', 'bordado'),
    ('cierre', 'titulo', '¡Te esperamos!'),
    ('cierre', 'texto', 'Este día no sería lo mismo sin ti.'),
]

# ---------------------------------------------------------------- Versión mexicana (tema `fiesta`)
# Sin `variante` donde el tema ya la pone por defecto (portada, música, bendición, fecha, cuenta
# regresiva, foto y frase); fondos alternados con los colores del tema, sin dos seguidas iguales.
FIESTA = [
    ('evento', 'tipo', 'boda'),
    ('evento', 'tema', 'fiesta'),
    ('evento', 'festejada', 'Mariana & Diego'),
    ('evento', 'festejada_corto', 'Mariana & Diego'),
    ('evento', 'pareja', 'Mariana & Diego'),
    ('evento', 'monograma', 'M D'),
    ('evento', 'subtitulo', 'para toda la vida'),
    ('evento', 'titulo', 'Mariana & Diego · Nuestra boda'),
    ('evento', 'inicia', '2027-11-13 16:00'),
    ('evento', 'zona_horaria', 'America/Mexico_City'),
    ('evento', 'salon', 'Hacienda Los Cántaros'),
    ('evento', 'salon_ciudad', 'Guanajuato, Gto.'),
    ('evento', 'salon_direccion', 'Camino Real a Marfil 45'),
    ('evento', 'salon_maps', 'https://maps.google.com/?q=Guanajuato+Gto'),
    ('evento', 'rsvp_modo', 'token'),
    ('evento', 'rsvp_limite', '2027-10-15'),
    ('evento', 'rsvp_pedir_cancion', 'SI'),
    ('evento', 'rsvp_pedir_mensaje', 'SI'),
    ('evento', 'musica_fuente', 'spotify'),
    ('evento', 'spotify', 'https://open.spotify.com/track/6SeodOpA6CpoTwAkG73fwz'),
    ('evento', 'tarjeta_frase', 'Nuestra boda'),
    ('evento', 'tarjeta_texto', 'Para toda la vida'),

    ('portada', 'visible', 'SI'),
    ('portada', 'titulo', 'Nos casamos'),
    ('portada', 'texto', 'Con el corazón contento los invitamos a celebrar nuestra boda el día'),
    ('portada', 'boton', 'Toca para abrir'),

    ('musica', 'visible', 'SI'),
    ('musica', 'titulo', 'Nuestra canción'),
    ('musica', 'color_fondo', 'rosa'),

    ('bendicion', 'visible', 'SI'),
    ('bendicion', 'color_fondo', 'paper'),
    ('bendicion', 'texto', 'Con la bendición de Dios y el cariño de nuestras familias, unimos nuestras vidas.'),
    ('bendicion', '1', 'rol', 'Papás de la novia'),
    ('bendicion', '1', 'nombres', 'Rosa Ibarra de Robles\nHéctor Robles Medina'),
    ('bendicion', '2', 'rol', 'Papás del novio'),
    ('bendicion', '2', 'nombres', 'Carmen Luna de Serrano\nRaúl Serrano Vega'),
    ('bendicion', '3', 'rol', 'Padrinos de velación'),
    ('bendicion', '3', 'nombres', 'Lupita Navarro\nOsvaldo Cárdenas'),
    ('bendicion', '4', 'rol', 'Padrinos de anillos'),
    ('bendicion', '4', 'nombres', 'Paulina Robles Ibarra\nIván Serrano Luna'),
    ('bendicion', '5', 'rol', 'Padrinos de lazo'),
    ('bendicion', '5', 'nombres', 'Esperanza Vega\nTomás Medina'),

    ('fecha', 'visible', 'SI'),
    ('fecha', 'color_fondo', 'talavera'),
    ('fecha', 'titulo', 'Guarda la fecha'),

    ('cuenta_regresiva', 'visible', 'SI'),
    ('cuenta_regresiva', 'color_fondo', 'rosa'),
    ('cuenta_regresiva', 'titulo', 'Faltan'),
    ('cuenta_regresiva', 'texto', 'para la fiesta más bonita'),

    ('foto', 'visible', 'SI'),
    ('foto', 'color_fondo', 'paper'),
    ('foto', 'imagen', 'pareja.webp'),
    ('foto', 'titulo', 'M & D'),

    ('frase', 'visible', 'SI'),
    ('frase', 'color_fondo', 'nopal'),
    ('frase', 'texto', 'Amor eterno'),

    ('ubicacion', 'visible', 'SI'),
    ('ubicacion', 'variante', 'placa'),
    ('ubicacion', 'color_fondo', 'paper'),
    ('ubicacion', 'titulo', 'Dónde'),
    ('ubicacion', 'boton', 'Ver ubicación'),
    ('ubicacion', 'calendario', 'SI'),
    ('ubicacion', '1', 'tipo', 'ceremonia religiosa'),
    ('ubicacion', '1', 'etiqueta', 'Ceremonia'),
    ('ubicacion', '1', 'lugar', 'Templo de San Roque del Cerro'),
    ('ubicacion', '1', 'hora', '16:00'),
    ('ubicacion', '1', 'direccion', 'Plaza de San Roque 3, Centro, Guanajuato, Gto.'),
    ('ubicacion', '1', 'maps', 'https://maps.google.com/?q=Guanajuato+Gto'),
    ('ubicacion', '2', 'tipo', 'recepcion'),
    ('ubicacion', '2', 'etiqueta', 'Recepción'),
    ('ubicacion', '2', 'lugar', 'Hacienda Los Cántaros'),
    ('ubicacion', '2', 'hora', '18:30'),
    ('ubicacion', '2', 'direccion', 'Camino Real a Marfil 45, Guanajuato, Gto.'),
    ('ubicacion', '2', 'maps', 'https://maps.google.com/?q=Guanajuato+Gto'),

    ('itinerario', 'visible', 'SI'),
    ('itinerario', 'variante', 'tendedero'),
    ('itinerario', 'color_fondo', 'talavera'),
    ('itinerario', 'titulo', 'Itinerario'),
    ('itinerario', 'en_vivo', 'SI'),
    ('itinerario', '1', 'hora', '16:00'), ('itinerario', '1', 'actividad', 'Ceremonia'),
    ('itinerario', '2', 'hora', '17:15'), ('itinerario', '2', 'actividad', 'Callejoneada con estudiantina'),
    ('itinerario', '3', 'hora', '18:30'), ('itinerario', '3', 'actividad', 'Coctel con mezcal'),
    ('itinerario', '4', 'hora', '20:00'), ('itinerario', '4', 'actividad', 'Banquete'),
    ('itinerario', '5', 'hora', '21:30'), ('itinerario', '5', 'actividad', 'Primer baile'),
    ('itinerario', '6', 'hora', '22:15'), ('itinerario', '6', 'actividad', 'Mariachi'),
    ('itinerario', '7', 'hora', '0:30'), ('itinerario', '7', 'actividad', 'Tornafiesta con esquites'),

    ('vestimenta', 'visible', 'SI'),
    ('vestimenta', 'variante', 'sarape'),
    ('vestimenta', 'color_fondo', 'paper'),
    ('vestimenta', 'titulo', 'Código de vestimenta'),
    ('vestimenta', 'subtitulo', 'Formal de colores vivos'),
    ('vestimenta', 'texto', 'Es una fiesta: vístete de gala y atrévete con el color. La callejoneada es en empedrado, así que los zapatos cómodos son bienvenidos.'),
    ('vestimenta', 'colores', '#E0348A #F08A1C #F4C430 #2AA7A0 #1F4FA3'),
    ('vestimenta', 'restricciones', 'Evita el blanco\nTacón de aguja: el empedrado no perdona'),
    ('vestimenta', '1', 'foto', 'dama.webp'), ('vestimenta', '1', 'pie', 'Vestido largo en rosa o turquesa'),
    ('vestimenta', '2', 'foto', 'retrato.webp'), ('vestimenta', '2', 'pie', 'Traje oscuro con un toque de color'),
    ('vestimenta', '3', 'foto', 'novia-ramo.webp'), ('vestimenta', '3', 'pie', 'Flores y colores de fiesta'),

    ('galeria', 'visible', 'SI'),
    ('galeria', 'variante', 'collage'),
    ('galeria', 'color_fondo', 'rosa'),
    ('galeria', 'titulo', 'Momentos'),
    ('galeria', 'subtitulo', 'Antes del sí'),
    ('galeria', '1', 'foto', 'pasillo.webp'), ('galeria', '1', 'pie', 'El camino al templo'),
    ('galeria', '2', 'foto', 'manos.webp'), ('galeria', '2', 'pie', 'De la mano'),
    ('galeria', '3', 'foto', 'ramo.webp'), ('galeria', '3', 'pie', 'Flores para la ocasión'),
    ('galeria', '4', 'foto', 'bosque.webp'), ('galeria', '4', 'pie', 'Una caminata por el cerro'),
    ('galeria', '5', 'foto', 'anillos-manos.webp'), ('galeria', '5', 'pie', 'Los anillos'),

    ('hospedaje', 'visible', 'SI'),
    ('hospedaje', 'variante', 'azulejo'),
    ('hospedaje', 'color_fondo', 'paper'),
    ('hospedaje', 'titulo', 'Hospedaje'),
    ('hospedaje', 'subtitulo', 'Para que nadie maneje de regreso'),
    ('hospedaje', 'texto', 'Tres lugares cerca del templo y de la hacienda; al llamar, menciona «Boda Mariana y Diego».'),
    ('hospedaje', 'boton', 'Reservar'),
    ('hospedaje', '1', 'nombre', 'Hotel Posada del Cerro'),
    ('hospedaje', '1', 'foto', 'hotel-vestibulo.webp'),
    ('hospedaje', '1', 'nota', 'A cinco minutos del templo'),
    ('hospedaje', '1', 'direccion', 'Subida de San Roque 12, Centro, Guanajuato, Gto.'),
    ('hospedaje', '1', 'maps', 'https://maps.google.com/?q=Guanajuato+Gto'),
    ('hospedaje', '1', 'telefono', '+52 473 000 0101'),
    ('hospedaje', '2', 'nombre', 'Casa del Callejón'),
    ('hospedaje', '2', 'foto', 'hotel-cuarto.webp'),
    ('hospedaje', '2', 'nota', 'En el centro, junto a la plaza'),
    ('hospedaje', '2', 'direccion', 'Callejón del Beso 7, Centro, Guanajuato, Gto.'),
    ('hospedaje', '2', 'maps', 'https://maps.google.com/?q=Guanajuato+Gto'),
    ('hospedaje', '2', 'telefono', '+52 473 000 0202'),
    ('hospedaje', '3', 'nombre', 'Hotel Patio Los Cántaros'),
    ('hospedaje', '3', 'foto', 'hotel-patio.webp'),
    ('hospedaje', '3', 'nota', 'A un lado de la hacienda'),
    ('hospedaje', '3', 'direccion', 'Camino Real a Marfil 51, Guanajuato, Gto.'),
    ('hospedaje', '3', 'maps', 'https://maps.google.com/?q=Guanajuato+Gto'),
    ('hospedaje', '3', 'telefono', '+52 473 000 0303'),

    ('mesa_regalos', 'visible', 'SI'),
    ('mesa_regalos', 'variante', 'pinata'),
    ('mesa_regalos', 'color_fondo', 'nopal'),
    ('mesa_regalos', 'titulo', 'Mesa de regalos'),
    ('mesa_regalos', 'texto', 'Su presencia es el mejor regalo. Si desean tener un detalle con nosotros, les dejamos algunas opciones.'),
    ('mesa_regalos', 'boton', 'Ver mesa'),
    ('mesa_regalos', '1', 'tienda', 'liverpool'),
    ('mesa_regalos', '1', 'nota', 'Mesa de regalos de la boda'),
    ('mesa_regalos', '1', 'numero_evento', '51234567'),
    ('mesa_regalos', '1', 'enlace', 'https://mesaderegalos.liverpool.com.mx/'),
    ('mesa_regalos', '2', 'tienda', 'amazon'),
    ('mesa_regalos', '2', 'nota', 'Lista de bodas'),
    ('mesa_regalos', '2', 'numero_evento', '3MD7QZ2K9BODA'),
    ('mesa_regalos', '2', 'enlace', 'https://www.amazon.com.mx/wedding/home'),
    ('mesa_regalos', 'sobres_titulo', 'Lluvia de sobres'),
    ('mesa_regalos', 'sobres_texto', 'Si lo prefieren, también pueden hacernos una transferencia. Datos de ejemplo.'),
    ('mesa_regalos', 'banco', 'Banco Ejemplo'),
    ('mesa_regalos', 'cuenta', '123456789012345678'),
    ('mesa_regalos', 'titular', 'Mariana Robles Ibarra'),
    ('mesa_regalos', 'sobre_fisico', 'SI'),

    ('confirmacion', 'visible', 'SI'),
    ('confirmacion', 'variante', 'carpeta'),
    ('confirmacion', 'color_fondo', 'paper'),
    ('confirmacion', 'titulo', 'Confirma tu asistencia'),
    ('confirmacion', 'subtitulo', 'Nos ayudará mucho saber si nos acompañas'),

    ('dedicatoria', 'visible', 'SI'),
    ('dedicatoria', 'variante', 'exvoto'),
    ('dedicatoria', 'color_fondo', 'rosa'),
    ('dedicatoria', 'titulo', 'Unas palabras para nosotros'),
    ('dedicatoria', 'texto', 'Un deseo, un recuerdo o un consejo. Lo leeremos juntos el día después.'),
    ('dedicatoria', 'muro', 'NO'),

    ('cierre', 'visible', 'SI'),
    ('cierre', 'variante', 'serenata'),
    ('cierre', 'color_fondo', 'talavera'),
    ('cierre', 'titulo', '¡Los esperamos con el corazón contento!'),
    ('cierre', 'texto', 'Mariana & Diego'),
]

ARRULLO = [
    ('evento', 'tipo', 'baby_shower'),
    ('evento', 'tema', 'arrullo'),
    ('evento', 'festejada', 'Emilia'),
    ('evento', 'festejada_corto', 'Emilia'),
    ('evento', 'subtitulo', 'baby shower'),
    ('evento', 'titulo', 'Baby shower de Emilia'),
    ('evento', 'inicia', '2027-02-20 16:00'),
    ('evento', 'zona_horaria', 'America/Mexico_City'),
    ('evento', 'salon', 'Jardín Las Palomas'),
    ('evento', 'salon_ciudad', 'Querétaro, Qro.'),
    ('evento', 'salon_direccion', 'Calle de los Jazmines 12'),
    ('evento', 'salon_maps', 'https://maps.google.com/?q=Queretaro'),
    ('evento', 'rsvp_modo', 'token'),
    ('evento', 'rsvp_limite', '2027-02-10'),
    ('evento', 'rsvp_pedir_mensaje', 'SI'),
    ('evento', 'tarjeta_frase', 'Baby shower de Emilia'),
    ('evento', 'tarjeta_texto', 'Sábado 20 de febrero'),

    ('portada', 'visible', 'SI'),
    ('portada', 'titulo', 'Baby shower'),
    ('portada', 'texto', 'Una nueva vida llena de amor está por llegar'),
    ('portada', 'boton', 'Toca el moño'),

    ('evento', 'musica_fuente', 'archivo'),
    ('evento', 'musica_audio', 'cancion-de-cuna.mp3'),

    ('musica', 'visible', 'SI'),
    ('musica', 'titulo', 'Una canción de cuna'),
    ('musica', 'texto', 'Para esperar a Emilia'),

    ('bendicion', 'visible', 'SI'),
    ('bendicion', 'texto', 'Con la bendición de Dios y el cariño de nuestras familias, esperamos a nuestra bebé.'),
    ('bendicion', '1', 'rol', 'Sus papás'),
    ('bendicion', '1', 'nombres', 'Sofía\nAndrés'),
    ('bendicion', '2', 'rol', 'Sus abuelos'),
    ('bendicion', '2', 'nombres', 'Rosa y Carlos\nMargarita y Jorge'),
    ('bendicion', '3', 'rol', 'Sus padrinos'),
    ('bendicion', '3', 'nombres', 'Lupita Navarro\nJorge Vega'),

    ('frase', 'visible', 'SI'),
    ('frase', 'texto', 'Pequeños pasos, grandes sueños,\nun mundo entero de amor\npara ti, Emilia.\n— Sofía y Andrés'),

    ('fecha', 'visible', 'SI'),
    ('fecha', 'titulo', 'Guarda la fecha'),

    ('cuenta_regresiva', 'visible', 'SI'),
    ('cuenta_regresiva', 'titulo', 'Faltan'),
    ('cuenta_regresiva', 'texto', 'para el baby shower de Emilia'),

    ('foto', 'visible', 'SI'),
    ('foto', 'imagen', 'corazon.webp'),
    ('foto', 'titulo', 'Emilia'),
    ('foto', 'texto', 'Muy pronto estará con nosotros'),

    ('ubicacion', 'visible', 'SI'),
    ('ubicacion', 'titulo', 'Dónde'),
    ('ubicacion', 'boton', 'Ver ubicación'),
    ('ubicacion', 'calendario', 'SI'),
    ('ubicacion', '1', 'tipo', 'recepcion'),
    ('ubicacion', '1', 'etiqueta', 'Recepción'),
    ('ubicacion', '1', 'lugar', 'Jardín Las Palomas'),
    ('ubicacion', '1', 'hora', '16:00'),
    ('ubicacion', '1', 'direccion', 'Calle de los Jazmines 12, Querétaro, Qro.'),
    ('ubicacion', '1', 'maps', 'https://maps.google.com/?q=Queretaro'),

    ('itinerario', 'visible', 'SI'),
    ('itinerario', 'titulo', 'Programa'),
    ('itinerario', 'en_vivo', 'SI'),
    ('itinerario', '1', 'hora', '16:00'), ('itinerario', '1', 'actividad', 'Bienvenida'),
    ('itinerario', '2', 'hora', '16:45'), ('itinerario', '2', 'actividad', 'Juegos y concursos'),
    ('itinerario', '3', 'hora', '17:30'), ('itinerario', '3', 'actividad', 'Merienda'),
    ('itinerario', '4', 'hora', '18:30'), ('itinerario', '4', 'actividad', 'Pastel y brindis'),
    ('itinerario', '5', 'hora', '19:15'), ('itinerario', '5', 'actividad', 'Apertura de regalos'),
    ('itinerario', '6', 'hora', '20:00'), ('itinerario', '6', 'actividad', 'Despedida'),

    ('galeria', 'visible', 'SI'),
    ('galeria', 'titulo', 'Su espera'),
    ('galeria', 'subtitulo', 'Antes de llegar'),
    ('galeria', '1', 'foto', 'piecitos.webp'), ('galeria', '1', 'pie', 'Sus piecitos'),
    ('galeria', '2', 'foto', 'manita.webp'), ('galeria', '2', 'pie', 'Su manita'),
    ('galeria', '3', 'foto', 'zapatitos.webp'), ('galeria', '3', 'pie', 'Sus primeros zapatitos'),
    ('galeria', '4', 'foto', 'pancita.webp'), ('galeria', '4', 'pie', 'La pancita de mamá'),
    ('galeria', '5', 'foto', 'pies-en-manos.webp'), ('galeria', '5', 'pie', 'En las manos de mamá'),
    ('galeria', '6', 'foto', 'pancita-rayas.webp'), ('galeria', '6', 'pie', 'Cada día más cerca'),

    ('capa', 'visible', 'SI'),
    ('capa', 'variante', 'media'),
    ('capa', 'imagen', 'manita.webp'),
    ('capa', 'sin_oscurecer', 'SI'),
    ('capa', 'titulo', 'Una tarde para esperarla'),
    ('capa', 'texto', 'Con juegos, dulces y mucho cariño.'),

    ('vestimenta', 'visible', 'SI'),
    ('vestimenta', 'titulo', 'Código de vestimenta'),
    ('vestimenta', 'subtitulo', 'Cómodo y de colores suaves'),
    ('vestimenta', 'texto', 'Es una tarde en el jardín: vístete cómodo y alegre. Los tonos pastel son bienvenidos.'),
    ('vestimenta', 'colores', '#F3D3D8 #DFE8D9 #F5E3AD #C3DBE8 #F4CDB8'),
    ('vestimenta', 'restricciones', 'Blanco total\nNegro total'),

    ('mesa_regalos', 'visible', 'SI'),
    ('mesa_regalos', 'titulo', 'Mesa de regalos'),
    ('mesa_regalos', 'texto', 'Su presencia es el mejor regalo. Si desean tener un detalle con nosotros, les dejamos algunas opciones.'),
    ('mesa_regalos', 'boton', 'Ver mesa'),
    ('mesa_regalos', '1', 'tienda', 'liverpool'),
    ('mesa_regalos', '1', 'nota', 'Mesa de regalos del baby shower'),
    ('mesa_regalos', '1', 'numero_evento', '51234567'),
    ('mesa_regalos', '1', 'enlace', 'https://mesaderegalos.liverpool.com.mx/'),
    ('mesa_regalos', '2', 'tienda', 'amazon'),
    ('mesa_regalos', '2', 'nota', 'Lista de deseos de Emilia'),
    ('mesa_regalos', '2', 'numero_evento', '3EM1L1A7Q2K9'),
    ('mesa_regalos', '2', 'enlace', 'https://www.amazon.com.mx/'),
    ('mesa_regalos', '3', 'tienda', 'otra'),
    ('mesa_regalos', '3', 'nombre', 'Tienda del Bebé'),
    ('mesa_regalos', '3', 'nota', 'Lluvia de pañales: etapas 1 y 2'),
    ('mesa_regalos', '3', 'numero_evento', '998877'),
    ('mesa_regalos', 'sobres_titulo', 'Lluvia de sobres'),
    ('mesa_regalos', 'sobres_texto', 'Si lo prefieren, también pueden hacernos una transferencia. Datos de ejemplo.'),
    ('mesa_regalos', 'banco', 'Banco Ejemplo'),
    ('mesa_regalos', 'cuenta', '123456789012345678'),
    ('mesa_regalos', 'titular', 'Sofía Ramírez Cuevas'),
    ('mesa_regalos', 'sobre_fisico', 'SI'),

    ('trivia', 'visible', 'SI'),
    ('trivia', 'titulo', 'Juegos del baby shower'),
    ('trivia', 'texto', 'Contesta y gana un premio'),
    ('trivia', 'boton', 'Empezar'),
] + trivia([
    ('¿Cuánto pesó Sofía al nacer?', ['2.8 kg', '3.1 kg', '3.5 kg', '4 kg'], 2),
    ('¿Dónde se conocieron Sofía y Andrés?', ['En la universidad', 'En una boda', 'En el trabajo'], 1),
    ('¿Cuál es el antojo favorito de Sofía en el embarazo?', ['Mangos con chile', 'Helado de vainilla', 'Pan dulce'], 1),
    ('¿Cuál será el color del cuarto de Emilia?', ['Rosa pálido y crema', 'Azul rey', 'Verde bosque'], 1),
    ('¿Quién cantará la primera canción de cuna?', ['Andrés', 'Sofía', 'La abuela Rosa'], 2),
]) + [
    ('capa-2', 'visible', 'SI'),
    ('capa-2', 'variante', 'media'),
    ('capa-2', 'imagen', 'pies-en-manos.webp'),
    ('capa-2', 'sin_oscurecer', 'SI'),
    ('capa-2', 'titulo', 'Gracias por acompañarnos'),
    ('capa-2', 'texto', 'Sábado 20 de febrero de 2027 · Querétaro'),

    ('dedicatoria', 'visible', 'SI'),
    ('dedicatoria', 'titulo', 'Deseos para Emilia'),
    ('dedicatoria', 'texto', 'Un deseo, un consejo o un recuerdo para la bebé.'),
    ('dedicatoria', 'muro', 'SI'),

    ('confirmacion', 'visible', 'SI'),
    ('confirmacion', 'titulo', 'Confirma tu asistencia'),
    ('confirmacion', 'subtitulo', 'Nos ayudará mucho saber si nos acompañas'),

    ('cierre', 'visible', 'SI'),
    ('cierre', 'titulo', '¡Te esperamos!'),
    ('cierre', 'texto', 'Será una tarde llena de cariño, juegos y dulces. Con amor, Sofía y Andrés.'),
]


# XV de Valentina (tema `seda`): el mismo diseño de los XV de Annie (eventos/xv-annie, fuera de
# git), con datos ficticios. Fotos libres de Pexels; las peonías salen del marco propio del tema
# (`peonias-marco.svg`) y el lacre es `lacre-oro-liso.webp` (créditos en CREDITOS-seda.md).
# Sin canción: el MP3 se sube en el gestor (`musica_audio`).
SEDA = [
    ('evento', 'tipo', 'xv'),
    ('evento', 'tema', 'seda'),
    ('evento', 'festejada', 'Valentina'),
    ('evento', 'festejada_corto', 'Valentina'),
    ('evento', 'subtitulo', 'Mis XV'),
    ('evento', 'titulo', 'Mis XV · Valentina'),
    ('evento', 'inicia', '2027-03-13 17:00'),
    ('evento', 'zona_horaria', 'America/Mexico_City'),
    ('evento', 'salon', 'Hacienda Los Arcos'),
    ('evento', 'salon_nombre_visible', 'Hacienda Los Arcos'),
    ('evento', 'salon_ciudad', 'Puebla, Puebla'),
    ('evento', 'salon_maps', 'https://maps.google.com/?q=Puebla+Puebla'),
    ('evento', 'salon_foto', 'hotel-vestibulo.webp'),
    ('evento', 'rsvp_modo', 'token'),
    ('evento', 'rsvp_limite', '2027-02-27'),
    ('evento', 'rsvp_pedir_cancion', 'SI'),
    ('evento', 'rsvp_pedir_mensaje', 'SI'),
    ('evento', 'tarjeta_frase', 'Mis XV'),
    ('evento', 'tarjeta_texto', 'Te espero'),
    ('evento', 'tarjeta_diseno', 'papeleria'),
    ('evento', 'tarjeta_fondo', 'peonias.webp'),
    ('evento', 'tarjeta_sello', 'sello.webp'),

    ('pagina', 'fondo', 'papel-crema.webp'),
    ('pagina', 'fondo_mosaico', '256'),
    ('pagina', 'derecho', 'SI'),
    ('pagina', 'ramita', 'ninguna'),
    ('pagina', 'difuminar', 'SI'),
    ('pagina', 'orilla', 'hoja'),
    ('pagina', 'petalos', 'SI'),

    ('colores', 'sobre', '#EBCED3'),
    ('colores', 'borgona', '#8C5A62'),
    ('colores', 'rosa', '#F1E1E2'),
    ('colores', 'fondo', '#EFEBE6'),
    ('colores', 'texto', '#7A5258'),
    ('colores', 'primario', '#B98A8F'),
    ('colores', 'primario_fuerte', '#7A5258'),
    ('colores', 'primario_claro', '#D9B8BB'),
    ('colores', 'papel', '#FBF7F4'),
    ('colores', 'superficie', '#FBF7F4'),
    ('colores', 'panel', '#FBF7F4'),
    ('fuentes', 'script', 'Great Vibes'),
    ('fuentes', 'caps', 'Cinzel'),
    ('fuentes', 'display', 'Cinzel'),
    ('portada', 'visible', 'SI'),
    ('portada', 'variante', 'sobre-forro'),
    ('portada', 'iniciales', 'XV'),
    ('portada', 'titulo', 'Acompáñame a celebrar'),
    ('portada', 'subtitulo', 'Mis XV años'),
    ('portada', 'imagen', 'xv-portada.webp'),
    ('portada', 'imagen_forro', 'ninguna'),
    ('portada', 'imagen_lacre', 'sello.webp'),

    ('evento', 'musica_fuente', 'archivo'),
    ('musica', 'visible', 'SI'),
    ('musica', 'titulo', 'Mi canción'),
    ('musica', 'texto', 'Dale play y acompáñame'),
    ('musica', 'variante', 'lacre'),
    ('musica', 'efectos', 'aparecer_zoom caligrafia'),

    ('bendicion', 'visible', 'SI'),
    ('bendicion', 'texto', 'Te invito a celebrar conmigo mis XV años, rodeada del cariño de mi familia.'),
    ('bendicion', 'subtitulo', 'Con la bendición de Dios y el amor de mis padres'),
    ('bendicion', 'variante', 'vellum'),
    ('bendicion', 'color_fondo', 'rosa'),
    ('bendicion', 'adorno_arriba', 'peonias-tira.webp'),
    ('bendicion', 'imagen_lacre', 'sello.webp'),
    ('bendicion', '1', 'rol', 'Mis papás'),
    ('bendicion', '1', 'nombres', 'Laura Méndez\nRoberto Salgado'),
    ('bendicion', '2', 'rol', 'Mis padrinos'),
    ('bendicion', '2', 'nombres', 'Patricia Méndez\nAndrés Ruiz'),

    ('fecha', 'visible', 'SI'),
    ('fecha', 'titulo', 'Te espero el'),
    ('fecha', 'subtitulo', 'XV'),
    ('fecha', 'boton', 'Guardar la fecha'),
    ('fecha', 'variante', 'tarjeta-cuenta'),
    ('fecha', 'efectos', 'aparecer_zoom pan_de_oro'),
    ('fecha', 'cuenta', 'NO'),
    ('fecha', 'hora', 'NO'),

    ('galeria', 'visible', 'SI'),
    ('galeria', 'subtitulo', 'Desliza para ver más fotos'),
    ('galeria', 'variante', 'mazo'),
    ('galeria', 'efectos', 'aparecer_zoom'),
    ('galeria', 'color_fondo', 'rosa'),
    ('galeria', '1', 'foto', 'xv-portada.webp'),
    ('galeria', '2', 'foto', 'xv-retrato.webp'),
    ('galeria', '3', 'foto', 'xv-foto.webp'),
    ('galeria', '4', 'foto', 'xv-cierre.webp'),

    ('ubicacion', 'visible', 'SI'),
    ('ubicacion', 'titulo', 'Te espero en'),
    ('ubicacion', 'boton', 'Cómo llegar'),
    ('ubicacion', 'calendario', 'SI'),
    ('ubicacion', 'variante', 'bolsillo'),
    ('ubicacion', 'efectos', 'aparecer_deslizar'),
    ('ubicacion', '1', 'tipo', 'ceremonia religiosa'),
    ('ubicacion', '1', 'etiqueta', 'Misa'),
    ('ubicacion', '1', 'lugar', 'Parroquia de San José'),
    ('ubicacion', '1', 'hora', '15:30'),
    ('ubicacion', '1', 'direccion', 'Centro Histórico, Puebla, Puebla'),
    ('ubicacion', '1', 'maps', 'https://maps.google.com/?q=Centro+Historico+Puebla'),
    ('ubicacion', '2', 'tipo', 'recepcion'),
    ('ubicacion', '2', 'etiqueta', 'Recepción'),
    ('ubicacion', '2', 'lugar', 'Hacienda Los Arcos'),
    ('ubicacion', '2', 'hora', '17:00'),
    ('ubicacion', '2', 'direccion', 'Puebla, Puebla'),
    ('ubicacion', '2', 'maps', 'https://maps.google.com/?q=Puebla+Puebla'),
    ('ubicacion', '2', 'foto', 'hotel-vestibulo.webp'),

    ('itinerario', 'visible', 'SI'),
    ('itinerario', 'titulo', 'Programa'),
    ('itinerario', 'variante', 'sello'),
    ('itinerario', 'color_fondo', 'rosa'),
    ('itinerario', 'adorno_arriba', 'peonias-tira.webp'),
    ('itinerario', 'efectos', 'linea cascada caligrafia'),
    ('itinerario', 'imagen_lacre', 'sello.webp'),
    ('itinerario', 'hora_tamano', '125'),
    ('itinerario', 'actividad_tamano', '130'),
    ('itinerario', '1', 'hora', '15:30'), ('itinerario', '1', 'actividad', 'Misa'),
    ('itinerario', '1', 'icono', 'church'),
    ('itinerario', '2', 'hora', '17:00'), ('itinerario', '2', 'actividad', 'Recepción'),
    ('itinerario', '2', 'icono', 'crown'),
    ('itinerario', '3', 'hora', '17:30'), ('itinerario', '3', 'actividad', 'Banquete'),
    ('itinerario', '3', 'icono', 'utensils'),
    ('itinerario', '4', 'hora', '18:45'), ('itinerario', '4', 'actividad', 'Protocolo'),
    ('itinerario', '4', 'icono', 'dress'),
    ('itinerario', '5', 'hora', '19:30'), ('itinerario', '5', 'actividad', '¡Que inicie la fiesta!'),
    ('itinerario', '5', 'icono', 'disco'),

    ('vestimenta', 'visible', 'SI'),
    ('vestimenta', 'titulo', 'Dress code'),
    ('vestimenta', 'subtitulo', 'Formal'),
    ('vestimenta', 'texto', 'Evita el rosa y sus tonalidades: es el color de la festejada.'),
    ('vestimenta', 'accesorio_titulo', 'Toque vaquero'),
    ('vestimenta', 'accesorio_texto', 'Si puedes, trae un accesorio vaquero (sombrero, paliacate o botas): lo usaremos en una parte de la fiesta.'),
    ('vestimenta', 'accesorio_dibujos', 'sombrero bota paliacate herradura'),
    ('vestimenta', 'lista_mujer', 'Vestido largo o midi'),
    ('vestimenta', 'lista_hombre', 'Traje oscuro y corbata'),
    ('vestimenta', 'restricciones', 'Colores reservados para ella'),
    ('vestimenta', 'colores', '#E8B4BC #C98B9A #E6CBA8'),
    ('vestimenta', 'variante', 'cintas'),
    ('vestimenta', 'efectos', 'aparecer_zoom caligrafia'),
    ('vestimenta', 'titulo_fuente', 'Great Vibes'),
    ('vestimenta', 'titulo_tamano', '125'),
    ('vestimenta', 'iconos', 'SI'),

    ('sin_ninos', 'visible', 'NO'),
    ('sin_ninos', 'titulo', 'Sin niños'),
    ('sin_ninos', 'subtitulo', 'Solo adultos'),
    ('sin_ninos', 'texto', 'Queremos mucho a sus pequeños, pero esta celebración es solo para adultos. ¡Gracias por su comprensión!'),
    ('sin_ninos', 'variante', 'cordon'),
    ('sin_ninos', 'efectos', 'aparecer_deslizar caligrafia'),
    ('sin_ninos', 'color_fondo', 'rosa'),

    ('cuenta_regresiva', 'visible', 'SI'),
    ('cuenta_regresiva', 'titulo', 'Faltan'),
    ('cuenta_regresiva', 'texto', 'para mis XV'),
    ('cuenta_regresiva', 'variante', 'tablero'),
    ('cuenta_regresiva', 'efectos', 'aparecer_zoom caligrafia'),

    ('foto', 'visible', 'SI'),
    ('foto', 'imagen', 'xv-foto.webp'),
    ('foto', 'texto', 'Quince años, un solo día'),
    ('foto', 'variante', 'expandir'),

    ('clima', 'visible', 'SI'),
    ('clima', 'titulo', 'El clima'),
    ('clima', 'efectos', 'aparecer_deslizar'),
    ('clima', 'titulo_fuente', 'Great Vibes'),
    ('clima', 'titulo_tamano', '140'),
    ('clima', 'color_fondo', 'rosa'),

    ('hospedaje', 'visible', 'SI'),
    ('hospedaje', 'titulo', 'Recomendación de hospedaje'),
    ('hospedaje', 'variante', 'colgantes'),
    ('hospedaje', 'efectos', 'aparecer_deslizar caligrafia'),
    ('hospedaje', '1', 'nombre', 'Hotel Casa de los Arcos'),
    ('hospedaje', '1', 'nota', 'A unos pasos de la hacienda'),
    ('hospedaje', '1', 'direccion', 'Puebla, Puebla'),
    ('hospedaje', '1', 'maps', 'https://maps.google.com/?q=Puebla+Puebla'),
    ('hospedaje', '1', 'telefono', '+52 222 000 0101'),
    ('hospedaje', '1', 'foto', 'hotel-cuarto.webp'),
    ('hospedaje', '2', 'nombre', 'Hotel Patio Poblano'),
    ('hospedaje', '2', 'nota', 'A unos 10 min en auto'),
    ('hospedaje', '2', 'direccion', 'Centro Histórico, Puebla, Puebla'),
    ('hospedaje', '2', 'maps', 'https://maps.google.com/?q=Centro+Historico+Puebla'),
    ('hospedaje', '2', 'telefono', '+52 222 000 0202'),
    ('hospedaje', '2', 'foto', 'hotel-patio.webp'),
    ('hospedaje', '3', 'nombre', 'Posada de la Talavera'),
    ('hospedaje', '3', 'nota', 'A unos 8 min en auto'),
    ('hospedaje', '3', 'direccion', 'Puebla, Puebla'),
    ('hospedaje', '3', 'maps', 'https://maps.google.com/?q=Puebla+Puebla'),
    ('hospedaje', '3', 'telefono', '+52 222 000 0303'),

    ('capa', 'visible', 'SI'),
    ('capa', 'imagen', 'xv-cierre.webp'),
    ('capa', 'variante', 'alta'),
    ('capa', 'sin_oscurecer', 'SI'),

    ('mesa_regalos', 'visible', 'SI'),
    ('mesa_regalos', 'variante', 'etiqueta'),
    ('mesa_regalos', 'efectos', 'aparecer_zoom'),
    ('mesa_regalos', 'titulo_fuente', 'Great Vibes'),
    ('mesa_regalos', 'titulo_tamano', '150'),
    ('mesa_regalos', 'color_fondo', 'rosa'),
    ('mesa_regalos', 'titulo', 'Tu presencia es mi mejor regalo'),
    ('mesa_regalos', 'texto', 'Si deseas tener un detalle conmigo, te dejo una opción.'),
    ('mesa_regalos', '1', 'tienda', 'liverpool'),
    ('mesa_regalos', '1', 'numero_evento', '51234567'),
    ('mesa_regalos', '1', 'enlace', 'https://mesaderegalos.liverpool.com.mx/'),

    ('lluvia_sobres', 'visible', 'SI'),
    ('lluvia_sobres', 'titulo', 'Lluvia de sobres'),
    ('lluvia_sobres', 'variante', 'sobre'),
    ('lluvia_sobres', 'efectos', 'aparecer_deslizar caligrafia'),
    ('lluvia_sobres', 'texto', 'Si deseas hacerme un obsequio, habrá un buzón para sobres el día de la fiesta.'),

    ('playlist', 'visible', 'NO'),

    ('confirmacion', 'visible', 'SI'),
    ('confirmacion', 'titulo', '¿Nos acompañas?'),
    ('confirmacion', 'subtitulo', 'Confirma tu asistencia'),
    ('confirmacion', 'boton_enviar', 'Confirmar asistencia'),
    ('confirmacion', 'variante', 'tarjeta-rsvp'),
    ('confirmacion', 'efectos', 'aparecer_zoom'),
    ('confirmacion', 'imagen_lacre', 'sello.webp'),
    ('confirmacion', 'color_fondo', 'rosa'),
    ('confirmacion', 'adorno_arriba', 'peonias-tira.webp'),

    ('dedicatoria', 'visible', 'SI'),
    ('dedicatoria', 'titulo', 'Dedicatoria'),
    ('dedicatoria', 'texto', 'Déjame un mensaje bonito: lo guardaré para siempre como recuerdo de mis XV años.'),
    ('dedicatoria', 'boton', 'Enviar'),
    ('dedicatoria', 'variante', 'postal'),
    ('dedicatoria', 'efectos', 'aparecer_deslizar caligrafia'),
    ('dedicatoria', 'imagen_estampilla', 'peonia.webp'),

    ('cierre', 'visible', 'SI'),
    ('cierre', 'titulo', 'Gracias por ser parte de este momento'),
    ('cierre', 'texto', 'Nos vemos pronto'),
    ('cierre', 'variante', 'clasica'),
    ('cierre', 'efectos', 'aparecer caligrafia'),
    ('cierre', 'fondo', 'peonias.webp'),
    ('cierre', 'fondo_ajuste', 'cubrir'),
    ('cierre', 'alto', 'pantalla'),
]


# XV de Bianca (tema `vino`): el mismo diseño de los XV de Betzabe (eventos/xv-betzabe, fuera de
# git), con datos ficticios. Fotos libres de Pexels (una sola sesión); el lacre con la «B» y el
# fondo de la tarjeta son nuestros (créditos en CREDITOS-vino.md). Sin la cubierta del sobre en
# manos (era de la clienta). Sin canción: el MP3 se sube en el gestor (`musica_audio`).
VINO = [
    ('evento', 'tipo', 'xv'),
    ('evento', 'tema', 'vino'),
    ('evento', 'festejada', 'Bianca Morales'),
    ('evento', 'festejada_corto', 'Bianca'),
    ('evento', 'subtitulo', 'Mis XV años'),
    ('evento', 'titulo', 'Mis XV · Bianca'),
    ('evento', 'inicia', '2027-04-17 19:00'),
    ('evento', 'zona_horaria', 'America/Mexico_City'),
    ('evento', 'salon', 'Salón Los Virreyes'),
    ('evento', 'salon_nombre_visible', 'Salón de Eventos Los Virreyes'),
    ('evento', 'salon_ciudad', 'Querétaro, Querétaro'),
    ('evento', 'salon_maps', 'https://maps.google.com/?q=Queretaro+Queretaro'),
    ('evento', 'salon_foto', 'hotel-vestibulo.webp'),
    ('evento', 'rsvp_modo', 'token'),
    ('evento', 'rsvp_limite', '2027-04-03'),
    ('evento', 'rsvp_pedir_cancion', 'SI'),
    ('evento', 'rsvp_pedir_mensaje', 'SI'),
    ('evento', 'tarjeta_frase', 'Te invito'),
    ('evento', 'tarjeta_texto', 'Te espero'),
    ('evento', 'tarjeta_fondo', 'tarjeta-fondo.webp'),
    ('evento', 'tarjeta_sello', 'sello.webp'),

    ('portada', 'visible', 'SI'),
    ('portada', 'iniciales', 'B'),
    ('portada', 'titulo', 'Mis XV'),
    ('portada', 'imagen_lacre', 'sello.webp'),
    ('portada', 'imagen', 'xv-camino.webp'),

    ('evento', 'musica_fuente', 'archivo'),
    ('musica', 'visible', 'SI'),
    ('musica', 'titulo', 'Mi canción'),
    ('musica', 'texto', 'Dale play y acompáñame'),

    ('bendicion', 'visible', 'SI'),
    ('bendicion', 'titulo', 'Bianca'),
    ('bendicion', 'subtitulo', 'Con la bendición de Dios y el amor de mis padres'),
    ('bendicion', 'texto', 'Te invito a celebrar conmigo mis XV años, rodeada del cariño de mi familia.'),
    ('bendicion', '1', 'rol', 'Mis papás'),
    ('bendicion', '1', 'nombres', 'Javier Morales\nClaudia Ortega'),
    ('bendicion', '2', 'rol', 'Mis padrinos'),
    ('bendicion', '2', 'nombres', 'Ricardo Morales\nMónica Salas'),

    ('fecha', 'visible', 'SI'),
    ('fecha', 'titulo', 'Reserva la fecha'),
    ('fecha', 'boton', 'Guardar la fecha'),
    ('fecha', 'cuenta', 'NO'),

    ('galeria', 'visible', 'SI'),
    ('galeria', 'titulo', 'Mis fotos'),
    ('galeria', 'subtitulo', 'Desliza para ver más fotos'),
    ('galeria', '1', 'foto', 'xv-retrato.webp'),
    ('galeria', '2', 'foto', 'xv-orilla.webp'),
    ('galeria', '3', 'foto', 'xv-lago.webp'),
    ('galeria', '4', 'foto', 'xv-camino.webp'),
    ('galeria', '5', 'foto', 'xv-orilla-alta.webp'),

    ('ubicacion', 'visible', 'SI'),
    ('ubicacion', 'titulo', 'Te espero en'),
    ('ubicacion', 'boton', 'Cómo llegar'),
    ('ubicacion', 'calendario', 'SI'),
    ('ubicacion', '1', 'tipo', 'recepcion'),
    ('ubicacion', '1', 'etiqueta', 'Recepción'),
    ('ubicacion', '1', 'lugar', 'Salón de Eventos Los Virreyes'),
    ('ubicacion', '1', 'hora', '19:00'),
    ('ubicacion', '1', 'direccion', 'Querétaro, Querétaro'),
    ('ubicacion', '1', 'maps', 'https://maps.google.com/?q=Queretaro+Queretaro'),
    ('ubicacion', '1', 'foto', 'hotel-vestibulo.webp'),

    ('itinerario', 'visible', 'SI'),
    ('itinerario', 'titulo', 'Programa'),
    ('itinerario', '1', 'hora', '19:00'), ('itinerario', '1', 'actividad', 'Recepción'),
    ('itinerario', '1', 'icono', 'champagne-glasses'),
    ('itinerario', '2', 'hora', '20:00'), ('itinerario', '2', 'actividad', 'Cena'),
    ('itinerario', '2', 'icono', 'utensils'),
    ('itinerario', '3', 'hora', '22:00'), ('itinerario', '3', 'actividad', 'Vals'),
    ('itinerario', '3', 'icono', 'dress'),
    ('itinerario', '4', 'hora', '23:00'), ('itinerario', '4', 'actividad', 'Fiesta'),
    ('itinerario', '4', 'icono', 'disco'),

    ('vestimenta', 'visible', 'SI'),
    ('vestimenta', 'titulo', 'Dress code'),
    ('vestimenta', 'subtitulo', 'Formal'),
    ('vestimenta', 'lista_mujer', 'Vestido largo o midi'),
    ('vestimenta', 'lista_hombre', 'Traje oscuro y corbata'),

    ('sin_ninos', 'visible', 'NO'),
    ('sin_ninos', 'titulo', 'Sin niños'),

    ('cuenta_regresiva', 'visible', 'SI'),
    ('cuenta_regresiva', 'titulo', 'Faltan'),
    ('cuenta_regresiva', 'texto', 'para mis XV'),

    ('foto', 'visible', 'SI'),
    ('foto', 'imagen', 'xv-retrato.webp'),
    ('foto', 'texto', 'Quince años, un solo día'),

    ('clima', 'visible', 'SI'),
    ('clima', 'titulo', 'El clima'),

    ('hospedaje', 'visible', 'SI'),
    ('hospedaje', 'titulo', 'Recomendación de hospedaje'),
    ('hospedaje', '1', 'nombre', 'Hotel Casa del Marqués'),
    ('hospedaje', '1', 'nota', 'A unos pasos del salón'),
    ('hospedaje', '1', 'direccion', 'Querétaro, Querétaro'),
    ('hospedaje', '1', 'maps', 'https://maps.google.com/?q=Queretaro+Queretaro'),
    ('hospedaje', '1', 'telefono', '+52 442 000 0101'),
    ('hospedaje', '1', 'foto', 'hotel-cuarto.webp'),
    ('hospedaje', '2', 'nombre', 'Hotel Patio de Santa Rosa'),
    ('hospedaje', '2', 'nota', 'A unos 10 min en auto del salón'),
    ('hospedaje', '2', 'direccion', 'Centro Histórico, Querétaro, Querétaro'),
    ('hospedaje', '2', 'maps', 'https://maps.google.com/?q=Centro+Historico+Queretaro'),
    ('hospedaje', '2', 'telefono', '+52 442 000 0202'),
    ('hospedaje', '2', 'foto', 'hotel-patio.webp'),
    ('hospedaje', '3', 'nombre', 'Posada del Acueducto'),
    ('hospedaje', '3', 'nota', 'A unos 8 min en auto del salón'),
    ('hospedaje', '3', 'direccion', 'Querétaro, Querétaro'),
    ('hospedaje', '3', 'maps', 'https://maps.google.com/?q=Queretaro+Queretaro'),
    ('hospedaje', '3', 'telefono', '+52 442 000 0303'),

    ('capa', 'visible', 'SI'),
    ('capa', 'imagen', 'xv-lago.webp'),
    ('capa', 'variante', 'alta'),
    ('capa', 'sin_oscurecer', 'SI'),

    ('mesa_regalos', 'visible', 'SI'),
    ('mesa_regalos', 'titulo', 'Tu presencia es mi mejor regalo'),
    ('mesa_regalos', 'texto', 'Gracias por acompañarme en un día tan especial.'),

    ('lluvia_sobres', 'visible', 'SI'),
    ('lluvia_sobres', 'titulo', 'Lluvia de sobres'),
    ('lluvia_sobres', 'texto', 'Si deseas hacerme un obsequio, habrá un buzón para sobres el día de la fiesta.'),

    ('playlist', 'visible', 'NO'),

    ('confirmacion', 'visible', 'SI'),
    ('confirmacion', 'titulo', '¿Nos acompañas?'),
    ('confirmacion', 'subtitulo', 'Confirma tu asistencia'),
    ('confirmacion', 'boton_enviar', 'Confirmar asistencia'),

    ('dedicatoria', 'visible', 'SI'),
    ('dedicatoria', 'titulo', 'Dedicatoria'),
    ('dedicatoria', 'texto', 'Déjame un mensaje bonito: lo guardaré para siempre como recuerdo de mis XV años.'),
    ('dedicatoria', 'boton', 'Enviar'),

    ('cierre', 'visible', 'SI'),
    ('cierre', 'texto', 'Con todo mi cariño'),
    ('cierre', 'imagen_lacre', 'sello.webp'),
    ('cierre', 'imagen', 'xv-orilla-alta.webp'),
]


# Cumple 3 de Carlota (tema `rodeo`): el mismo diseño del cumple de Madison con datos
# ficticios y fotos libres (media-rodeo/, CREDITOS-rodeo.md): la misma niña en el sobre y al
# abrirlo. Formato corto y sin confirmación (rsvp_modo off): se comparte solo /e/cumple-carlota.
RODEO = [
    ('evento', 'tipo', 'cumple'),
    ('evento', 'tema', 'rodeo'),
    ('evento', 'festejada', 'Carlota'),
    ('evento', 'festejada_corto', 'Carlota'),
    ('evento', 'subtitulo', 'Cumple 3'),
    ('evento', 'titulo', 'Cumple 3 de Carlota'),
    ('evento', 'inicia', '2027-03-20 13:00'),
    ('evento', 'zona_horaria', 'America/Mexico_City'),
    ('evento', 'salon', 'Rancho Las Margaritas'),
    ('evento', 'salon_ciudad', 'Tequisquiapan, Querétaro'),
    ('evento', 'salon_maps', 'https://maps.google.com/?q=Tequisquiapan,+Quer%C3%A9taro'),
    ('evento', 'rsvp_modo', 'off'),

    ('portada', 'visible', 'SI'),
    ('portada', 'titulo', 'Acompáñanos a celebrar'),
    ('portada', 'texto', 'Te invito a celebrar mi cumpleaños'),
    ('portada', 'boton', 'Toca el sobre'),
    ('portada', 'imagen', 'vaquerita.webp'),
    ('portada', 'imagen_foto_abierta', 'vaquerita-retrato.webp'),

    ('musica', 'visible', 'SI'),
    ('musica', 'titulo', 'Nuestra canción'),
    ('musica', 'texto', 'Para bailar con Carlota'),

    ('fecha', 'visible', 'SI'),
    ('fecha', 'titulo', 'Guarda la fecha'),
    ('fecha', 'boton', 'Guardar la fecha'),
    ('fecha', 'cuenta', 'NO'),

    ('ubicacion', 'visible', 'SI'),
    ('ubicacion', 'titulo', '¿Dónde?'),
    ('ubicacion', 'boton', 'Ver ubicación'),
    ('ubicacion', 'calendario', 'SI'),
    ('ubicacion', 1, 'tipo', 'recepcion'),
    ('ubicacion', 1, 'etiqueta', 'Te esperamos en'),
    ('ubicacion', 1, 'lugar', 'Rancho Las Margaritas'),
    ('ubicacion', 1, 'hora', '13:00'),
    ('ubicacion', 1, 'direccion', 'Camino a la Presa 12, Tequisquiapan, Querétaro'),
    ('ubicacion', 1, 'maps', 'https://maps.google.com/?q=Tequisquiapan,+Quer%C3%A9taro'),

    ('itinerario', 'visible', 'SI'),
    ('itinerario', 'titulo', 'Itinerario'),
    ('itinerario', 'en_vivo', 'SI'),
    ('itinerario', 1, 'hora', '13:00'),
    ('itinerario', 1, 'actividad', 'Bienvenida'),
    ('itinerario', 2, 'hora', '14:00'),
    ('itinerario', 2, 'actividad', 'Comida'),
    ('itinerario', 3, 'hora', '16:00'),
    ('itinerario', 3, 'actividad', 'Paseo en pony'),
    ('itinerario', 4, 'hora', '17:00'),
    ('itinerario', 4, 'actividad', 'Pastel'),

    ('vestimenta', 'visible', 'SI'),
    ('vestimenta', 'titulo', 'Código de vestimenta'),
    ('vestimenta', 'subtitulo', '¡Saca tu sombrero y tus botas!'),
    ('vestimenta', 'texto', 'Ven con tu mejor look de rodeo: sombreros, botas y mucho rosa.'),
    ('vestimenta', 'colores', '#F9D6E0 #E68AA5 #FBE3EA #B9764F'),

    ('galeria', 'visible', 'SI'),
    ('galeria', 'titulo', 'Mi pequeño rodeo'),
    ('galeria', 'subtitulo', 'Carlota'),
    ('galeria', 1, 'foto', 'botas-paja.webp'),
    ('galeria', 2, 'foto', 'pony.webp'),
    ('galeria', 3, 'foto', 'pastel-rosa.webp'),
    ('galeria', 4, 'foto', 'botas-silla.webp'),

    ('cuenta_regresiva', 'visible', 'SI'),
    ('cuenta_regresiva', 'titulo', 'Faltan'),
    ('cuenta_regresiva', 'texto', 'para el cumple de Carlota'),
]


# Cumple 6 de Renata (tema `alberca`): el mismo diseño del cumple de Violeta (pool party & spa)
# con datos ficticios y fotos libres de niñas en la alberca (media-alberca/, CREDITOS-alberca.md). Con
# confirmación por invitación (panel y /i/); la canción se sube en el gestor.
ALBERCA = [
    ('evento', 'tipo', 'cumple'),
    ('evento', 'tema', 'alberca'),
    ('evento', 'festejada', 'Renata'),
    ('evento', 'festejada_corto', 'Renata'),
    ('evento', 'subtitulo', 'Cumple 6'),
    ('evento', 'titulo', 'Cumple 6 de Renata'),
    ('evento', 'inicia', '2027-04-17 12:00'),
    ('evento', 'zona_horaria', 'America/Mexico_City'),
    ('evento', 'salon', 'Jardín Las Palmas'),
    ('evento', 'salon_ciudad', 'Cuernavaca, Morelos'),
    ('evento', 'salon_maps', 'https://maps.google.com/?q=Cuernavaca,+Morelos'),
    ('evento', 'rsvp_modo', 'token'),
    ('evento', 'rsvp_limite', '2027-04-03'),
    ('evento', 'tarjeta_frase', '¡Vamos a la alberca!'),
    ('evento', 'tarjeta_texto', 'Te invito a mi pool party & spa'),

    ('portada', 'visible', 'SI'),
    ('portada', 'titulo', '¡Pool party & Spa!'),
    ('portada', 'texto', 'Te invito a mi fiesta'),
    ('portada', 'boton', 'Toca para entrar'),
    ('portada', 'imagen', 'renata-portada.webp'),
    ('portada', 'imagen_foto_sobre', 'renata-portada.webp'),

    ('frase-2', 'visible', 'SI'),
    ('frase-2', 'variante', 'spa'),
    ('frase-2', 'texto', 'Girls only! 💕 Un día de sol, diversión y mucho pink para disfrutar entre mamás y niñas.'),

    ('musica', 'visible', 'SI'),
    ('musica', 'titulo', 'Mi canción'),
    ('musica', 'texto', 'Para bailar en la alberca'),

    ('fecha', 'visible', 'SI'),
    ('fecha', 'titulo', 'Guarda la fecha'),
    ('fecha', 'texto', 'De 12:00 pm a 6:00 pm'),
    ('fecha', 'boton', 'Guardar la fecha'),
    ('fecha', 'cuenta', 'NO'),

    ('ubicacion', 'visible', 'SI'),
    ('ubicacion', 'titulo', '¿Dónde?'),
    ('ubicacion', 'boton', 'Ver ubicación'),
    ('ubicacion', 1, 'tipo', 'recepcion'),
    ('ubicacion', 1, 'etiqueta', 'Te esperamos en'),
    ('ubicacion', 1, 'lugar', 'Jardín Las Palmas'),
    ('ubicacion', 1, 'hora', '12:00'),
    ('ubicacion', 1, 'direccion', 'Av. de las Palmas 45, Cuernavaca, Morelos'),
    ('ubicacion', 1, 'maps', 'https://maps.google.com/?q=Cuernavaca,+Morelos'),

    ('vestimenta', 'visible', 'SI'),
    ('vestimenta', 'titulo', '¿Qué me pongo?'),
    ('vestimenta', 'subtitulo', 'Look de alberca en rosa'),
    ('vestimenta', 'texto', 'Trae tu traje de baño, sandalias, toalla y muchas ganas de chapotear.'),
    ('vestimenta', 'colores', '#D22F7D #EF4F96 #FBC4DB #52C3CF'),

    ('capa', 'visible', 'SI'),
    ('capa', 'imagen', 'risas.webp'),
    ('capa', 'variante', 'alta'),
    ('capa', 'sin_oscurecer', 'SI'),
    ('capa', 1, 'foto', 'gemela-der.webp'),
    ('capa', 2, 'foto', 'bajo-el-agua.webp'),

    ('galeria', 'visible', 'SI'),
    ('galeria', 'titulo', 'Renata'),
    ('galeria', 'subtitulo', 'Mis seis años'),
    ('galeria', 1, 'foto', 'renata-portada.webp'),
    ('galeria', 2, 'foto', 'risas.webp'),
    ('galeria', 3, 'foto', 'gemela-izq.webp'),
    ('galeria', 4, 'foto', 'reese.webp'),
    ('galeria', 5, 'foto', 'bajo-el-agua.webp'),

    ('cuenta_regresiva', 'visible', 'SI'),
    ('cuenta_regresiva', 'titulo', 'Faltan'),
    ('cuenta_regresiva', 'texto', 'para mi pool party & spa'),

    ('frase', 'visible', 'SI'),
    ('frase', 'texto', '💕 ¡Tu confirmación es muy importante!\n\nEstamos preparando cada detalle con mucho cariño y de manera personalizada para cada invitada, por lo que te pedimos confirmar su asistencia con anticipación.\n\n¡Queremos que todas disfruten de una experiencia muy especial junto a Renata! 🌴🩷'),

    ('confirmacion', 'visible', 'SI'),
    ('confirmacion', 'titulo', '¿Vienes a nadar?'),
    ('confirmacion', 'subtitulo', 'Confirma tu asistencia'),
    ('confirmacion', 'boton_enviar', 'Confirmar asistencia'),

    ('cierre', 'visible', 'SI'),
    ('cierre', 'titulo', '¡Te espero!'),
    ('cierre', 'texto', 'Con cariño, Renata'),
]

# Avisos al abrir de cumple-renata (≤ 160 caracteres cada uno).
ALBERCA_AVISOS = {
    'avisos_max': '2',
    'aviso_1_tipo': 'personalizable',
    'aviso_1_texto': '💕 ¡Tu confirmación es muy importante! Preparamos cada detalle con cariño y de manera personalizada para cada invitada.',
    'aviso_2_tipo': 'personalizable',
    'aviso_2_texto': 'Confirma su asistencia con anticipación. ¡Queremos que todas disfruten una experiencia muy especial junto a Renata! 🌴🩷',
}


# Deseos del muro de baby-shower-emilia: (id del enlace, nombre, mensaje); invitados ficticios.
ARRULLO_DESEOS = [
    ('1', 'Familia Soto', 'Bienvenida, pequeña Emilia. Ya tienes una casa llena de amor.'),
    ('2', 'Lucía', 'Que crezcas rodeada de abrazos y de risas. ¡Te esperamos con ansias!'),
    ('3', 'Abuela Carmen', 'Mi niña, que Dios te cuide siempre y te llene de sueños bonitos.'),
    ('4', 'Tía Renata', 'Ya quiero conocerte, chiquita. Tendrás una tía que te consienta mucho.'),
]


if __name__ == '__main__':
    install('boda-isabella-mateo', LACRE,
            [('Familia Ortega Solís', 4), ('Sofía Herrera', 2)], 'media')
    install('boda-isabella-mateo-encaje', ENCAJE,
            [('Familia Ruiz Carrillo', 4), ('Sofía Herrera', 2)], 'media-encaje', 'CREDITOS-encaje.md')
    install('boda-mariana-diego', FIESTA,
            [('Familia Serrano Luna', 4), ('Sofía Herrera', 2)], 'media')
    install('baby-shower-emilia', ARRULLO,
            [('Familia Soto Ruiz', 4), ('Lucía Herrera', 2), ('Abuela Carmen', 1), ('Tía Renata', 2)],
            'media-arrullo', 'CREDITOS-arrullo.md', ARRULLO_DESEOS)
    install('xv-valentina', SEDA,
            [('Familia Méndez Ruiz', 4), ('Sofía Herrera', 2)], 'media-seda', 'CREDITOS-seda.md')
    install('xv-bianca', VINO,
            [('Familia Morales Ortega', 4), ('Sofía Herrera', 2)], 'media-vino', 'CREDITOS-vino.md')
    install('cumple-carlota', RODEO, [], 'media-rodeo', 'CREDITOS-rodeo.md')
    install('cumple-renata', ALBERCA,
            [('Familia Torres Vega', 3), ('Sofía Herrera', 2)], 'media-alberca', 'CREDITOS-alberca.md',
            None, ALBERCA_AVISOS)
    if '--sin-miniaturas' not in sys.argv:
        print('Si agregas fotos nuevas: docker compose exec -T api php artisan media:miniaturas <slug>')
