<?php

namespace Tests\Unit\Design;

use App\Services\Design\BuildResult;
use App\Services\Design\Catalog;
use App\Services\Design\Design;
use App\Services\Design\DesignFile;
use App\Services\Design\DesignSection;
use App\Services\Design\InvitationConfigBuilder;
use Carbon\CarbonImmutable;
use Tests\TestCase;
use Tests\Unit\Media\Mp3DurationTest;

class InvitationConfigBuilderTest extends TestCase
{
    private const MEDIA = ['salon.webp' => 'https://ejemplo.test/media/nueva/salon.webp'];

    private function build(Design $design, array $settings = [], bool $lenient = false, ?array $media = null): BuildResult
    {
        return app(InvitationConfigBuilder::class)->build('nueva', $design, $media ?? self::MEDIA, $settings, $lenient, CarbonImmutable::parse('2026-10-14 12:00', 'America/Mexico_City'));
    }

    private function fixture(): Design
    {
        [$design] = app(DesignFile::class)->read(base_path('tests/Fixtures/eventos/nueva/invitacion.csv'));

        return $design;
    }

    private function minimal(array $sections = [], array $event = []): Design
    {
        return new Design(
            event: ['tema' => 'jardin-azul', 'inicia' => '2026-11-28 17:00', ...$event],
            sections: $sections,
        );
    }

    public function test_builds_the_same_contract_the_web_already_reads(): void
    {
        $result = $this->build($this->fixture());
        $this->assertSame([], $result->errors());
        $config = $result->config;

        $this->assertSame('jardin-azul', $config['theme']);
        $this->assertSame('2026-11-28T17:00:00-06:00', $config['starts_at']);
        $this->assertSame(['full_name' => 'Festejada Nueva', 'short_name' => 'Nue'], $config['celebrant']);
        $this->assertSame(['primary' => '#96792C', 'accent' => '#2F4A7A', 'lino' => '#F0EDE8'], $config['palette']);
        $this->assertSame(['script' => 'Great Vibes'], $config['fonts']);
        $this->assertSame('Salón Nuevo', $config['venue']['name']);
        $this->assertSame('https://ejemplo.test/media/nueva/salon.webp', $config['venue']['photo']);
        $this->assertSame('https://ejemplo.test/retrato.webp', $config['media']['portrait']);
        $this->assertSame(['#000000', '#FFFFFF'], $config['dress_code']['colors']);
        $this->assertSame([
            ['role' => 'Mis papás', 'names' => ['Persona Uno', 'Persona Dos']],
            ['role' => 'Mis padrinos', 'names' => ['Persona Tres']],
        ], $config['family']);
        $this->assertSame([
            ['time' => '17:00', 'label' => 'Recepción'],
            ['time' => '17:50', 'label' => 'Entrada', 'icon' => 'corona.webp'],
        ], $config['itinerary']);
        $this->assertSame(['decor' => false], $config['page']);
        $this->assertSame('2026-11-06', $config['rsvp']['deadline']);
        $this->assertTrue($config['rsvp']['open']);
    }

    public function test_hidden_sections_are_not_published_and_each_section_carries_its_key(): void
    {
        $config = $this->build($this->fixture())->config;

        $this->assertSame(['hero-envelope', 'blessing', 'photo-arch', 'itinerary', 'dress-code'], array_column($config['sections'], 'type'));
        $this->assertSame(['portada', 'bendicion', 'foto', 'itinerario', 'vestimenta'], array_column($config['sections'], 'key'));
        $this->assertStringNotContainsString('Confirmación secreta', json_encode($config));
    }

    public function test_sections_get_their_colors_decor_and_text_styles(): void
    {
        $sections = array_column($this->build($this->fixture())->config['sections'], null, 'key');

        // Colores propios: hex en mayúsculas; color_fondo sigue siendo el fondo del panel.
        $this->assertSame(['text' => '#FFFFFF'], $sections['vestimenta']['colors']);
        $this->assertSame(['color' => 'frame'], $sections['vestimenta']['background']);
        // "ninguna" quita el adorno de la sección.
        $this->assertSame(['seal' => null], $sections['portada']['decor']);
        // Estilos: lo de la sección gana y lo de "textos" llena lo demás.
        $this->assertSame(['font' => 'Playfair Display', 'color' => 'accent'], $sections['itinerario']['text_styles']['title']);
        $this->assertSame(['size' => 1.2], $sections['itinerario']['text_styles']['time']);
        $this->assertSame(['color' => 'accent'], $sections['vestimenta']['text_styles']['title']);
        // La foto también lleva su imagen en la sección.
        $this->assertSame('https://ejemplo.test/retrato.webp', $sections['foto']['image']);
    }

    public function test_the_fonts_of_the_texts_are_listed_once_to_load_them(): void
    {
        $design = $this->minimal([
            new DesignSection('itinerario', ['titulo_fuente' => 'Great Vibes', 'hora_fuente' => 'Lora']),
            new DesignSection('cierre', ['titulo_fuente' => 'Great Vibes']),
        ]);

        $this->assertSame(['Great Vibes', 'Lora'], $this->build($design)->config['extra_fonts']);
    }

    public function test_text_styles_are_validated(): void
    {
        $design = $this->minimal([new DesignSection('cierre', [
            'titulo_fuente' => "Lora'; background:url(x)",
            'titulo_color' => '#12',
            'texto_tamano' => '400',
            'texto_color' => 'acento_fuerte',
        ])]);

        $result = $this->build($design, lenient: true);

        $this->assertCount(3, $result->errors());
        $this->assertStringContainsString('cierre → titulo_fuente', $result->errors()[0]);
        $this->assertStringContainsString('cierre → titulo_color', $result->errors()[1]);
        $this->assertStringContainsString('cierre → texto_tamano', $result->errors()[2]);
        $this->assertSame(['text' => ['color' => 'accent-strong']], $result->config['sections'][0]['text_styles']);
    }

    public function test_an_unknown_pattern_is_reported_and_ignored(): void
    {
        $design = $this->minimal([new DesignSection('cierre', ['estampado' => 'tartán'])]);
        $design->page = ['estampado' => 'ninguno'];

        $result = $this->build($design, lenient: true);

        $this->assertSame('none', $result->config['page']['pattern']);
        $this->assertArrayNotHasKey('pattern', $result->config['sections'][0]);
        $this->assertCount(1, $result->warnings());
        $this->assertStringContainsString('cierre → estampado', $result->warnings()[0]);
    }

