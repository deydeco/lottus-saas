<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LotteryConfigurationUser extends Model
{
    protected $table = 'lotteries_configuration_user';
    protected $fillable = [
        'lotteries_id',
        'user_id',
        'name',
        'awards',
        'draw',
        'minimum_bet',
        'maximum_bet',
        'image',
        'active',
        'folder'
    ];
}
