<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Lottery extends Model
{
    protected $fillable = [
        'name',
        'awards',
        'draw',
        'minimum_bet',
        'maximum_bet',
        'image',
        'active',
        'folder',
    ];
}
