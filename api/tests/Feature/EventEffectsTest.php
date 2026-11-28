<?php

namespace Tests\Feature;

use Tests\Concerns\CopiesEventFixtures;
use Tests\TestCase;

class EventEffectsTest extends TestCase
{
    use CopiesEventFixtures;

    public function test_the_new_effects_have_spanish_names_in_the_layout(): void
    {
        $this->copyEventFixtures();
        $this->appendLine('prueba', 'secciones.csv', '4,cuenta_regresiva,,,,,"destellos, cascada acercamiento",SI,,');

        $this->getJson('/api/public/events/prueba')
            ->assertOk()
            ->assertJsonPath('event.sections.3.effects', ['sparkle', 'cascade', 'ken-burns']);
    }

    public function test_new_sections_and_the_color_change_have_spanish_names(): void
    {
        $this->copyEventFixtures();
        $this->appendLine('prueba', 'secciones.csv', '4,vestimenta,,,,,"aparecer, cambio-de-color",SI,,');
        $this->appendLine('prueba', 'secciones.csv', '5,sin_niños,,,,,,SI,,');
        $this->appendLine('prueba', 'secciones.csv', '6,dedicatoria,,,,,colores,SI,,');

        $this->getJson('/api/public/events/prueba')
            ->assertOk()
            ->assertJsonPath('event.sections.3.type', 'dress-code')
            ->assertJsonPath('event.sections.3.effects', ['reveal', 'color-shift'])
            ->assertJsonPath('event.sections.4.type', 'no-kids')
            ->assertJsonPath('event.sections.5.type', 'dedications')
            ->assertJsonPath('event.sections.5.effects', ['color-shift']);
    }

    public function test_the_new_york_effects_have_spanish_names(): void
    {
        $this->copyEventFixtures();
        $this->appendLine('nueva', 'invitacion.csv', 'cierre,,visible,SI');
        $this->appendLine('nueva', 'invitacion.csv', 'cierre,,efectos,"horizonte, reflectores, luces, escarcha, reflejo, panorámica"');
        $this->appendLine('nueva', 'invitacion.csv', 'frase,,visible,SI');
        $this->appendLine('nueva', 'invitacion.csv', 'frase,,efectos,ciudad brillitos paneo');

        $sections = collect($this->getJson('/api/public/events/nueva')->assertOk()->json('event.sections'));

        $this->assertSame(
            ['skyline', 'searchlights', 'city-lights', 'glitter', 'sheen', 'pan'],
            $sections->firstWhere('type', 'closing')['effects'],
        );
        $this->assertSame(['skyline', 'glitter', 'pan'], $sections->firstWhere('type', 'quote')['effects']);
    }

    public function test_the_page_chooses_edges_buttons_confetti_metal_and_corners(): void
    {
        $this->copyEventFixtures();
        foreach ([
            'pagina,,orilla,Festón',
            'pagina,,botones,boleto',
            'pagina,,confeti,NO',
            'pagina,,metalico,SI',
            'pagina,,esquinas,deco',
            'frase,,visible,SI',
            'frase,,orilla,hoja',
            'cierre,,visible,SI',
            'cierre,,orilla,espiral',
        ] as $line) {
            $this->appendLine('nueva', 'invitacion.csv', $line);
        }

        $event = $this->getJson('/api/public/events/nueva')->assertOk()->json('event');

        $chosen = ['edge' => 'scallop', 'buttons' => 'ticket', 'confetti' => false, 'metal' => true, 'corners' => 'deco'];
        $page = array_intersect_key($event['page'], $chosen);
        ksort($chosen);
        ksort($page);
        $this->assertSame($chosen, $page);
        $sections = collect($event['sections']);
        $this->assertSame('torn', $sections->firstWhere('type', 'quote')['edge']);
        // Una que no existe se ignora (con aviso): la sección toma la de la página.
        $this->assertArrayNotHasKey('edge', $sections->firstWhere('type', 'closing'));
    }