    public function test_only_web_links_reach_the_buttons(): void
    {
        $design = $this->minimal(
            [new DesignSection('ubicacion', [], [['lugar' => 'Iglesia', 'maps' => 'javascript:alert(1)']])],
            ['salon_maps' => 'data:text/html,hola'],
        );

        $result = $this->build($design, lenient: true);

        $this->assertSame('', $result->config['venue']['maps_url']);
        $this->assertSame('', $result->config['locations'][0]['maps_url']);
        $this->assertStringContainsString('evento → salon_maps: debe ser un enlace', $result->errors()[0]);
        $this->assertStringContainsString('ubicacion, elemento 1 → maps: debe ser un enlace', $result->errors()[1]);
    }

    public function test_locations_without_the_new_fields_keep_the_same_config(): void
    {
        $result = $this->build($this->minimal([
            new DesignSection('ubicacion', ['titulo' => 'Dónde'], [['etiqueta' => 'Misa', 'lugar' => 'Iglesia', 'hora' => '5pm']]),
        ]));

        $this->assertSame([], $result->errors());
        $this->assertSame([['label' => 'Misa', 'name' => 'Iglesia', 'time' => '17:00', 'address' => '', 'maps_url' => '', 'photo' => null]], $result->config['locations']);
        $this->assertSame(['type' => 'location', 'title' => 'Dónde', 'visible' => true, 'key' => 'ubicacion'], array_diff_key($result->config['sections'][0], ['effects' => 1]));
    }

    public function test_location_type_sets_label_and_icon_and_each_section_has_its_places(): void
    {
        $result = $this->build($this->minimal([
            new DesignSection('ubicacion', ['calendario' => 'SI', 'acomodo' => 'lado a lado'], [
                ['tipo' => 'Ceremonia religiosa', 'lugar' => 'Parroquia', 'hora' => '17:00'],
                ['tipo' => 'recepción', 'etiqueta' => 'La fiesta', 'lugar' => 'Salón', 'hora' => '19:30'],
            ]),
            new DesignSection('ubicacion-2', ['acomodo' => 'uno debajo del otro'], [['tipo' => 'otro', 'lugar' => 'Hotel']]),
        ]));

        $this->assertSame([], $result->errors());
        $places = $result->config['locations'];
        $this->assertSame(['religious', 'church', 'Ceremonia religiosa', '2026-11-28T17:00:00-06:00'], [$places[0]['kind'], $places[0]['icon'], $places[0]['label'], $places[0]['starts_at']]);
        $this->assertSame(['reception', 'La fiesta', '2026-11-28T19:30:00-06:00'], [$places[1]['kind'], $places[1]['label'], $places[1]['starts_at']]);
        [$first, $second] = $result->config['sections'];
        $this->assertTrue($first['calendar']);
        $this->assertSame('side', $first['layout']);
        $this->assertArrayNotHasKey('places', $first);
        $this->assertSame('stack', $second['layout']);
        $this->assertArrayNotHasKey('calendar', $second);
        $this->assertSame('Hotel', $second['places'][0]['name']);
        $this->assertArrayNotHasKey('starts_at', $second['places'][0]);
    }

    public function test_dress_code_examples_link_is_its_own_validated_field(): void
    {
        $with = $this->build($this->minimal([new DesignSection('vestimenta', ['variante' => 'muestrario', 'enlace' => 'https://ejemplo.test/ideas', 'boton' => 'Ver ideas'])]));
        $without = $this->build($this->minimal([new DesignSection('vestimenta', ['variante' => 'muestrario'])]));
        $bad = $this->build($this->minimal([new DesignSection('vestimenta', ['enlace' => 'javascript:alert(1)'])]), lenient: true);

        $this->assertSame([], $with->errors());
        $this->assertSame('https://ejemplo.test/ideas', $with->config['sections'][0]['link']);
        $this->assertSame('Ver ideas', $with->config['sections'][0]['button']);
        $this->assertArrayNotHasKey('link', $without->config['sections'][0]);
        $this->assertArrayNotHasKey('link', $bad->config['sections'][0]);
        $this->assertStringContainsString('vestimenta → enlace: debe ser un enlace', $bad->errors()[0]);
    }

    public function test_engraved_and_lace_variants_and_the_estate_slot_pass_through(): void
    {
        $result = $this->build($this->minimal([
            new DesignSection('itinerario', ['variante' => 'grabado', 'en_vivo' => 'SI'], [['hora' => '17:00', 'actividad' => 'Misa']]),
            new DesignSection('ubicacion', ['variante' => 'grabado', 'acomodo' => 'lado a lado', 'calendario' => 'SI', 'imagen_hacienda' => 'salon.webp']),
            new DesignSection('galeria', ['variante' => 'bastidor']),
            new DesignSection('video', ['variante' => 'encaje', 'fuente' => 'youtube', 'enlace' => 'https://youtu.be/dQw4w9WgXcQ']),
        ]), lenient: true);

        $sections = $result->config['sections'];
        $this->assertSame([], array_filter($result->errors(), fn ($e) => str_contains($e, 'variante') || str_contains($e, 'hacienda')));
        $this->assertSame('grabado', $sections[0]['variant']);
        $this->assertTrue($sections[0]['live']);
        $this->assertSame('grabado', $sections[1]['variant']);
        $this->assertSame('side', $sections[1]['layout']);
        $this->assertTrue($sections[1]['calendar']);
        $this->assertSame('https://ejemplo.test/media/nueva/salon.webp', $sections[1]['decor']['estate']);
        $this->assertSame('bastidor', $sections[2]['variant']);
        $this->assertSame('encaje', $sections[3]['variant']);
    }

    public function test_the_lace_template_builds_clean_with_every_variant(): void
    {
        $file = base_path('../deploy/plantillas/encaje/invitacion.csv');
        if (! is_file($file)) {
            $this->markTestSkipped('deploy/plantillas no está montado en este contenedor.');
        }
        [$design] = app(DesignFile::class)->read($file);

        $result = $this->build($design, media: []);

        $this->assertSame([], $result->errors());
        $this->assertSame('encaje', $result->config['theme']);
        $variants = collect($result->config['sections'])->pluck('variant', 'type')->all();
        $this->assertEquals(
            ['itinerary' => 'grabado', 'location' => 'grabado', 'gallery' => 'bastidor', 'trivia' => 'tarjetas', 'video' => 'encaje', 'social-post' => 'encaje', 'dress-code' => 'muestrario'],
            array_intersect_key($variants, array_flip(['itinerary', 'location', 'gallery', 'trivia', 'video', 'social-post', 'dress-code'])),
        );
    }

