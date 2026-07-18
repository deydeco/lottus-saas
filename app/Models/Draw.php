<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Draw extends Model
{
    protected $fillable = [
        'lotto_id',
        'number_draws',
        'description',
        'hours',
        'active',
    ];
}
