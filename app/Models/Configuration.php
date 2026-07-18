<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Configuration extends Model
{
    protected $fillable = [
        'action',
        'value_numeric',
        'value_string',
        'description',
        'status',
    ];
}
