<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TripleLotteryUser extends Model
{
    protected $fillable = ['user_id', 'triple_lottery_id', 'name', 'is_active', 'logo', 'minimum_bet', 'maximum_bet', 'awards_triple', 'awards_terminal', 'awards_termina_aprox'];
    protected $table = 'triple_lotteries_user';
    public function raffles(): HasMany
    {
        return $this->hasMany(TripleRaffle::class)->where('is_active', true);
    }
}
