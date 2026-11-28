<?php

namespace App\Http\Controllers\Manager;

use App\Http\Controllers\Controller;
use App\Services\Design\DesignFactory;
use App\Services\Design\InvitationConfigBuilder;
use App\Services\Invitations\EventSettings;
use App\Services\Invitations\Notices;
use App\Services\Layout\EventRepository;
use App\Services\Manager\ConfirmationRequired;
use App\Services\Manager\DesignPayload;
use App\Services\Manager\EventTrash;
use App\Services\Manager\ManagerAccess;
use App\Services\Manager\ManagerAuth;
use App\Services\Manager\ManagerEvents;
use App\Services\Manager\ManagerUsers;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use RuntimeException;

/** Eventos y plantillas: la lista, crear (en blanco o copiando), los ajustes al instante y eliminar. */
class EventController extends Controller
{
    /**
     * GET /api/manager/events — las que ve esta persona (quien administra, todas) y sus datos
     * al día (otra persona pudo cambiar su nombre o su rol): el inicio no pide /me aparte.
     */
    public function index(Request $request, ManagerEvents $events): JsonResponse
    {
        $user = $request->attributes->get(ManagerAuth::ATTRIBUTE);

        return response()->json(['events' => $events->list($user), 'user' => ManagerUsers::present($user)]);
    }

