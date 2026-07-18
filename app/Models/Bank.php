<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Bank extends Model
{
     protected $fillable = [
        'bank_name',
        'type_account',
        'account_number',
        'phone',
        'email',
        'titular',
        'identification',
        'mobile_payment',
        'status',
        'observation',
    ];
}
