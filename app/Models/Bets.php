<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Bets extends Model
{
    protected $fillable = [
        'lotto_id',
        'draw_id',
        'draw',
        'number',
        'name',
        'amount',
        'date_bet',
        'hour_bet',
        'user_id',
        'serial',
        'nticket',
        'prize',
        'award',
        'paid',
    ];
}
