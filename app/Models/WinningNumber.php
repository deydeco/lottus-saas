<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WinningNumber extends Model
{
    protected $table = 'winning_numbers';
    protected $fillable = [
        'lotto_id',
        'draw_id',
        'number',
        'hour_draw',
        'name',
        'date_draw',
        'hour',
    ];
}
