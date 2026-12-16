<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SuggestionRequest;
use App\Mail\SuggestionReceived;
use App\Models\Suggestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SuggestionController extends Controller
{
    public function store(SuggestionRequest $request): JsonResponse
    {
        $suggestion = Suggestion::create($request->safe()->only(['category', 'message', 'email', 'network']));
        $this->notify($suggestion);

        return response()->json(['success' => true, 'data' => ['id' => $suggestion->id], 'meta' => (object) []], 201);
    }

    /** Aviso por correo si SUGGESTIONS_NOTIFY_EMAIL está configurado; si falla, la sugerencia ya está guardada. */
    private function notify(Suggestion $suggestion): void
    {
        $to = config('services.suggestions.notify_email');
        if (! $to) {
            return;
        }
        try {
            Mail::to($to)->send(new SuggestionReceived($suggestion));
        } catch (Throwable $exception) {
            Log::warning('No se pudo enviar el aviso de sugerencia', ['id' => $suggestion->id, 'error' => $exception->getMessage()]);
        }
    }
}
