<?php

namespace App\Console\Commands;

use App\Models\Suggestion;
use Illuminate\Console\Command;

/** Muestra las sugerencias del buzón, las más recientes primero, y las marca como leídas. */
class ListSuggestions extends Command
{
    protected $signature = 'suggestions:list
        {--unread : Solo las no leídas}
        {--limit=20 : Cuántas mostrar}';

    protected $description = 'Lista las sugerencias del buzón y las marca como leídas';

    public function handle(): int
    {
        $suggestions = Suggestion::query()
            ->when($this->option('unread'), fn ($query) => $query->whereNull('read_at'))
            ->latest('id')
            ->limit(max(1, (int) $this->option('limit')))
            ->get();

        if ($suggestions->isEmpty()) {
            $this->info('No hay sugerencias.');

            return self::SUCCESS;
        }

        foreach ($suggestions as $suggestion) {
            $this->line(sprintf(
                '<comment>#%d</comment> %s · %s · %s%s%s',
                $suggestion->id,
                $suggestion->created_at?->timezone(config('services.reus_transport.timezone'))->format('d/m/Y H:i'),
                $suggestion->category,
                $suggestion->network ?? 'sin red',
                $suggestion->email ? " · {$suggestion->email}" : '',
                $suggestion->read_at ? '' : ' <info>[nueva]</info>',
            ));
            $this->line('  '.str_replace("\n", "\n  ", $suggestion->message));
            $this->newLine();
        }

        Suggestion::whereIn('id', $suggestions->pluck('id'))->whereNull('read_at')->update(['read_at' => now()]);
        $this->info(sprintf('Total: %d · sin leer antes de esta consulta: %d', Suggestion::count(), $suggestions->whereNull('read_at')->count()));

        return self::SUCCESS;
    }
}