    public function test_cover_initials_travel_only_when_written(): void
    {
        $off = $this->build($this->minimal([new DesignSection('portada', [])]));
        $on = $this->build($this->minimal([new DesignSection('portada', ['iniciales' => ' M D '])]));

        $this->assertArrayNotHasKey('initials', $off->config['sections'][0]);
        $this->assertSame('M D', $on->config['sections'][0]['initials']);
    }

    public function test_memorial_family_groups_stay_apart_and_others_are_unchanged(): void
    {
        $items = [
            ['rol' => 'Mis papás', 'nombres' => 'Uno'],
            ['rol' => 'Mis papás', 'nombres' => 'Dos', 'memoria' => 'NO'],
            ['rol' => 'Mis papás', 'nombres' => 'Tres', 'memoria' => 'SI'],
        ];
        $config = $this->build($this->minimal([new DesignSection('bendicion', [], $items)]))->config;

        $this->assertSame([
            ['role' => 'Mis papás', 'names' => ['Uno', 'Dos']],
            ['role' => 'Mis papás', 'names' => ['Tres'], 'memorial' => true],
        ], $config['family']);
    }

    public function test_live_itinerary_is_only_flagged_when_asked(): void
    {
        $off = $this->build($this->minimal([new DesignSection('itinerario', [], [['hora' => '17:00', 'actividad' => 'Misa']])]));
        $on = $this->build($this->minimal([new DesignSection('itinerario', ['en_vivo' => 'SI'], [['hora' => '17:00', 'actividad' => 'Misa']])]));

        $this->assertArrayNotHasKey('live', $off->config['sections'][0]);
        $this->assertTrue($on->config['sections'][0]['live']);
    }

    public function test_lenient_mode_always_gives_a_config_and_says_where_each_problem_is(): void
    {
        $design = new Design(sections: [new DesignSection('itinerario', [], [['hora' => '25:00', 'actividad' => 'Baile']])]);

        $result = $this->build($design, lenient: true);

        $this->assertTrue($result->hasErrors());
        $this->assertSame('jardin-azul', $result->config['theme']);
        $this->assertNull($result->config['starts_at']);
        $issue = collect($result->issues)->firstWhere('field', 'hora');
        $this->assertSame(['level' => 'error', 'block' => 'itinerario', 'item' => 1, 'field' => 'hora'], array_slice($issue, 0, 4));
        $this->assertStringContainsString("itinerario, elemento 1 → hora: hora '25:00' no válida", $issue['message']);
    }

    public function test_settings_win_over_the_invitation(): void
    {
        $design = $this->minimal(event: ['rsvp_limite' => '2026-11-06']);

        $this->assertSame('2026-11-10', $this->build($design, ['rsvp_limite' => '2026-11-10'])->config['rsvp']['deadline']);
        $this->assertFalse($this->build($design, ['publicado' => 'NO'])->config['published']);
        // Una plantilla nunca se publica.
        $this->assertFalse($this->build($design, ['publicado' => 'SI', 'plantilla' => 'SI'])->config['published']);
    }

    public function test_sheets_travel_to_the_page_and_sections_keep_both_keys(): void
    {
        $design = $this->minimal([
            new DesignSection('frase', ['texto' => 'Hola', 'pliego' => 'a', 'variante' => 'lamina', 'zona_arriba' => '10']),
            new DesignSection('fecha', ['pliego' => 'A']),
            new DesignSection('cierre', []),
        ]);
        $design->sheets = [
            'a' => ['forma' => 'barba', 'tono' => 'rosa', 'giro' => '-1.5', 'ancho' => '92', 'divisor' => 'ramita'],
            'b' => ['forma' => 'sobre'],
        ];
        $result = $this->build($design);
        $config = $result->config;

        $this->assertSame([], $result->errors());
        $this->assertSame([], $result->warnings());
        $this->assertSame([
            ['id' => 'a', 'shape' => 'deckle', 'tone' => 'rose', 'divider' => 'sprig', 'tilt' => -1.5, 'width' => 92],
            ['id' => 'b', 'shape' => 'envelope'],
        ], $config['page']['sheets']);
        $this->assertSame('a', $config['sections'][0]['sheet_group']);
        $this->assertSame(['top' => 10.0], $config['sections'][0]['sheet']);
        $this->assertSame('a', $config['sections'][1]['sheet_group']);
        $this->assertArrayNotHasKey('sheet_group', $config['sections'][2]);
    }

    public function test_invalid_sheet_values_and_unknown_ids_are_ignored_with_a_warning(): void
    {
        $design = $this->minimal([new DesignSection('frase', ['texto' => 'Hola', 'pliego' => 'zz'])]);
        $design->sheets = ['a' => ['forma' => 'redonda', 'tono' => 'azul', 'giro' => '9', 'ancho' => '50', 'divisor' => 'x', 'color' => 'rojo']];
        $result = $this->build($design);

        $this->assertSame([], $result->errors());
        $this->assertSame([['id' => 'a']], $result->config['page']['sheets']);
        $this->assertArrayNotHasKey('sheet_group', $result->config['sections'][0]);
        $this->assertCount(7, $result->warnings());
    }

    public function test_without_sheets_the_config_is_identical_to_before(): void
    {
        $plain = $this->build($this->minimal([new DesignSection('frase', ['texto' => 'Hola'])]))->config;

        $this->assertArrayNotHasKey('page', $plain);
        $this->assertArrayNotHasKey('sheet_group', $plain['sections'][0]);
        $this->assertArrayNotHasKey('sheet', $plain['sections'][0]);
        $this->assertStringNotContainsString('sheet', json_encode($plain));

        $withPage = $this->minimal([new DesignSection('frase', ['texto' => 'Hola'])]);
        $withPage->page = ['confeti' => 'SI'];
        $this->assertArrayNotHasKey('sheets', $this->build($withPage)->config['page']);
    }

