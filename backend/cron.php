<?php

/**
 * Entrada para el cron de hPanel de tipo «PHP» (que solo admite la ruta de un fichero, sin argumentos).
 * Equivale a `php artisan schedule:run` y deja un latido con la hora de cada ejecución en
 * storage/logs/cron.log para poder comprobar que el cron se está disparando.
 *
 * hPanel → sitio backend.jumechi-soft.com → Avanzado → Trabajos cron → PHP, cada minuto, con la ruta:
 *   /home/u743095127/domains/backend.jumechi-soft.com/maps-reus/backend/cron.php
 *
 * El cron «Personalizado» (cd … && php artisan schedule:run) no llegaba a ejecutarse en este plan.
 * No está en public/: no se puede llamar desde la web.
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

chdir(__DIR__);
define('LARAVEL_START', microtime(true));

$latido = __DIR__.'/storage/logs/cron.log';
// Se recorta para que no crezca sin límite (≈ 1 día de latidos a 1 por minuto)
if (is_file($latido) && filesize($latido) > 100_000) {
    file_put_contents($latido, implode('', array_slice(file($latido), -1000)));
}
file_put_contents($latido, gmdate('Y-m-d H:i:s').' UTC schedule:run'.PHP_EOL, FILE_APPEND);

require __DIR__.'/vendor/autoload.php';

/** @var Illuminate\Foundation\Application $app */
$app = require_once __DIR__.'/bootstrap/app.php';

$status = $app->handleCommand(new Symfony\Component\Console\Input\ArgvInput(['artisan', 'schedule:run']));

exit($status);
