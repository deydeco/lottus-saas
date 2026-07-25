<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TripleTicket extends Model
{
    protected $fillable = ['ticket_code', 'total_amount', 'user_id', 'status', 'paid_at'];

    public function bets(): HasMany
    {
        return $this->hasMany(TripleBet::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
