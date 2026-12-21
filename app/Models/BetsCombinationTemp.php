<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BetsCombinationTemp extends Model
{
    protected $fillable = [
        'lotto_id',
        'draw_id',
        'draw',
        'hour_draw',
        'number',
        'name',
        'amount',
        'date_bet',
        'hour_bet',
        'user_id',
        'operator_id',
    ];
}