    public function test_frame_travels_to_sheets_and_sections(): void
    {
        $design = $this->minimal([
            new DesignSection('frase', ['texto' => 'Hola', 'pliego' => 'a', 'marco' => 'peonias']),
            new DesignSection('fecha', ['marco' => 'salon.webp']),
            new DesignSection('cierre', ['marco' => 'ninguno']),
            new DesignSection('ubicacion', ['marco' => 'falta.webp']),
        ]);
        $design->sheets = ['a' => ['marco' => 'salon.webp'], 'b' => ['marco' => 'ninguno'], 'c' => ['marco' => 'peonias'], 'd' => []];
        $result = $this->build($design);
        $config = $result->config;

        $this->assertSame('https://ejemplo.test/media/nueva/salon.webp', $config['page']['sheets'][0]['frame']);
        $this->assertArrayNotHasKey('frame', $config['page']['sheets'][1]);
        $this->assertSame('peonias', $config['page']['sheets'][2]['frame']);
        $this->assertArrayNotHasKey('frame', $config['page']['sheets'][3]);
        $this->assertSame('peonias', $config['sections'][0]['frame']);
        $this->assertSame('https://ejemplo.test/media/nueva/salon.webp', $config['sections'][1]['frame']);
        $this->assertArrayNotHasKey('frame', $config['sections'][2]);
        $this->assertArrayNotHasKey('frame', $config['sections'][3]);
        $this->assertCount(1, $result->warnings());

        $plain = $this->build($this->minimal([new DesignSection('frase', ['texto' => 'Hola'])]))->config;
        $this->assertStringNotContainsString('frame', json_encode($plain));
    }

    public function test_thread_travels_to_page_and_sections_and_invalid_values_warn(): void
    {
        $design = $this->minimal([
            new DesignSection('frase', ['texto' => 'Hola', 'hilo' => 'lacre']),
            new DesignSection('fecha', ['hilo' => 'Frente']),
            new DesignSection('cierre', ['hilo' => 'ninguno']),
        ]);
        $design->page = ['hilo' => 'liston'];
        $config = $this->build($design)->config;
        $this->assertSame('ribbon', $config['page']['thread']);
        $this->assertSame('pin', $config['sections'][0]['thread']);
        $this->assertSame('front', $config['sections'][1]['thread']);
        $this->assertArrayNotHasKey('thread', $config['sections'][2]);

        $bad = $this->minimal([new DesignSection('frase', ['texto' => 'Hola', 'hilo' => 'x'])]);
        $bad->page = ['hilo' => 'cinta'];
        $result = $this->build($bad);
        $this->assertSame([], $result->errors());
        $this->assertCount(2, $result->warnings());
        $this->assertStringNotContainsString('thread', json_encode($result->config));

        $none = $this->minimal([new DesignSection('frase', ['texto' => 'Hola'])]);
        $none->page = ['hilo' => 'ninguno'];
        $this->assertArrayNotHasKey('thread', $this->build($none)->config['page'] ?? []);
    }

    public function test_without_thread_the_config_is_identical_to_before(): void
    {
        $plain = $this->build($this->minimal([new DesignSection('frase', ['texto' => 'Hola'])]))->config;
        $empty = $this->minimal([new DesignSection('frase', ['texto' => 'Hola', 'hilo' => ''])]);
        $empty->page = ['hilo' => ''];
        $this->assertSame(json_encode($plain), json_encode($this->build($empty)->config));
        $this->assertStringNotContainsString('thread', json_encode($plain));
    }

    public function test_the_paper_sheet_slot_and_safe_zone_travel_to_the_section(): void
    {
        $this->assertSame(['slot' => 'sheet', 'label' => 'Lámina de papel'], Catalog::slots('frase')['lamina']);
        $this->assertArrayHasKey('lamina', Catalog::slots('lluvia_sobres'));

        $design = $this->minimal([new DesignSection('frase', [
            'texto' => 'Hola', 'variante' => 'lamina', 'imagen_lamina' => 'salon.webp',
            'zona_arriba' => '22', 'zona_izquierda' => '12.5', 'proporcion' => '0.72',
        ])]);
        $result = $this->build($design);
        $section = $result->config['sections'][0];

        $this->assertSame([], $result->errors());
        $this->assertSame([], $result->warnings());
        $this->assertSame('lamina', $section['variant']);
        $this->assertSame('https://ejemplo.test/media/nueva/salon.webp', $section['decor']['sheet']);
        $this->assertSame(['top' => 22.0, 'left' => 12.5, 'aspect' => 0.72], $section['sheet']);

        // Sin campos de zona, la sección no lleva `sheet`.
        $plain = $this->build($this->minimal([new DesignSection('frase', ['texto' => 'Hola'])]));
        $this->assertArrayNotHasKey('sheet', $plain->config['sections'][0]);
    }

    public function test_layer_photos_are_only_shaded_when_asked(): void
    {
        $result = $this->build($this->minimal([
            new DesignSection('capa', ['imagen' => 'salon.webp']),
            new DesignSection('capa', ['imagen' => 'salon.webp', 'oscurecer' => 'SI']),
            // El campo de antes ya no se lee y no avisa nada.
            new DesignSection('capa', ['imagen' => 'salon.webp', 'sin_oscurecer' => 'NO']),
        ]));
        [$normal, $shaded, $old] = $result->config['sections'];

        $this->assertSame([], $result->warnings());
        $this->assertTrue($normal['plain']);
        $this->assertArrayNotHasKey('plain', $shaded);
        $this->assertTrue($old['plain']);
    }

    public function test_the_safe_zone_is_validated(): void
    {
        $result = $this->build($this->minimal([new DesignSection('lluvia_sobres', [
            'texto' => 'x', 'zona_abajo' => '60', 'proporcion' => 'ancha',
        ])]), lenient: true);

        $this->assertCount(2, $result->errors());
        $this->assertStringContainsString('zona_abajo', $result->errors()[0]);
        $this->assertStringContainsString('proporcion', $result->errors()[1]);
    }

    public function test_unknown_fields_and_decor_are_warnings_not_errors(): void
    {
        $design = $this->minimal([new DesignSection('fecha', ['inventado' => 'x', 'imagen_sobre' => 'otro.webp'])], ['color_favorito' => 'azul']);

        $result = $this->build($design);

        $this->assertSame([], $result->errors());
        $this->assertCount(3, $result->warnings());
        $this->assertArrayNotHasKey('decor', $result->config['sections'][0]);
    }

    public function test_a_bad_time_zone_is_reported_instead_of_breaking_the_page(): void
    {
        $result = $this->build($this->minimal(event: ['zona_horaria' => 'Marte/Olympus']), lenient: true);

        $this->assertStringContainsString('zona_horaria', $result->errors()[0]);
        $this->assertSame('America/Mexico_City', $result->config['timezone']);
    }

    private const VIDEO_MEDIA = [
        'salon.webp' => 'https://ejemplo.test/media/nueva/salon.webp',
        'baile-1a2b.mp4' => 'https://ejemplo.test/media/nueva/baile-1a2b.mp4',
    ];

