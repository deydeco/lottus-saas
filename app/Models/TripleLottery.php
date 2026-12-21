<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TripleLottery extends Model
{
    protected $fillable = ['name', 'is_active', 'logo', 'minimum_bet', 'maximum_bet', 'awards_triple', 'awards_terminal', 'awards_termina_aprox'];

    public function raffles(): HasMany
    {
        return $this->hasMany(TripleRaffle::class)->where('is_active', true);
    }
}
