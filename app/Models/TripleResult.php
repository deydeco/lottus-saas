<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TripleResult extends Model
{
    protected $fillable = [
        'lottery_name',
        'draw_time',
        'winning_number',
        'zodiac_sign',
        'result_date',
    ];

    protected $casts = [
        'result_date' => 'date',
    ];
}
