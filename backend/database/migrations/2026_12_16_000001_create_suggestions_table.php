<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Buzón de sugerencias de la web: ideas, errores y comentarios de los usuarios.
 * Se leen con `suggestions:list`.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suggestions', function (Blueprint $table) {
            $table->id();
            // idea, error u otro.
            $table->string('category', 20);
            $table->text('message');
            // Opcional, por si el usuario quiere respuesta.
            $table->string('email', 120)->nullable();
            // Red desde la que se envió: reus o camp-tarragona.
            $table->string('network', 30)->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('suggestions');
    }
};