    public function test_the_lace_and_fabric_effects_have_spanish_names(): void
    {
        $this->copyEventFixtures();
        foreach ([
            'cuenta_regresiva,,visible,SI',
            'cuenta_regresiva,,efectos,"encaje_giratorio encaje_ondulante encaje_dibujado foco foco_viaja perlas_destello satin_brillo"',
            'frase,,visible,SI',
            'frase,,efectos,"cortinaje_mece perlas_cuelgan petalos polvo_luz tul_respira bordado_aparece respira"',
            'cierre,,visible,SI',
            'cierre,,efectos,"luciernagas bordado saten"',
            'portada,,variante,sobre-central',
            'portada,,imagen_papel,ninguna',
        ] as $line) {
            $this->appendLine('nueva', 'invitacion.csv', $line);
        }

        $sections = collect($this->getJson('/api/public/events/nueva')->assertOk()->json('event.sections'));

        $this->assertSame(
            ['lace-spin', 'lace-wave', 'lace-draw', 'spotlight', 'spotlight-travel', 'pearl-glint', 'satin-sweep'],
            $sections->firstWhere('type', 'countdown')['effects'],
        );
        $this->assertSame(
            ['drape-sway', 'pearl-strands', 'petals', 'light-dust', 'tulle-breathe', 'stitch-in', 'breathe'],
            $sections->firstWhere('type', 'quote')['effects'],
        );
        $this->assertSame(['light-dust', 'stitch-in', 'satin-sweep'], $sections->firstWhere('type', 'closing')['effects']);
        $hero = $sections->firstWhere('type', 'hero-envelope');
        $this->assertSame('sobre-central', $hero['variant']);
        $this->assertNull($hero['decor']['paper'] ?? null);
    }

    public function test_the_ribbon_envelope_is_a_cover_design(): void
    {
        $this->copyEventFixtures();
        $this->appendLine('nueva', 'invitacion.csv', 'portada,,variante,sobre-liston');

        $hero = collect($this->getJson('/api/public/events/nueva')->assertOk()->json('event.sections'))
            ->firstWhere('type', 'hero-envelope');

        $this->assertSame('sobre-liston', $hero['variant']);
    }

    public function test_the_lined_envelope_is_a_cover_design_with_its_own_color_and_no_page_paper(): void
    {
        $this->copyEventFixtures();
        $this->appendLine('nueva', 'invitacion.csv', 'portada,,variante,sobre-forro');
        $this->appendLine('nueva', 'invitacion.csv', 'colores,,sobre,#C9999C');
        $this->appendLine('nueva', 'invitacion.csv', 'pagina,,fondo,ninguna');

        $event = $this->getJson('/api/public/events/nueva')->assertOk()->json('event');
        $hero = collect($event['sections'])->firstWhere('type', 'hero-envelope');

        $this->assertSame('sobre-forro', $hero['variant']);
        $this->assertSame('#C9999C', $event['palette']['envelope'] ?? null);
        $this->assertSame('', $event['page']['image']);
    }

    public function test_the_ribbon_closing_carries_its_photo_and_the_jewel_box_is_a_gifts_design(): void
    {
        $this->copyEventFixtures();
        $this->appendLine('nueva', 'invitacion.csv', 'cierre,,variante,liston');
        $this->appendLine('nueva', 'invitacion.csv', 'cierre,,imagen,cierre.webp');
        $this->appendLine('nueva', 'invitacion.csv', 'mesa_regalos,,variante,joyero');

        $sections = collect($this->getJson('/api/public/events/nueva')->assertOk()->json('event.sections'));
        $closing = $sections->firstWhere('type', 'closing');
        $gifts = $sections->firstWhere('type', 'gifts');

        $this->assertSame('liston', $closing['variant']);
        $this->assertSame('cierre.webp', $closing['image']);
        $this->assertSame('joyero', $gifts['variant'] ?? null);
    }

