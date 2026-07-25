<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TripleBet extends Model
{
    protected $fillable = ['triple_ticket_id', 'triple_raffle_id', 'bet_type', 'number', 'amount'];
}
