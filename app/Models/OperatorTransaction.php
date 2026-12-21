<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OperatorTransaction extends Model
{
    use HasFactory;

    protected $table = 'operator_transactions';

    protected $fillable = [
        'user_id',
        'operator_id',
        'cash_register_id',
        'type',
        'payment_method',
        'ticket_code',
        'amount',
        'description',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
    ];

    /**
     * Un registro pertenece a un Operador
     */
    public function operator(): BelongsTo
    {
        return $this->belongsTo(Operator::class);
    }

    /**
     * Pertenece a una caja de apertura
     */
    public function cashRegister(): BelongsTo
    {
        return $this->belongsTo(CashRegister::class);
    }
}
