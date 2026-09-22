<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LotteryActivation extends Model
{
    protected $table = 'lotteries_activations';
    protected $fillable = [
        "user_id",
        "lotto_id",
        "draw_id",
        "animal_id",
        "date_to",
        "deactivated_lottery",
        "deactivated_draw",
        "deactivated_number"
    ];

}
