<?php

namespace App\Services\Invitations;

use App\Services\Csv\CsvFile;
use App\Services\Design\Normalizer;

/**
 * Avisos que saltan al abrir la invitación personal (/i/), en ajustes.csv: `avisos_max`
 * (cuántos permite quien administra; vacío = ninguno) y `aviso_N_tipo` / `aviso_N_texto`
 * (los arma el cliente en su panel a partir de las plantillas, en el orden en que salen).
 * El ajuste anterior (`aviso_fecha_limite` + `aviso_fecha_texto`) se lee como un solo
 * aviso de confirmación mientras nadie guarde en el formato nuevo.
 */
final class Notices
{
    public const MAX = 5;

    public const MAX_LENGTH = 160;

    public const DEADLINE = 'confirmacion';

    /** Texto del aviso de la fecha límite; {cuando} se vuelve "hoy", "mañana" o "en N días". */
    public const DEADLINE_TEXT = 'Recuerda que {cuando} es la fecha límite para confirmar tu asistencia';

    public const DEADLINE_SLOT = '{cuando}';

    /** Las plantillas del panel: tipo → nombre y texto con el que empieza. */
    public const TEMPLATES = [
        self::DEADLINE => ['label' => 'Recordatorio de confirmación', 'default' => self::DEADLINE_TEXT],
        'vestimenta' => ['label' => 'Dresscode', 'default' => 'Recuerda que el dresscode es formal, gracias'],
        'ubicacion' => ['label' => 'Ubicación', 'default' => 'Recuerda revisar la ubicación del evento en tu invitación'],
        'personalizable' => ['label' => 'Personalizable', 'default' => ''],
    ];

    /** @param  array<string, string>  $settings */
    public static function max(array $settings): int
    {
        $max = $settings['avisos_max'] ?? '';
        if ($max !== '') {
            return min(self::MAX, max(0, (int) $max));
        }

        return self::legacy($settings) ? 1 : 0;
    }

    /**
     * Los avisos guardados que caben en el máximo.
     *
     * @param  array<string, string>  $settings
     * @return list<array{kind: string, text: string}>
     */
    public static function items(array $settings): array
    {
        return array_slice(self::stored($settings), 0, self::max($settings));
    }

    /**
     * Ajustes a escribir cuando quien administra cambia cuántos avisos permite.
     *
     * @param  array<string, string>  $settings
     * @return array<string, string|null>
     */
    public static function maxChanges(array $settings, int $max): array
    {
        // El aviso del ajuste anterior pasa al formato nuevo para no perder su texto.
        $items = self::legacy($settings) ? self::itemChanges(self::stored($settings)) : [];

        return ['avisos_max' => $max > 0 ? (string) $max : null, 'aviso_fecha_limite' => null] + $items;
    }

    /**
     * Ajustes a escribir cuando el cliente guarda sus avisos.
     *
     * @param  list<array{kind: string, text: string}>  $items
     * @return array<string, string|null>
     */
    public static function itemChanges(array $items): array
    {
        $changes = ['aviso_fecha_texto' => null];
        for ($i = 0; $i < self::MAX; $i++) {
            $n = $i + 1;
            $changes["aviso_{$n}_tipo"] = $items[$i]['kind'] ?? null;
            $changes["aviso_{$n}_texto"] = isset($items[$i]) ? CsvFile::safe($items[$i]['text']) : null;
        }

        return $changes;
    }

    /** @param  array<string, string>  $settings */
    private static function legacy(array $settings): bool
    {
        return ($settings['avisos_max'] ?? '') === '' && Normalizer::yes($settings['aviso_fecha_limite'] ?? '');
    }

    /**
     * @param  array<string, string>  $settings
     * @return list<array{kind: string, text: string}>
     */
    private static function stored(array $settings): array
    {
        $items = [];
        for ($n = 1; $n <= self::MAX; $n++) {
            $kind = $settings["aviso_{$n}_tipo"] ?? '';
            $text = CsvFile::unsafe($settings["aviso_{$n}_texto"] ?? '');
            if (isset(self::TEMPLATES[$kind]) && $text !== '') {
                $items[] = ['kind' => $kind, 'text' => $text];
            }
        }
        if ($items === [] && self::legacy($settings)) {
            $text = CsvFile::unsafe($settings['aviso_fecha_texto'] ?? '') ?: self::DEADLINE_TEXT;

            return [['kind' => self::DEADLINE, 'text' => $text]];
        }

        return $items;
    }
}
