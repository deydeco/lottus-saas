<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TripleRaffle extends Model
{
    protected $fillable = ['triple_lottery_id', 'draw_time', 'draw', 'is_active'];

    public function lottery(): BelongsTo
    {
        return $this->belongsTo(TripleLottery::class, 'triple_lottery_id');
    }
}