    public function test_video_from_youtube_carries_only_the_validated_parts(): void
    {
        $section = new DesignSection('video', ['fuente' => 'youtube', 'enlace' => 'https://youtu.be/dQw4w9WgXcQ?si=zzz', 'poster' => 'salon.webp', 'formato' => 'vertical']);

        $result = $this->build($this->minimal([$section]), media: self::VIDEO_MEDIA);

        $this->assertSame([], $result->errors());
        $entry = $result->config['sections'][0];
        $this->assertSame('video', $entry['type']);
        $this->assertSame([
            'source' => 'youtube',
            'format' => 'vertical',
            'network' => 'youtube',
            'kind' => 'video',
            'id' => 'dQw4w9WgXcQ',
            'url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            'embed' => 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
            'poster' => 'https://ejemplo.test/media/nueva/salon.webp',
        ], $entry['video']);
        // La URL que escribió la persona (con "si=zzz") no viaja en el config.
        $this->assertStringNotContainsString('zzz', json_encode($result->config));
    }

    public function test_video_from_a_library_mp4(): void
    {
        $ok = $this->build($this->minimal([new DesignSection('video', ['fuente' => 'archivo', 'archivo' => 'baile-1a2b.mp4'])]), media: self::VIDEO_MEDIA);
        $this->assertSame([], $ok->errors());
        $this->assertSame(['source' => 'file', 'format' => 'horizontal', 'file' => 'https://ejemplo.test/media/nueva/baile-1a2b.mp4'], $ok->config['sections'][0]['video']);

        // Una imagen, un archivo que no existe o una URL de afuera no son un MP4 de la biblioteca.
        foreach (['salon.webp', 'otro.mp4', 'https://evil.test/x.mp4'] as $bad) {
            $result = $this->build($this->minimal([new DesignSection('video', ['fuente' => 'archivo', 'archivo' => $bad])]), lenient: true, media: self::VIDEO_MEDIA);
            $this->assertStringContainsString('archivo', $result->errors()[0]);
            $this->assertArrayNotHasKey('video', $result->config['sections'][0]);
        }
    }

    public function test_video_and_post_links_are_validated(): void
    {
        foreach (['javascript:alert(1)', 'http://youtu.be/dQw4w9WgXcQ', 'https://vimeo.com/123456', 'https://youtube.com@evil.test/watch?v=dQw4w9WgXcQ'] as $bad) {
            $video = $this->build($this->minimal([new DesignSection('video', ['fuente' => 'youtube', 'enlace' => $bad])]), lenient: true);
            $this->assertStringContainsString('enlace', $video->errors()[0], $bad);
            $this->assertArrayNotHasKey('video', $video->config['sections'][0]);

            $post = $this->build($this->minimal([new DesignSection('publicacion', ['red' => 'instagram', 'enlace' => $bad])]), lenient: true);
            $this->assertStringContainsString('enlace', $post->errors()[0], $bad);
            $this->assertArrayNotHasKey('post', $post->config['sections'][0]);
        }
        // Un enlace de otra red que la elegida tampoco entra.
        $wrong = $this->build($this->minimal([new DesignSection('video', ['fuente' => 'instagram', 'enlace' => 'https://youtu.be/dQw4w9WgXcQ'])]), lenient: true);
        $this->assertNotSame([], $wrong->errors());
    }

    public function test_social_post_and_its_poster(): void
    {
        $section = new DesignSection('publicacion', ['red' => 'instagram', 'enlace' => 'https://www.instagram.com/reel/C8abcDEF123/?igsh=1', 'poster' => 'https://evil.test/p.jpg', 'texto' => 'Síguenos en Instagram']);

        $result = $this->build($this->minimal([$section]), media: self::VIDEO_MEDIA);

        $this->assertSame([], $result->errors());
        $entry = $result->config['sections'][0];
        $this->assertSame('social-post', $entry['type']);
        $this->assertSame('Síguenos en Instagram', $entry['text']);
        $this->assertSame(['network' => 'instagram', 'kind' => 'reel', 'id' => 'C8abcDEF123', 'url' => 'https://www.instagram.com/reel/C8abcDEF123/'], $entry['post']);
        // Una portada de afuera nunca llega al config (la fachada no pide nada a terceros).
        $this->assertCount(1, $result->warnings());
        $this->assertStringNotContainsString('evil.test', json_encode($result->config));
    }

    public function test_sections_without_link_or_file_have_nothing_to_show_and_no_error(): void
    {
        $result = $this->build($this->minimal([new DesignSection('video', []), new DesignSection('publicacion', [])]));

        $this->assertSame([], $result->errors());
        $this->assertArrayNotHasKey('video', $result->config['sections'][0]);
        $this->assertArrayNotHasKey('post', $result->config['sections'][1]);
    }

    public function test_album_days_are_clamped_and_sample_photos_only_show_in_a_demo(): void
    {
        $items = [['foto' => 'salon.webp'], ['foto' => 'salon.webp']];
        $section = fn (string $days) => new DesignSection('album', ['titulo' => 'Álbum', 'album_dias' => $days], $items);

        $result = $this->build($this->minimal([$section('99')]));
        $entry = $result->config['sections'][0];
        $this->assertSame('guest-album', $entry['type']);
        $this->assertSame(20, $entry['days']);
        $this->assertCount(1, $result->warnings());
        $this->assertArrayNotHasKey('photos', $entry, 'las fotos de ejemplo solo salen en una muestra');

        $this->assertSame(5, $this->build($this->minimal([$section('')]))->config['sections'][0]['days']);
        $this->assertSame(7, $this->build($this->minimal([$section('7')]))->config['sections'][0]['days']);

        $demo = $this->build($this->minimal([$section('7')]), ['demo' => 'SI'])->config['sections'][0];
        $this->assertCount(2, $demo['photos']);
    }

    public function test_music_can_be_heard_without_showing_its_player(): void
    {
        $music = fn (array $fields) => $this->build($this->minimal(
            [new DesignSection('musica', ['visible' => 'SI', ...$fields])],
            ['musica_audio' => 'c.mp3'],
        ))->config['sections'][0];

        $this->assertArrayNotHasKey('audio_only', $music([]));
        $this->assertArrayNotHasKey('audio_only', $music(['solo_audio' => 'NO']));
        $this->assertTrue($music(['solo_audio' => 'SI'])['audio_only']);
    }

    public function test_music_start_is_omitted_when_empty_or_zero_and_exposed_when_positive(): void
    {
        $base = $this->build($this->minimal(event: ['musica_audio' => 'c.mp3']));
        $zero = $this->build($this->minimal(event: ['musica_audio' => 'c.mp3', 'musica_inicio' => '0']));
        $this->assertSame([], $base->errors());
        $this->assertEquals($base->config, $zero->config);
        $this->assertArrayNotHasKey('start', $base->config['music']);

        // Sin poder leer el archivo no se inventa nada: solo se revisa el rango.
        $with = $this->build($this->minimal(event: ['musica_audio' => 'c.mp3', 'musica_inicio' => '45']));
        $this->assertSame([], $with->errors());
        $this->assertSame(45, $with->config['music']['start']);
    }