    /**
     * POST /api/manager/events — { slug, source: blank|event, from?, template?, event?: {tipo, festejada, inicia…} }
     * 201 { slug, panel_password } · 409 ya existe · 422 datos inválidos.
     */
    public function store(Request $request, EventRepository $events, DesignFactory $factory, ManagerAccess $access): JsonResponse
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'regex:/^[a-z0-9][a-z0-9-]{1,59}$/', Rule::notIn(DesignFactory::RESERVED_SLUGS)],
            'source' => ['required', Rule::in(['blank', 'event'])],
            'from' => ['required_if:source,event', 'nullable', 'string', 'regex:/^[a-z0-9][a-z0-9-]{1,59}$/'],
            'template' => ['sometimes', 'boolean'],
            'event' => ['sometimes', 'array'],
            'event.tipo' => ['nullable', Rule::in(['xv', 'boda', 'graduacion', 'bautizo', 'baby_shower', 'cumple', 'otro'])],
            'event.festejada' => ['nullable', 'string', 'max:120'],
            'event.festejada_corto' => ['nullable', 'string', 'max:40'],
            'event.pareja' => ['nullable', 'string', 'max:120'],
            'event.titulo' => ['nullable', 'string', 'max:120'],
            'event.inicia' => ['nullable', 'date_format:Y-m-d H:i'],
        ], [
            'slug.required' => 'Escribe la dirección de la invitación.',
            'slug.regex' => 'La dirección solo lleva minúsculas, números y guiones (por ejemplo xv-ana).',
            'slug.not_in' => 'Esa dirección está reservada; elige otra.',
            'from.required_if' => 'Elige de qué evento o plantilla copiar.',
            'from.*' => 'Elige de qué evento o plantilla copiar.',
            'event.tipo.in' => 'Elige el tipo de evento.',
            'event.inicia.date_format' => 'Escribe la fecha y la hora del evento.',
            'event.*.max' => 'Ese texto es demasiado largo.',
        ]);

        if ($events->path($data['slug']) !== null) {
            return response()->json([
                'message' => 'Ya existe una invitación con esa dirección.',
                'errors' => ['slug' => ['Ya existe una invitación con esa dirección.']],
            ], 409);
        }
        $from = $data['source'] === 'event' ? (string) $data['from'] : null;
        if ($from !== null && $events->path($from) !== null && ! $access->can($request->attributes->get(ManagerAuth::ATTRIBUTE), $from)) {
            return response()->json(['message' => 'Esa invitación no está asignada a ti: no la puedes copiar.'], 403);
        }
        try {
            $created = $factory->create(
                $data['slug'],
                $data['source'] === 'event' ? $data['from'] : null,
                (bool) ($data['template'] ?? false),
                array_map(fn ($v) => (string) $v, array_filter($data['event'] ?? [], fn ($v) => $v !== null)),
                by: ManagerAuth::actor($request),
            );
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json($created, 201);
    }

    /**
     * PUT /api/manager/events/{slug}/settings — { panel_password?, published?, people?, owner_deadline?, deadline_changes?, whatsapp_reminders?, whatsapp_cap? }
     * Aplica al instante (no pasa por "Publicar"). panel_password null quita la clave (el
     * panel se apaga). Solo quien administra cambia people (quién la ve en el gestor) y lo
     * que movió el cliente desde su panel: owner_deadline null quita su fecha límite (vuelve
     * la de la invitación) y deadline_changes dice cuántos de sus cambios ya usó. Los recordatorios por
     * WhatsApp (whatsapp_reminders y su tope whatsapp_cap) también son solo de quien administra.
     */
    public function settings(Request $request, string $slug, EventRepository $events, EventSettings $settings, DesignPayload $payload, ManagerUsers $users): JsonResponse
    {
        $dir = $events->path($slug);
        if ($dir === null) {
            return response()->json(['message' => 'Evento no encontrado.'], 404);
        }
        $data = $request->validate([
            'panel_password' => ['sometimes', 'nullable', 'string', 'min:'.InvitationConfigBuilder::MIN_PANEL_PASSWORD, 'max:64', 'regex:/^[\x21-\x7E]+$/'],
            'published' => ['sometimes', 'boolean'],
            'people' => ['sometimes', 'array', 'max:100'],
            'people.*' => ['string', 'max:60'],
            'owner_deadline' => ['sometimes', 'nullable'],
            'deadline_changes' => ['sometimes', 'integer', 'min:0', 'max:'.EventSettings::MAX_DEADLINE_CHANGES],
            'whatsapp_reminders' => ['sometimes', 'boolean'],
            'whatsapp_cap' => ['sometimes', 'integer', 'min:1', 'max:5000'],
            'notices_max' => ['sometimes', 'integer', 'min:0', 'max:'.Notices::MAX],
        ], [
            'panel_password.min' => 'La clave del panel lleva al menos '.InvitationConfigBuilder::MIN_PANEL_PASSWORD.' caracteres.',
            'panel_password.regex' => 'La clave del panel no lleva espacios ni acentos: solo letras, números y símbolos.',
            'panel_password.*' => 'La clave del panel lleva de '.InvitationConfigBuilder::MIN_PANEL_PASSWORD.' a 64 caracteres, sin espacios.',
            'published.*' => 'Elige si la invitación se ve.',
            'people.*' => 'Elige a las personas de la lista.',
            'whatsapp_reminders.*' => 'Elige si los recordatorios por WhatsApp están activos.',
            'notices_max.*' => 'Los avisos permitidos van de 0 a '.Notices::MAX.'.',
            'whatsapp_cap.*' => 'El tope de mensajes va de 1 a 5000.',
            'deadline_changes.*' => 'Los cambios de fecha del cliente van de 0 a '.EventSettings::MAX_DEADLINE_CHANGES.'.',
        ]);
        $me = $request->attributes->get(ManagerAuth::ATTRIBUTE);
        if (array_key_exists('people', $data) && ($me['rol'] ?? '') !== 'admin') {
            return response()->json(['message' => 'Solo quien administra el gestor asigna las invitaciones.'], 403);
        }
        if ((array_key_exists('whatsapp_reminders', $data) || array_key_exists('whatsapp_cap', $data)) && ($me['rol'] ?? '') !== 'admin') {
            return response()->json(['message' => 'Solo quien administra el gestor maneja los recordatorios por WhatsApp.'], 403);
        }
        if ((array_key_exists('owner_deadline', $data) || array_key_exists('deadline_changes', $data) || array_key_exists('notices_max', $data)) && ($me['rol'] ?? '') !== 'admin') {
            return response()->json(['message' => 'Solo quien administra el gestor cambia lo que el cliente movió en su panel.'], 403);
        }
        // Una fecha nueva va en la invitación (y se publica, con sus revisiones): aquí solo se quita la del cliente.
        if (($data['owner_deadline'] ?? null) !== null) {
            $message = 'Aquí solo se quita la fecha del cliente; para poner otra, cámbiala en Confirmaciones y publica.';

            return response()->json(['message' => $message, 'errors' => ['owner_deadline' => [$message]]], 422);
        }
        foreach ($data['people'] ?? [] as $username) {
            if ($users->find($username) === null) {
                return response()->json([
                    'message' => "No existe la persona {$username}.",
                    'errors' => ['people' => ["No existe la persona {$username}."]],
                ], 422);
            }
        }

        if ($events->isTemplate($slug) && (array_key_exists('panel_password', $data) || ($data['published'] ?? false))) {
            return response()->json(['message' => 'Una plantilla no se publica ni tiene panel del cliente.'], 422);
        }

        // Si la clave también está escrita en el diseño (el layout anterior, o a mano en
        // invitacion.csv), quitarla de ajustes.csv no apagaría el panel.
        if (array_key_exists('panel_password', $data) && $data['panel_password'] === null
            && trim((string) $events->layoutValue($slug, 'clave_panel')) !== '') {
            return response()->json(['message' => 'La clave de esta invitación está escrita en su archivo de diseño (el layout anterior o invitacion.csv): quítala de ahí para apagar el panel.'], 422);
        }

        $changes = [];
        if (array_key_exists('panel_password', $data)) {
            $changes['clave_panel'] = $data['panel_password'];
        }
        if (array_key_exists('owner_deadline', $data)) {
            $changes['rsvp_limite'] = null;
        }
        if (array_key_exists('deadline_changes', $data)) {
            $changes['rsvp_limite_cambios'] = $data['deadline_changes'] > 0 ? (string) $data['deadline_changes'] : null;
        }
        if (array_key_exists('notices_max', $data)) {
            $changes += Notices::maxChanges($events->settings($slug), (int) $data['notices_max']);
        }
        if (array_key_exists('whatsapp_reminders', $data)) {
            $changes['whatsapp_recordatorios'] = $data['whatsapp_reminders'] ? 'SI' : null;
        }
        if (array_key_exists('whatsapp_cap', $data)) {
            $changes['whatsapp_tope'] = (string) $data['whatsapp_cap'];
        }
        if (array_key_exists('published', $data)) {
            $changes['publicado'] = $data['published'] ? 'SI' : 'NO';
        }
        if (array_key_exists('people', $data)) {
            $changes[ManagerAccess::SETTING] = ManagerAccess::format(array_map(ManagerUsers::normalize(...), $data['people'])) ?: null;
        }
        $settings->put($dir, $changes, CarbonImmutable::now(), ManagerAuth::actor($request));
        $events->forget($slug);

        return response()->json(['settings' => $payload->settings($slug)]);
    }

    /**
     * DELETE /api/manager/events/{slug} — { confirm? } — solo quien administra. La carpeta
     * pasa completa a la papelera del gestor (_gestor/papelera/), no se borra. Una invitación
     * visible, con enlaces o con confirmaciones pide `confirm` = su dirección.
     * 200 { deleted } · 404 no existe · 422 falta confirmar (errors.confirm) o no se pudo.
     */
    public function destroy(Request $request, string $slug, EventRepository $events, EventTrash $trash): JsonResponse
    {
        if ($events->path($slug) === null) {
            return response()->json(['message' => 'Esa invitación ya no existe.'], 404);
        }
        $data = $request->validate(['confirm' => ['sometimes', 'nullable', 'string', 'max:80']]);
        try {
            $trash->discard($slug, ManagerAuth::actor($request), CarbonImmutable::now(), $data['confirm'] ?? null);
        } catch (ConfirmationRequired $e) {
            return response()->json(['message' => $e->getMessage(), 'errors' => ['confirm' => [$e->getMessage()]]], 422);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json(['deleted' => $slug]);
    }
}
