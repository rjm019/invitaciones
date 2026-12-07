<?php

namespace Tests\Unit\Design;

use App\Services\Design\Catalog;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    /** Los tipos que pinta la web (web/src/components/sectionRegistry.ts). */
    private const WEB_TYPES = [
        'hero-envelope', 'music-player', 'blessing', 'save-the-date', 'photo-arch', 'location',
        'quote', 'itinerary', 'dress-code', 'no-kids', 'countdown', 'weather', 'hotels', 'spotify',
        'rsvp', 'dedications', 'closing', 'gifts', 'gallery', 'envelope-rain', 'layer', 'trivia', 'video', 'social-post', 'guest-album', 'story', 'faq',
    ];

    /** Los efectos que pinta la web (EffectName en web/src/types/event.ts). */
    private const WEB_EFFECTS = [
        'reveal', 'parallax', 'float', 'shine', 'timeline-fill', 'typewriter', 'sparkle', 'cascade',
        'ken-burns', 'color-shift', 'skyline', 'searchlights', 'city-lights', 'glitter', 'sheen', 'pan',
        'blend', 'disco-ball', 'disco-lights', 'city-icons', 'taxi', 'icon-strip', 'reveal-zoom', 'reveal-slide', 'reveal-tilt', 'veil',
        'lace-spin', 'lace-wave', 'lace-draw', 'spotlight', 'spotlight-travel', 'pearl-glint', 'satin-sweep',
        'drape-sway', 'pearl-strands', 'petals', 'light-dust', 'tulle-breathe', 'stitch-in', 'breathe',
        'ink', 'raking-light', 'paper-in',
        'living-drawing',
        'typewriter-title', 'ink-dry', 'calligraphy', 'stamp', 'gold-leaf', 'letterpress',
        'papel-picado', 'marigold', 'bloom', 'heartbeat', 'music-notes', 'sarape-drift', 'tile-flip', 'mariachi-band',
        'balloons', 'ribbon-curls', 'bow-tie', 'clouds', 'crib-mobile', 'daisies', 'bubbles', 'goose-walk',
        'garland', 'stork-flight', 'baby-icons', 'baby-strip',
        'shooting-stars', 'star-burst', 'metal-glint', 'seal-stamp', 'crown-drop', 'slide-alternate', 'drop-in', 'star-pop',
        'rodeo-icons', 'rodeo-strip', 'pennants', 'rocking-horse',
        'palm-trees', 'pool-strip', 'water-light', 'pool-icons', 'beach-stickers', 'beach-sun', 'convertible',
    ];

    public function test_every_effect_maps_to_an_effect_the_web_paints(): void
    {
        $this->assertEqualsCanonicalizing(self::WEB_EFFECTS, array_column(Catalog::EFFECTS, 'effect'));
        foreach (Catalog::EFFECT_ALIASES as $alias => $key) {
            $this->assertArrayHasKey($key, Catalog::EFFECTS, "alias {$alias}");
        }
    }

    public function test_every_section_maps_to_a_section_the_web_paints(): void
    {
        $types = array_map(fn ($kind) => Catalog::type($kind), Catalog::kinds());

        $this->assertEqualsCanonicalizing(self::WEB_TYPES, $types);
    }

    public function test_aliases_point_to_known_sections_and_slots_and_texts_are_complete(): void
    {
        foreach (Catalog::ALIASES as $alias => $kind) {
            $this->assertNotNull(Catalog::section($kind), "alias {$alias}");
        }
        foreach (Catalog::kinds() as $kind) {
            foreach (Catalog::slots($kind) as $key => $slot) {
                $this->assertNotSame('', $slot['slot'], "{$kind} → {$key}");
            }
            $blocks = Catalog::textBlocks($kind);
            $this->assertNotEmpty($blocks, $kind);
            // Dos bloques de una sección nunca van al mismo nombre del contrato.
            $this->assertSame(count($blocks), count(array_unique(array_column($blocks, 'block'))), $kind);
        }
    }

    public function test_lace_theme_variants_are_offered_by_the_editor(): void
    {
        $options = fn (string $section) => array_column(
            collect(Catalog::section($section)['fields'])->firstWhere('key', 'variante')['options'],
            'value',
        );

        $this->assertContains('grabado', $options('itinerario'));
        $this->assertContains('grabado', $options('ubicacion'));
        $this->assertContains('bastidor', $options('galeria'));
        $this->assertContains('tarjetas', $options('trivia'));
        $this->assertContains('encaje', $options('video'));
        $this->assertContains('encaje', $options('publicacion'));
        $this->assertArrayHasKey('hacienda', Catalog::slots('ubicacion'));
        $this->assertSame('estate', Catalog::slots('ubicacion')['hacienda']['slot']);
        // El botón de ejemplos de la vestimenta es un campo propio: texto y enlace.
        $keys = array_column(Catalog::section('vestimenta')['fields'], 'key');
        $this->assertContains('enlace', $keys);
        $this->assertContains('boton', $keys);
        // El botón de envío de la confirmación es configurable (sin valor, queda «Enviar»).
        $this->assertContains('boton_enviar', array_column(Catalog::section('confirmacion')['fields'], 'key'));
    }

    public function test_stationery_theme_variants_effects_and_slots_are_offered_by_the_editor(): void
    {
        $options = fn (string $section) => array_column(
            collect(Catalog::section($section)['fields'])->firstWhere('key', 'variante')['options'],
            'value',
        );

        foreach ([
            'portada' => 'sobre-lacre', 'musica' => 'lacre', 'bendicion' => 'editorial', 'historia' => 'editorial',
            'fecha' => 'editorial', 'ubicacion' => 'papeleria', 'cuenta_regresiva' => 'banda', 'itinerario' => 'minuto',
            'vestimenta' => 'editorial', 'hospedaje' => 'papeleria', 'galeria' => 'editorial', 'mesa_regalos' => 'sobre',
            'informacion' => 'editorial', 'confirmacion' => 'tarjeta-rsvp', 'dedicatoria' => 'muro', 'trivia' => 'papeleria',
            'album' => 'papeleria', 'cierre' => 'lacre',
        ] as $section => $variant) {
            $this->assertContains($variant, $options($section), $section);
        }

        $this->assertSame('ink', Catalog::EFFECTS['tinta']['effect']);
        $this->assertSame('raking-light', Catalog::EFFECTS['luz_rasante']['effect']);
        $this->assertSame('paper-in', Catalog::EFFECTS['papel_entra']['effect']);
        $this->assertSame('typewriter-title', Catalog::EFFECTS['maquina_escribir']['effect']);
        $this->assertSame('gold-leaf', Catalog::EFFECTS['pan_de_oro']['effect']);
        $this->assertSame('fine', Catalog::BUTTONS['fino']['value']);
        $this->assertSame('church', Catalog::slots('ubicacion')['iglesia']['slot']);
        $this->assertSame('lining', Catalog::slots('portada')['forro']['slot']);
        $this->assertSame('envelope', Catalog::COLORS['sobre']['token']);
        // La tarjeta de la portada se edita por bloques: encabezado, papás, fecha.
        $blocks = array_column(Catalog::textBlocks('portada'), 'block');
        foreach (['title', 'text', 'date', 'role', 'names'] as $block) {
            $this->assertContains($block, $blocks);
        }
    }

    public function test_the_arrullo_options_are_in_the_catalog_and_offered_by_the_editor(): void
    {
        $this->assertSame('ruffle', Catalog::EDGES['holan']['value']);
        $this->assertSame('bow', Catalog::BUTTONS['lazo']['value']);
        $this->assertSame('sprigs', Catalog::CORNERS['ramitas']['value']);
        $this->assertSame('watercolor', Catalog::TEXTURES['acuarela']['value']);
        $this->assertSame(
            ['rayas' => 'stripes', 'vichy' => 'gingham', 'vichy_arriba' => 'gingham-top', 'rayas_arriba' => 'stripes-top', 'lunares' => 'dots', 'toile' => 'toile', 'ninguno' => 'none'],
            array_map(fn ($p) => $p['value'], Catalog::PATTERNS),
        );

        // El gestor las ofrece en la página y el estampado también en cada sección.
        $page = collect(Catalog::toArray()['page'])->keyBy('key');
        $section = collect(Catalog::toArray()['common'])->keyBy('key');
        $this->assertContains('rayas', array_column($section['estampado']['options'], 'value'));
        $this->assertContains('vichy_arriba', array_column($section['estampado']['options'], 'value'));
        $this->assertContains('vichy_arriba', array_column($page['estampado']['options'], 'value'));
        $this->assertContains('holan', array_column($section['orilla']['options'], 'value'));
        $this->assertContains('lunares', array_column($page['estampado']['options'], 'value'));
        $this->assertContains('toile', array_column($page['estampado']['options'], 'value'));
        $this->assertContains('toile', array_column($section['estampado']['options'], 'value'));
        $this->assertSame('troquel', Catalog::CARDS['troquel']['value']);
        $this->assertContains('troquel', array_column($page['tarjeta']['options'], 'value'));
        $this->assertContains('troquel', array_column($section['tarjeta']['options'], 'value'));
        $this->assertContains('lazo', array_column($page['botones']['options'], 'value'));
        $this->assertContains('ramitas', array_column($page['esquinas']['options'], 'value'));
        $this->assertContains('acuarela', array_column($page['textura']['options'], 'value'));
    }

    public function test_the_deckle_card_is_in_the_catalog_and_offered_by_the_editor(): void
    {
        $this->assertSame('deckle', Catalog::CARDS['deckle']['value']);
        $this->assertSame('none', Catalog::CARDS['ninguna']['value']);

        // El gestor la ofrece en la página y en cada sección, y la confirmación tiene su piel.
        $page = collect(Catalog::toArray()['page'])->keyBy('key');
        $section = collect(Catalog::toArray()['common'])->keyBy('key');
        $this->assertContains('deckle', array_column($page['tarjeta']['options'], 'value'));
        $this->assertContains('deckle', array_column($section['tarjeta']['options'], 'value'));
        $this->assertContains('ninguna', array_column($section['tarjeta']['options'], 'value'));
        $rsvp = collect(Catalog::toArray()['sections'])->firstWhere('id', 'confirmacion');
        $variant = collect($rsvp['fields'])->firstWhere('key', 'variante');
        $this->assertContains('deckle', array_column($variant['options'], 'value'));
    }

    public function test_the_seda_designs_are_offered_with_the_fields_they_read(): void
    {
        $sections = collect(Catalog::toArray()['sections'])->keyBy('id');
        $options = fn (string $id) => array_column(collect($sections[$id]['fields'])->firstWhere('key', 'variante')['options'], 'value');
        $this->assertContains('vellum', $options('bendicion'));
        $this->assertContains('tarjeta-cuenta', $options('fecha'));
        $this->assertContains('mazo', $options('galeria'));
        $this->assertContains('bolsillo', $options('ubicacion'));
        $this->assertContains('expandir', $options('foto'));
        $this->assertContains('cintas', $options('vestimenta'));

        // Los rótulos que cambian: palabra grande y botón de la fecha, leyenda de la foto.
        $this->assertSame(['subtitulo', 'boton'], array_values(array_intersect(array_column($sections['fecha']['fields'], 'key'), ['subtitulo', 'boton'])));
        $this->assertContains('texto', array_column($sections['foto']['fields'], 'key'));
        $this->assertSame('signature', Catalog::textBlocks('bendicion')['firma']['block']);
        $this->assertSame('digits', Catalog::textBlocks('fecha')['numeros']['block']);
    }

    public function test_the_seda_closing_gifts_and_deckle_skins_are_offered_by_the_editor(): void
    {
        $sections = collect(Catalog::toArray()['sections'])->keyBy('id');
        $options = fn (string $id) => array_column(collect($sections[$id]['fields'])->firstWhere('key', 'variante')['options'], 'value');
        $this->assertContains('joyero', $options('mesa_regalos'));
        $this->assertContains('liston', $options('cierre'));
        $this->assertContains('hilo', $options('itinerario'));
        foreach (['sin_ninos', 'cuenta_regresiva', 'hospedaje', 'dedicatoria'] as $id) {
            $this->assertContains('deckle', $options($id), $id);
        }

        // El cierre trae su foto; el joyero, dos ranuras de imagen opcionales.
        $this->assertContains('imagen', array_column($sections['cierre']['fields'], 'key'));
        $this->assertSame('jewel_closed', Catalog::slots('mesa_regalos')['joyero_cerrado']['slot']);
        $this->assertSame('jewel_open', Catalog::slots('mesa_regalos')['joyero_abierto']['slot']);
        // La portada puede llevar otra foto al abrirse (sobre-vaquero).
        $this->assertSame('open_photo', Catalog::slots('portada')['foto_abierta']['slot']);
    }

    public function test_the_perforated_card_star_petals_and_envelope_options_are_offered_by_the_editor(): void
    {
        $this->assertSame('perforado', Catalog::CARDS['perforado']['value']);

        $page = collect(Catalog::toArray()['page'])->keyBy('key');
        $section = collect(Catalog::toArray()['common'])->keyBy('key');
        $this->assertContains('perforado', array_column($page['tarjeta']['options'], 'value'));
        $this->assertContains('perforado', array_column($section['tarjeta']['options'], 'value'));
        $this->assertSame(['SI', 'estrellas', 'NO'], array_column($page['petalos']['options'], 'value'));

        $cover = collect(collect(Catalog::toArray()['sections'])->firstWhere('id', 'portada')['fields'])->keyBy('key');
        $this->assertSame(['puntos', 'ninguna'], array_column($cover['costura']['options'], 'value'));
        $this->assertSame(['celeste', 'ninguno'], array_column($cover['adornos']['options'], 'value'));
        $this->assertSame(['toile', 'estrellas'], array_column($cover['forro']['options'], 'value'));
    }

    public function test_the_vino_designs_are_offered_by_the_editor(): void
    {
        $sections = collect(Catalog::toArray()['sections'])->keyBy('id');
        $options = fn (string $id, string $key = 'variante') => array_column(collect($sections[$id]['fields'])->firstWhere('key', $key)['options'], 'value');
        $this->assertContains('saxofon', $options('musica'));
        $this->assertContains('corona', $options('bendicion'));
        $this->assertContains('sobre-celeste', $options('fecha'));
        $this->assertContains('boleto', $options('ubicacion'));
        $this->assertSame(['arriba', 'ninguno'], $options('portada', 'encabezado'));
        foreach (['musica', 'ubicacion'] as $id) {
            $this->assertSame('saxophone', Catalog::slots($id)['saxofon']['slot'], $id);
        }
        foreach (['itinerario' => 'constelacion', 'vestimenta' => 'nota-clip', 'cuenta_regresiva' => 'lacres', 'foto' => 'marco-oro', 'galeria' => 'clip'] as $id => $variant) {
            $this->assertContains($variant, $options($id), $id);
        }
        $this->assertSame('jewel', Catalog::slots('vestimenta')['joya']['slot']);
        $this->assertSame('star_five', Catalog::slots('foto')['estrella_cinco']['slot']);
        foreach (['vestimenta', 'galeria'] as $id) {
            $this->assertSame('clip', Catalog::slots($id)['clip']['slot'], $id);
        }
    }

    public function test_the_vino_gifts_closing_and_perforated_skins_are_offered_by_the_editor(): void
    {
        $sections = collect(Catalog::toArray()['sections'])->keyBy('id');
        $options = fn (string $id) => array_column(collect($sections[$id]['fields'])->firstWhere('key', 'variante')['options'], 'value');
        foreach (['mesa_regalos' => 'estuche', 'cierre' => 'sobre-marfil', 'lluvia_sobres' => 'perforado', 'hospedaje' => 'perforado', 'confirmacion' => 'perforado', 'dedicatoria' => 'carta'] as $id => $variant) {
            $this->assertContains($variant, $options($id), $id);
        }
        $this->assertSame('gift_case', Catalog::slots('mesa_regalos')['estuche']['slot']);
        $this->assertSame('crown', Catalog::slots('cierre')['corona']['slot']);
    }

    public function test_the_cover_image_slot_is_offered_on_the_hero(): void
    {
        $this->assertSame('cover', Catalog::slots('portada')['cubierta']['slot']);
        $this->assertNotSame('', Catalog::slots('portada')['cubierta']['label']);
    }

    public function test_the_star_and_jewel_effects_are_offered_by_their_spanish_name(): void
    {
        $effects = [
            'estrellas_fugaces' => 'shooting-stars', 'estallido_estrellas' => 'star-burst', 'destello' => 'metal-glint',
            'lacre_estampado' => 'seal-stamp', 'corona_desciende' => 'crown-drop', 'entrada_alterna' => 'slide-alternate',
            'piezas_caen' => 'drop-in', 'estrellas_estallan' => 'star-pop',
        ];
        foreach ($effects as $name => $code) {
            $this->assertSame($code, Catalog::EFFECTS[$name]['effect'], $name);
        }
    }

    public function test_the_photo_pieces_have_slots_in_the_sections_that_use_them(): void
    {
        $expected = [
            'portada' => ['sobre_bolsa', 'sobre_solapa', 'sobre_forro', 'sobre_interior', 'lacre', 'estrella', 'estrella_cinco'],
            'musica' => ['lacre_play', 'lacre_pausa'],
            'bendicion' => ['corona', 'lacre', 'estrella', 'estrella_cinco'],
            'fecha' => ['sobre_cerrado', 'lacre', 'estrella', 'estrella_cinco'],
            'itinerario' => ['estrella', 'estrella_cinco', 'corona'],
            'cuenta_regresiva' => ['lacre'],
            'mesa_regalos' => ['sobre_cerrado', 'lacre', 'estuche', 'estrella'],
            'cierre' => ['lacre', 'sobre_cerrado', 'corona', 'estrella', 'estrella_cinco'],
        ];
        foreach ($expected as $id => $slots) {
            foreach ($slots as $slot) {
                $this->assertArrayHasKey($slot, Catalog::slots($id), "{$id} {$slot}");
            }
        }
        $sections = collect(Catalog::toArray()['sections'])->keyBy('id');
        $this->assertContains('foto_tarjeta', array_column($sections['portada']['fields'], 'key'));
        $this->assertContains('foto_completa', array_column($sections['portada']['fields'], 'key'));
        $this->assertContains('sin_luna', array_column($sections['clima']['fields'], 'key'));
    }

    public function test_the_editor_gets_the_whole_catalog(): void
    {
        $catalog = Catalog::toArray();

        $this->assertCount(27, $catalog['sections']);
        $itinerary = collect($catalog['sections'])->firstWhere('id', 'itinerario');
        $this->assertSame('itinerary', $itinerary['type']);
        $this->assertSame(['hora', 'actividad', 'icono'], array_column($itinerary['list']['fields'], 'key'));
        $this->assertContains(['key' => 'hora', 'block' => 'time', 'label' => 'Horas'], $itinerary['texts']);
        $this->assertSame(['min' => 50, 'max' => 250], $catalog['text_size']);
        $this->assertSame('reveal', collect($catalog['effects'])->firstWhere('key', 'aparecer')['effect']);
        $this->assertSame('bg', collect($catalog['colors'])->firstWhere('key', 'fondo')['token']);
    }

    public function test_sheets_are_a_reserved_block_and_the_section_field_is_known(): void
    {
        $catalog = Catalog::toArray();

        $this->assertContains('pliego', $catalog['reserved']);
        $this->assertSame(['forma', 'tono', 'giro', 'ancho', 'divisor', 'marco'], array_column($catalog['sheet_fields'], 'key'));
        $this->assertContains('pliego', Catalog::fieldOrder('frase'));
        $this->assertSame(['troquel', 'perforado', 'deckle', 'straight', 'envelope'], array_column($catalog['sheet_fields'][0]['options'], 'to'));
    }
}
