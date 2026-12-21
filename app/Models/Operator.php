<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Operator extends Model
{
    use HasFactory;

    /**
     * Nombre de la tabla asociada.
     *
     * @var string
     */
    protected $table = 'operators';

    /**
     * Los atributos que se pueden asignar de forma masiva.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'name',
        'username',
        'password',
        'status',
    ];

    /**
     * Atributos que deben ocultarse para la serialización (JSON).
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
    ];

    /**
     * Conversión de tipos de datos para los atributos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'password' => 'hashed', // Automáticamente cifra al asignar si usas métodos de Eloquent
    ];

    /**
     * Relación: Un operador pertenece a un usuario principal (Dueño de la banca/caja).
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Relación: Un operador puede tener muchas aperturas de caja asociadas.
     */
    public function cashRegisters(): HasMany
    {
        return $this->hasMany(CashRegister::class);
    }
}
