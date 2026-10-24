<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ConfigurationBetsCombination extends Model
{
    protected $table = 'configuration_bets_combination';
    protected $fillable = [
        'user_id',
        'lotto_id',
        'base_amount_factor',
        'amount_award_base',
        'percentage_home',
        'percentage4',
        'percentage5',
        'percentage6',
        'active',
        'numbers',
        'note'
    ];
}
