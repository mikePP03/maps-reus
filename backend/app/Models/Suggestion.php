<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Suggestion extends Model
{
    public const CATEGORIES = ['idea', 'error', 'otro'];

    public const NETWORKS = ['reus', 'camp-tarragona'];

    protected $fillable = ['category', 'message', 'email', 'network', 'read_at'];

    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }
}