    public function test_lace_ribbon_texture_and_veil_options(): void
    {
        $this->copyEventFixtures();
        foreach ([
            'pagina,,orilla,encaje',
            'pagina,,botones,listón',
            'pagina,,esquinas,encaje',
            'pagina,,textura,terciopelo',
            'portada,,variante,telon',
            'portada,,imagen_paisaje,ninguna',
            'frase,,visible,SI',
            'frase,,efectos,velo',
            'frase,,orilla,encaje',
        ] as $line) {
            $this->appendLine('nueva', 'invitacion.csv', $line);
        }

        $event = $this->getJson('/api/public/events/nueva')->assertOk()->json('event');

        $this->assertSame('lace', $event['page']['edge']);
        $this->assertSame('ribbon', $event['page']['buttons']);
        $this->assertSame('lace', $event['page']['corners']);
        $this->assertSame('velvet', $event['page']['texture']);
        $sections = collect($event['sections']);
        $this->assertSame('telon', $sections->firstWhere('type', 'hero-envelope')['variant']);
        $this->assertSame(['veil'], $sections->firstWhere('type', 'quote')['effects']);
        $this->assertSame('lace', $sections->firstWhere('type', 'quote')['edge']);
    }

    public function test_fiesta_page_options_and_effects(): void
    {
        $this->copyEventFixtures();
        foreach ([
            'pagina,,orilla,picado',
            'pagina,,botones,talavera',
            'pagina,,esquinas,flores',
            'pagina,,textura,amate',
            'cuenta_regresiva,,visible,SI',
            'cuenta_regresiva,,efectos,"banderines petalos_cempasuchil flores_brotan corazon_late notas sarape azulejos_voltean mariachis"',
            'frase,,visible,SI',
            'frase,,efectos,"papel_picado cempasuchil"',
            'frase,,orilla,picado',
        ] as $line) {
            $this->appendLine('nueva', 'invitacion.csv', $line);
        }

        $event = $this->getJson('/api/public/events/nueva')->assertOk()->json('event');

        $this->assertSame('picado', $event['page']['edge']);
        $this->assertSame('talavera', $event['page']['buttons']);
        $this->assertSame('flowers', $event['page']['corners']);
        $this->assertSame('amate', $event['page']['texture']);
        $sections = collect($event['sections']);
        $this->assertSame(
            ['papel-picado', 'marigold', 'bloom', 'heartbeat', 'music-notes', 'sarape-drift', 'tile-flip', 'mariachi-band'],
            $sections->firstWhere('type', 'countdown')['effects'],
        );
        $this->assertSame(['papel-picado', 'marigold'], $sections->firstWhere('type', 'quote')['effects']);
        $this->assertSame('picado', $sections->firstWhere('type', 'quote')['edge']);
    }

    public function test_arrullo_page_options_and_pattern(): void
    {
        $this->copyEventFixtures();
        foreach ([
            'pagina,,orilla,holan',
            'pagina,,botones,lazo',
            'pagina,,esquinas,ramitas',
            'pagina,,textura,acuarela',
            'pagina,,estampado,rayas',
            'frase,,visible,SI',
            'frase,,orilla,holan',
            'frase,,estampado,vichy_arriba',
            'cierre,,visible,SI',
            'cierre,,estampado,tartán',
        ] as $line) {
            $this->appendLine('nueva', 'invitacion.csv', $line);
        }

        $event = $this->getJson('/api/public/events/nueva')->assertOk()->json('event');

        $this->assertSame('ruffle', $event['page']['edge']);
        $this->assertSame('bow', $event['page']['buttons']);
        $this->assertSame('sprigs', $event['page']['corners']);
        $this->assertSame('watercolor', $event['page']['texture']);
        $this->assertSame('stripes', $event['page']['pattern']);
        $sections = collect($event['sections']);
        $this->assertSame('ruffle', $sections->firstWhere('type', 'quote')['edge']);
        $this->assertSame('gingham-top', $sections->firstWhere('type', 'quote')['pattern']);
        // Uno que no existe se ignora (con aviso): la sección toma el de la página.
        $this->assertArrayNotHasKey('pattern', $sections->firstWhere('type', 'closing'));
    }

