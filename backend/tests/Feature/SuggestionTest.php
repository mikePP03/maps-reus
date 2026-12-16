<?php

namespace Tests\Feature;

use App\Mail\SuggestionReceived;
use App\Models\Suggestion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class SuggestionTest extends TestCase
{
    use RefreshDatabase;

    public function test_stores_a_suggestion(): void
    {
        $this->postJson('/api/v1/suggestions', [
            'category' => 'idea',
            'message' => 'Estaría bien ver los horarios de los festivos.',
            'email' => 'alguien@example.com',
            'network' => 'reus',
        ])->assertCreated()->assertJsonPath('success', true);

        $this->assertDatabaseHas('suggestions', ['category' => 'idea', 'network' => 'reus', 'email' => 'alguien@example.com', 'read_at' => null]);
    }

    public function test_validates_and_uses_the_api_envelope(): void
    {
        $this->postJson('/api/v1/suggestions', ['category' => 'spam', 'message' => 'no'])
            ->assertUnprocessable()
            ->assertJsonPath('success', false);

        $this->assertDatabaseCount('suggestions', 0);
    }

    public function test_rejects_bots_that_fill_the_honeypot(): void
    {
        $this->postJson('/api/v1/suggestions', ['category' => 'otro', 'message' => 'Compra seguidores baratos', 'website' => 'http://spam.example'])
            ->assertUnprocessable();

        $this->assertDatabaseCount('suggestions', 0);
    }

    public function test_is_rate_limited_per_ip(): void
    {
        $payload = ['category' => 'otro', 'message' => 'Una sugerencia cualquiera'];
        $this->postJson('/api/v1/suggestions', $payload)->assertCreated();
        $this->postJson('/api/v1/suggestions', $payload)->assertCreated();
        $this->postJson('/api/v1/suggestions', $payload)->assertTooManyRequests();
    }

    public function test_notifies_by_email_only_when_configured(): void
    {
        Mail::fake();
        $payload = ['category' => 'error', 'message' => 'La línea 10 no aparece en el mapa'];

        $this->postJson('/api/v1/suggestions', $payload)->assertCreated();
        Mail::assertNothingOutgoing();

        config(['services.suggestions.notify_email' => 'autor@example.com']);
        $this->postJson('/api/v1/suggestions', $payload)->assertCreated();
        Mail::assertSent(SuggestionReceived::class, fn ($mail) => $mail->hasTo('autor@example.com'));
    }

    public function test_list_command_shows_and_marks_suggestions_as_read(): void
    {
        Suggestion::create(['category' => 'idea', 'message' => 'Modo oscuro más claro', 'network' => 'camp-tarragona']);

        $this->artisan('suggestions:list', ['--unread' => true])
            ->expectsOutputToContain('Modo oscuro más claro')
            ->assertSuccessful();

        $this->assertNotNull(Suggestion::first()->read_at);
        $this->artisan('suggestions:list', ['--unread' => true])->expectsOutput('No hay sugerencias.');
    }
}
