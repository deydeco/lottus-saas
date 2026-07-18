<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    protected $fillable = [
        'user_id',
        'type',
        'title',
        'description',
        'image_url',
        'action_url',
        'time_label',
        'read',
        'clean_all',
    ];
}
