<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Account extends Model
{
    protected $fillable = [
        'account_number',
        'bank_name',
        'email',
        'identification',
        'mobile_payment',
        'phone',
        'titular',
        'type',
        'status',
        'third_party_account',
    ];
}
