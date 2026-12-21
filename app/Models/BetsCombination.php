<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BetsCombination extends Model
{
    protected $fillable = [
        'lotto_id',
        'lottery',
        'combination',
        'amount',
        'serial',
        'date_bet',
        'hour_bet',
        'user_id',
        'position',
        'paid',
        'award',
        'prize',
        'base_amount_factor',
    ];
}
