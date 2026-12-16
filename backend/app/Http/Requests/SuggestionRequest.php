<?php

namespace App\Http\Requests;

use App\Models\Suggestion;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SuggestionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'category' => ['required', Rule::in(Suggestion::CATEGORIES)],
            'message' => ['required', 'string', 'min:5', 'max:1000'],
            'email' => ['nullable', 'email', 'max:120'],
            'network' => ['nullable', Rule::in(Suggestion::NETWORKS)],
            // Campo trampa: invisible para las personas, los bots lo rellenan.
            'website' => ['prohibited'],
        ];
    }

    public function messages(): array
    {
        return [
            'message.required' => 'Escribe tu sugerencia.',
            'message.min' => 'La sugerencia es demasiado corta.',
            'message.max' => 'La sugerencia no puede pasar de 1000 caracteres.',
            'email.email' => 'El correo no es válido.',
        ];
    }
}
