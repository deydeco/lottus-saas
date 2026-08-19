<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TripleBet extends Model
{
    protected $fillable = ['triple_ticket_id', 'triple_raffle_id', 'bet_type', 'award', 'number', 'amount', 'status', 'paid_at'];

    public function raffle()
    {
        return $this->belongsTo(TripleRaffle::class, 'triple_raffle_id');
    }
}