    public function test_music_start_rejects_negative_text_and_absurd_values(): void
    {
        foreach (['-5', 'abc', '4.5', '36001'] as $bad) {
            $result = $this->build($this->minimal(event: ['musica_audio' => 'c.mp3', 'musica_inicio' => $bad]));
            $this->assertCount(1, $result->errors(), $bad);
            $this->assertArrayNotHasKey('start', $result->config['music']);
        }
    }

    public function test_music_start_must_be_before_the_known_duration_of_the_mp3(): void
    {
        $dir = sys_get_temp_dir().'/ev-'.bin2hex(random_bytes(4));
        mkdir($dir.'/nueva/media', 0777, true);
        file_put_contents($dir.'/nueva/media/c.mp3', Mp3DurationTest::cbr(384)); // ~10 s
        config(['invitaciones.eventos_path' => $dir]);

        try {
            $event = ['musica_audio' => 'c.mp3'];
            $late = $this->build($this->minimal(event: [...$event, 'musica_inicio' => '10']));
            $this->assertStringContainsString('la canción dura 0:10; el inicio debe ser menor.', $late->errors()[0]);
            $this->assertArrayNotHasKey('start', $late->config['music']);

            $ok = $this->build($this->minimal(event: [...$event, 'musica_inicio' => '9']));
            $this->assertSame([], $ok->errors());
            $this->assertSame(9, $ok->config['music']['start']);

            $spotify = $this->build($this->minimal(event: [...$event, 'musica_inicio' => '99', 'musica_fuente' => 'archivo', 'spotify' => 'https://open.spotify.com/playlist/abc']));
            $this->assertNotSame([], $spotify->errors());
        } finally {
            unlink($dir.'/nueva/media/c.mp3');
            rmdir($dir.'/nueva/media');
            rmdir($dir.'/nueva');
            rmdir($dir);
        }
    }

    public function test_a_section_without_canvas_rows_carries_no_canvas_key(): void
    {
        $result = $this->build($this->fixture());
        foreach ($result->config['sections'] as $section) {
            $this->assertArrayNotHasKey('canvas', $section);
        }
    }

    public function test_the_canvas_carries_existing_and_free_elements_with_their_desktop_values(): void
    {
        $design = $this->minimal([new DesignSection('fecha', ['titulo' => 'Hola'], canvas: [
            ['objetivo' => 'texto:title:0', 'x' => '12,5', 'y' => '-3', 'rotacion' => '-15', 'escala' => '1.2', 'voltear_h' => 'SI', 'oculto' => 'NO', 'capa' => '2', 'e_x' => '40', 'e_oculto' => 'SI'],
            ['tipo' => 'texto', 'texto' => 'Hola', 'letra' => 'Great Vibes', 'tamano' => '6', 'alineacion' => 'centro', 'color' => '#abcdef', 'ancho' => '50', 'opacidad' => '80'],
            ['tipo' => 'imagen', 'imagen' => 'salon.webp', 'radio' => '10', 'borde' => '2'],
            ['tipo' => 'forma', 'forma' => 'circulo', 'color' => 'acento'],
        ])]);
        $result = $this->build($design);
        $canvas = $result->config['sections'][0]['canvas'];

        $this->assertSame([], $result->errors());
        $this->assertSame([], $result->warnings());
        $this->assertSame([
            'id' => 'lienzo-1', 'target' => 'texto:title:0', 'x' => 12.5, 'y' => -3.0, 'rotation' => -15.0, 'scale' => 1.2,
            'flip_h' => true, 'hidden' => false, 'layer' => 2, 'desktop' => ['x' => 40.0, 'hidden' => true],
        ], $canvas[0]);
        $this->assertSame(['id' => 'lienzo-2', 'kind' => 'text', 'text' => 'Hola', 'font' => 'Great Vibes', 'size' => 6.0, 'align' => 'center', 'color' => '#ABCDEF', 'width' => 50.0, 'opacity' => 80.0], $canvas[1]);
        $this->assertSame(['id' => 'lienzo-3', 'kind' => 'image', 'image' => 'https://ejemplo.test/media/nueva/salon.webp', 'radius' => 10.0, 'border' => 2.0], $canvas[2]);
        $this->assertSame('circle', $canvas[3]['shape']);
        $this->assertSame('accent', $canvas[3]['color']);
        $this->assertSame(['Great Vibes'], $result->config['extra_fonts']);
    }

    public function test_canvas_values_are_validated_like_the_rest(): void
    {
        $design = $this->minimal([new DesignSection('fecha', [], canvas: [
            ['objetivo' => 'texto:title:0', 'x' => '500', 'escala' => '0', 'opacidad' => '101', 'rotacion' => '400', 'voltear_h' => 'tal vez', 'capa' => '1.5', 'e_ancho' => '0'],
            ['objetivo' => 'cualquiera'],
            ['x' => '5'],
            ['tipo' => 'texto'],
            ['tipo' => 'forma', 'forma' => 'estrella'],
        ])]);
        $result = $this->build($design, lenient: true);

        $this->assertCount(11, $result->errors());
        $this->assertStringContainsString('lienzo-1 → x', $result->errors()[0]);
        $this->assertSame(['id' => 'lienzo-1', 'target' => 'texto:title:0'], $result->config['sections'][0]['canvas'][0]);
        $this->assertCount(1, $result->config['sections'][0]['canvas']);
    }

    public function test_the_canvas_carries_height_vertical_scale_and_removal(): void
    {
        $design = $this->minimal([new DesignSection('fecha', [], canvas: [
            ['tipo' => 'imagen', 'imagen' => 'salon.webp', 'ancho' => '40', 'alto' => '25,5', 'e_alto' => '30'],
            ['objetivo' => 'texto:title:0', 'escala' => '1.5', 'escala_y' => '0.8', 'e_escala_y' => '1', 'eliminado' => 'NO', 'e_eliminado' => 'SI'],
            ['objetivo' => 'imagen:0', 'eliminado' => 'SI'],
        ])]);
        $result = $this->build($design);
        $canvas = $result->config['sections'][0]['canvas'];

        $this->assertSame([], $result->errors());
        $this->assertSame(25.5, $canvas[0]['height']);
        $this->assertSame(['height' => 30.0], $canvas[0]['desktop']);
        $this->assertSame(0.8, $canvas[1]['scale_y']);
        $this->assertFalse($canvas[1]['removed']);
        $this->assertSame(['scale_y' => 1.0, 'removed' => true], $canvas[1]['desktop']);
        $this->assertTrue($canvas[2]['removed']);
    }

