<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WinnerBetsCombination extends Model
{
    protected $casts = [
        'correct' => 'array', // O 'json'
    ];
    protected $fillable = [
        'user_id',
        'lotto_id',
        'serial',
        'total_combinations',
        'date_bet',
        'correct',
    ];
}