    public function test_arrullo_effects_and_aliases(): void
    {
        $this->copyEventFixtures();
        foreach ([
            'cuenta_regresiva,,visible,SI',
            'cuenta_regresiva,,efectos,"globos listones lazo nubes movil_cuna margaritas burbujas ganso"',
            'frase,,visible,SI',
            'frase,,efectos,"lazo_se_ata movil gansito cosas_bebe"',
            'cierre,,visible,SI',
            'cierre,,efectos,"guirnalda ciguenas juguetes hilera_bebe"',
        ] as $line) {
            $this->appendLine('nueva', 'invitacion.csv', $line);
        }

        $sections = collect($this->getJson('/api/public/events/nueva')->assertOk()->json('event.sections'));

        $this->assertSame(
            ['balloons', 'ribbon-curls', 'bow-tie', 'clouds', 'crib-mobile', 'daisies', 'bubbles', 'goose-walk'],
            $sections->firstWhere('type', 'countdown')['effects'],
        );
        $this->assertSame(['bow-tie', 'crib-mobile', 'goose-walk', 'baby-icons'], $sections->firstWhere('type', 'quote')['effects']);
        $this->assertSame(['garland', 'stork-flight', 'baby-icons', 'baby-strip'], $sections->firstWhere('type', 'closing')['effects']);
    }

    public function test_encaje_section_variants_pass_through(): void
    {
        $this->copyEventFixtures();
        foreach ([
            'fecha,,visible,SI', 'fecha,,variante,calendario',
            'foto,1,visible,SI', 'foto,1,variante,camafeo',
            'cuenta_regresiva,,visible,SI', 'cuenta_regresiva,,variante,corazon',
            'cierre,,visible,SI', 'cierre,,variante,bordado', 'cierre,,imagen_tela,ninguna',
        ] as $line) {
            $this->appendLine('nueva', 'invitacion.csv', $line);
        }

        $sections = collect($this->getJson('/api/public/events/nueva')->assertOk()->json('event.sections'));

        $this->assertSame('calendario', $sections->firstWhere('type', 'save-the-date')['variant']);
        $this->assertSame('corazon', $sections->firstWhere('type', 'countdown')['variant']);
        $closing = $sections->firstWhere('type', 'closing');
        $this->assertSame('bordado', $closing['variant']);
        $this->assertNull($closing['decor']['cloth']);
    }

    public function test_blend_and_disco_effects_and_a_blended_page(): void
    {
        $this->copyEventFixtures();
        $this->appendLine('nueva', 'invitacion.csv', 'cierre,,visible,SI');
        $this->appendLine('nueva', 'invitacion.csv', 'cierre,,efectos,"difuminar, bola_disco, luces_disco"');
        $this->appendLine('nueva', 'invitacion.csv', 'frase,,visible,SI');
        $this->appendLine('nueva', 'invitacion.csv', 'frase,,efectos,sin_cortes disco reflejos_disco');

        $event = $this->getJson('/api/public/events/nueva')->assertOk()->json('event');
        $sections = collect($event['sections']);
        $this->assertSame(['blend', 'disco-ball', 'disco-lights'], $sections->firstWhere('type', 'closing')['effects']);
        $this->assertSame(['blend', 'disco-ball', 'disco-lights'], $sections->firstWhere('type', 'quote')['effects']);
        $this->assertArrayNotHasKey('blend', $event['page'] ?? []);

        // "Secciones difuminadas" en la página: todas se funden (la web les pone el efecto).
        $this->appendLine('nueva', 'invitacion.csv', 'pagina,,difuminar,SI');
        $this->assertTrue($this->getJson('/api/public/events/nueva')->assertOk()->json('event.page.blend'));
    }

    public function test_page_background_tile_is_optional_and_validated(): void
    {
        $this->copyEventFixtures();
        $this->assertArrayNotHasKey('background_tile', $this->getJson('/api/public/events/nueva')->assertOk()->json('event.page') ?? []);

        $this->appendLine('nueva', 'invitacion.csv', 'pagina,,fondo_mosaico,SI');
        $this->assertSame(320, $this->getJson('/api/public/events/nueva')->assertOk()->json('event.page.background_tile'));

        $this->appendLine('nueva', 'invitacion.csv', 'pagina,,fondo_mosaico,240');
        $this->assertSame(240, $this->getJson('/api/public/events/nueva')->assertOk()->json('event.page.background_tile'));

        $this->appendLine('nueva', 'invitacion.csv', 'pagina,,fondo_mosaico,5');
        $this->assertArrayNotHasKey('background_tile', $this->getJson('/api/public/events/nueva')->assertOk()->json('event.page') ?? []);
    }
}