    public function test_height_and_vertical_scale_are_validated(): void
    {
        $design = $this->minimal([new DesignSection('fecha', [], canvas: [
            ['objetivo' => 'texto:title:0', 'alto' => '700', 'escala_y' => '9', 'eliminado' => 'quizá'],
        ])]);
        $result = $this->build($design, lenient: true);

        $this->assertCount(3, $result->errors());
        $this->assertSame(['id' => 'lienzo-1', 'target' => 'texto:title:0'], $result->config['sections'][0]['canvas'][0]);
    }

    public function test_the_envelope_that_opens_variant_reads_its_layers_and_the_sheet_placement(): void
    {
        $slots = Catalog::slots('lluvia_sobres');
        $this->assertSame('envelope_back', $slots['sobre_atras']['slot']);
        $this->assertSame('envelope_front', $slots['sobre_frente']['slot']);
        $this->assertSame('envelope_sheet', $slots['sobre_hoja']['slot']);

        $result = $this->build($this->minimal([new DesignSection('lluvia_sobres', [
            'variante' => 'sobre-imagen', 'cuenta' => '012345678901234567',
            'imagen_sobre_atras' => 'atras.webp', 'imagen_sobre_frente' => 'frente.webp', 'imagen_sobre_hoja' => 'hoja.webp',
            'hoja_x' => '45.6', 'hoja_y' => '53.7', 'hoja_ancho' => '76.7', 'hoja_giro' => '11.5',
        ])]));
        $section = $result->config['sections'][0];
        $this->assertSame([], $result->errors());
        $this->assertSame('sobre-imagen', $section['variant']);
        $this->assertSame(['x' => 45.6, 'y' => 53.7, 'width' => 76.7, 'tilt' => 11.5], $section['pull']);
        $this->assertArrayHasKey('envelope_back', $section['decor']);
        $this->assertArrayHasKey('envelope_front', $section['decor']);
        $this->assertArrayHasKey('envelope_sheet', $section['decor']);

        // Sin campos de hoja, la sección no lleva `pull`.
        $plain = $this->build($this->minimal([new DesignSection('lluvia_sobres', ['cuenta' => '1234'])]));
        $this->assertArrayNotHasKey('pull', $plain->config['sections'][0]);
    }

    public function test_the_closed_envelope_text_position_and_the_gestor_view_travel_in_pull(): void
    {
        $result = $this->build($this->minimal([new DesignSection('lluvia_sobres', [
            'variante' => 'sobre-imagen', 'cuenta' => '1234',
            'portada_x' => '48,5', 'portada_y' => '39', 'vista_gestor' => 'Abierto',
        ])]));
        $this->assertSame([], $result->errors());
        $this->assertSame(['cover_x' => 48.5, 'cover_y' => 39.0, 'view' => 'open'], $result->config['sections'][0]['pull']);

        $bad = $this->build($this->minimal([new DesignSection('lluvia_sobres', [
            'cuenta' => '1234', 'portada_x' => '120', 'vista_gestor' => 'raro',
        ])]), lenient: true);
        $this->assertCount(2, $bad->errors());
        $this->assertArrayNotHasKey('pull', $bad->config['sections'][0]);
    }

    public function test_the_catalog_hides_the_sheet_calibration_and_exposes_the_closed_text_blocks(): void
    {
        $fields = collect(Catalog::toArray()['sections'])->firstWhere('id', 'lluvia_sobres')['fields'];
        $byKey = collect($fields)->keyBy('key');
        foreach (['hoja_x', 'hoja_y', 'hoja_ancho', 'hoja_giro'] as $key) {
            $this->assertTrue($byKey[$key]['hidden']);
        }
        foreach (['portada_x', 'portada_y', 'vista_gestor'] as $key) {
            $this->assertArrayNotHasKey('hidden', $byKey[$key]);
        }
        $texts = collect(Catalog::toArray()['sections'])->firstWhere('id', 'lluvia_sobres')['texts'];
        $cover = collect($texts)->firstWhere('key', 'portada_titulo');
        $this->assertSame(['key' => 'portada_titulo', 'block' => 'covertitle', 'label' => 'Título del sobre cerrado', 'field' => 'titulo'], $cover);
        $this->assertArrayNotHasKey('field', collect($texts)->firstWhere('key', 'titulo'));
        $keys = collect(Catalog::toArray()['event_groups'])->flatMap(fn ($g) => collect($g['fields'])->pluck('key'));
        foreach (['tarjeta_diseno', 'tarjeta_marco', 'tarjeta_sello', 'tarjeta_zona_arriba', 'tarjeta_zona_derecha', 'tarjeta_zona_abajo', 'tarjeta_zona_izquierda'] as $key) {
            $this->assertContains($key, $keys);
        }
    }

    public function test_straight_sprig_fit_height_and_seal_travel_and_are_opt_in(): void
    {
        $design = $this->minimal([
            new DesignSection('frase', ['texto' => 'Hola', 'fondo' => 'salon.webp', 'fondo_ajuste' => 'completa', 'alto' => 'pantalla']),
            new DesignSection('bendicion', ['texto' => 'Hola', 'imagen_lacre' => 'salon.webp']),
        ]);
        $design->page = ['derecho' => 'SI', 'ramita' => 'salon.webp'];
        $result = $this->build($design);
        $config = $result->config;
        $this->assertSame([], $result->errors());
        $this->assertTrue($config['page']['straight']);
        $this->assertSame(self::MEDIA['salon.webp'], $config['page']['sprig']);
        $this->assertSame('contain', $config['sections'][0]['background']['fit']);
        $this->assertSame('screen', $config['sections'][0]['height']);
        $this->assertSame(self::MEDIA['salon.webp'], $config['sections'][1]['decor']['seal']);

        $none = $this->minimal([new DesignSection('frase', ['texto' => 'Hola'])]);
        $none->page = ['ramita' => 'ninguna'];
        $this->assertSame('none', $this->build($none)->config['page']['sprig']);

        $bad = $this->minimal([new DesignSection('frase', ['texto' => 'Hola', 'fondo_ajuste' => 'x'])]);
        $result = $this->build($bad);
        $this->assertStringContainsString('usa cubrir, mosaico o completa', json_encode($result->errors(), JSON_UNESCAPED_UNICODE));
    }

