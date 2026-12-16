<?php

namespace App\Mail;

use App\Models\Suggestion;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Aviso al autor de una sugerencia nueva en el buzón. */
class SuggestionReceived extends Mailable
{
    public function __construct(public Suggestion $suggestion) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Nueva sugerencia #{$this->suggestion->id} ({$this->suggestion->category})");
    }

    public function content(): Content
    {
        $s = $this->suggestion;
        $rows = [
            'Categoría' => $s->category,
            'Red' => $s->network ?? '—',
            'Correo' => $s->email ?? '—',
        ];
        $html = '';
        foreach ($rows as $label => $value) {
            $html .= '<p><strong>'.e($label).':</strong> '.e($value).'</p>';
        }
        $html .= '<p>'.nl2br(e($s->message)).'</p>';

        return new Content(htmlString: $html);
    }
}
