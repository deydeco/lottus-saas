<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Animal extends Model
{
       protected $fillable = [
        'lotto_id',
        'number',
        'name',
        'color',
        'parity',
        'image',
        'active',
    ];
}