    public function test_without_straight_sprig_height_or_seal_the_config_is_identical_to_before(): void
    {
        $plain = $this->build($this->minimal([new DesignSection('frase', ['texto' => 'Hola'])]))->config;
        $empty = $this->minimal([new DesignSection('frase', ['texto' => 'Hola', 'alto' => '', 'fondo_ajuste' => ''])]);
        $empty->page = ['derecho' => '', 'ramita' => ''];
        $this->assertSame(json_encode($plain), json_encode($this->build($empty)->config));
        $json = json_encode($plain);
        foreach (['straight', 'sprig', 'height', 'seal'] as $word) {
            $this->assertStringNotContainsString($word, $json);
        }
    }

    public function test_petals_ornament_countdown_icons_and_stamp_travel_and_are_opt_in(): void
    {
        $design = $this->minimal([
            new DesignSection('fecha', ['cuenta' => 'NO', 'hora' => 'NO', 'adorno_arriba' => 'salon.webp']),
            new DesignSection('vestimenta', ['iconos' => 'SI']),
            new DesignSection('dedicatoria', ['imagen_estampilla' => 'salon.webp']),
            new DesignSection('confirmacion', ['imagen_lacre' => 'salon.webp']),
        ]);
        $design->page = ['petalos' => 'SI'];
        $result = $this->build($design);
        $config = $result->config;
        $this->assertSame([], $result->errors());
        $this->assertTrue($config['page']['petals']);
        $this->assertFalse($config['sections'][0]['countdown']);
        $this->assertFalse($config['sections'][0]['show_time']);
        $this->assertSame(self::MEDIA['salon.webp'], $config['sections'][0]['top_ornament']);
        $this->assertTrue($config['sections'][1]['icons']);
        $this->assertSame(self::MEDIA['salon.webp'], $config['sections'][2]['decor']['stamp']);
        $this->assertSame(self::MEDIA['salon.webp'], $config['sections'][3]['decor']['seal']);

        $plain = $this->build($this->minimal([new DesignSection('fecha', [])]))->config;
        $empty = $this->minimal([new DesignSection('fecha', ['cuenta' => '', 'adorno_arriba' => 'ninguna'])]);
        $empty->page = ['petalos' => ''];
        $this->assertSame(json_encode($plain), json_encode($this->build($empty)->config));
        $json = json_encode($plain);
        foreach (['petals', 'countdown', 'show_time', 'top_ornament', 'icons'] as $word) {
            $this->assertStringNotContainsString($word, $json);
        }
        $yes = $this->minimal([new DesignSection('fecha', ['cuenta' => 'SI'])]);
        $this->assertStringNotContainsString('countdown', json_encode($this->build($yes)->config));
    }

    public function test_star_petals_perforated_card_and_envelope_options_travel_and_are_opt_in(): void
    {
        $design = $this->minimal([
            new DesignSection('portada', ['variante' => 'sobre-forro', 'costura' => 'puntos', 'adornos' => 'celeste', 'forro' => 'estrellas', 'encabezado' => 'arriba']),
            new DesignSection('frase', ['texto' => 'Hola', 'tarjeta' => 'perforado']),
        ]);
        $design->page = ['petalos' => 'Estrellas', 'tarjeta' => 'perforado'];
        $result = $this->build($design);
        $config = $result->config;
        $this->assertSame([], $result->errors());
        $this->assertSame('stars', $config['page']['petals']);
        $this->assertSame('perforado', $config['page']['card']);
        $this->assertSame('dots', $config['sections'][0]['stitching']);
        $this->assertSame('celestial', $config['sections'][0]['ornaments']);
        $this->assertSame('stars', $config['sections'][0]['lining_pattern']);
        $this->assertSame('above', $config['sections'][0]['heading']);
        $this->assertSame('perforado', $config['sections'][1]['card']);

        $off = $this->build($this->minimal([
            new DesignSection('portada', ['costura' => 'ninguna', 'adornos' => 'ninguno', 'forro' => 'toile', 'encabezado' => 'ninguno']),
        ]))->config['sections'][0];
        $this->assertSame(['none', 'none', 'toile', 'none'], [$off['stitching'], $off['ornaments'], $off['lining_pattern'], $off['heading']]);

        $json = json_encode($this->build($this->minimal([new DesignSection('portada', ['costura' => '', 'adornos' => ''])]))->config);
        foreach (['petals', 'stitching', 'ornaments', 'lining_pattern', 'heading'] as $word) {
            $this->assertStringNotContainsString($word, $json);
        }
    }

    public function test_the_full_photo_option_travels_and_is_opt_in(): void
    {
        $hero = fn (string $value) => $this->build($this->minimal([new DesignSection('portada', ['foto_completa' => $value])]))->config['sections'][0];
        $this->assertTrue($hero('SI')['full_photo']);
        $this->assertFalse($hero('NO')['full_photo']);
        $this->assertArrayNotHasKey('full_photo', $hero(''));
    }

    public function test_the_photo_card_the_moonless_weather_and_turning_petals_off_travel_and_are_opt_in(): void
    {
        $design = $this->minimal([
            new DesignSection('portada', ['foto_tarjeta' => 'SI', 'imagen_sobre_bolsa' => 'ninguna', 'imagen_estrella' => 'ninguna']),
            new DesignSection('clima', ['sin_luna' => 'SI', 'visible' => 'NO']),
            new DesignSection('cierre', ['imagen_lacre' => 'sello.webp', 'imagen_sobre_cerrado' => 'ninguna']),
        ]);
        $design->page = ['petalos' => 'NO'];
        $result = $this->build($design);
        $sections = collect($result->config['sections']);
        $this->assertFalse($result->config['page']['petals']);
        $this->assertTrue($sections->firstWhere('type', 'hero-envelope')['photo_card']);
        $this->assertSame(['envelope_pocket' => null, 'star' => null], $sections->firstWhere('type', 'hero-envelope')['decor']);
        $this->assertArrayHasKey('seal', $sections->firstWhere('type', 'closing')['decor']);
        foreach ($result->issues as $issue) {
            $this->assertStringNotContainsString('adorno', $issue['message']);
        }

        $off = $this->build($this->minimal([new DesignSection('portada', ['foto_tarjeta' => 'NO'])]))->config['sections'][0];
        $this->assertFalse($off['photo_card']);
        $json = json_encode($this->build($this->minimal([new DesignSection('portada', ['foto_tarjeta' => ''])]))->config);
        foreach (['photo_card', 'no_moon', 'petals'] as $word) {
            $this->assertStringNotContainsString($word, $json);
        }
    }
}
