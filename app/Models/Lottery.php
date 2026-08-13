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
        'awards_triples',
        'awards_terminal',
        'awards_terminal_aprox',
        'image',
        'active',
        'folder',
    ];
}
