<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes; // Importar el trait de Soft Deletes

class Cashier extends Model
{
    use HasFactory, SoftDeletes; // Usar el trait SoftDeletes

    /**
     * El nombre de la tabla asociada al modelo.
     *
     * @var string
     */
    protected $table = 'cashers';

    /**
     * Los atributos que son asignables masivamente.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'amount',
        'coin',
        'reference',
        'concept',
        'date_deposit',
        'entity_sender',
        'entity_receiver',
        'type_operation',
        'module',
        'description',
        'note',
        'status',
        'image',
    ];

    /**
     * Los atributos que deberían ser convertidos a tipos nativos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'amount' => 'decimal:2', // Asegura que 'amount' sea un decimal con 3 decimales
        'date_deposit' => 'datetime', // Convierte la fecha de depósito a un objeto Carbon
        'status' => 'integer',
    ];

    /**
     * Define la relación BelongsTo con el modelo User.
     * Asume que tienes un modelo User en App\Models\User.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Métodos de Acceso y Mutación (Opcional, pero útil)
    |--------------------------------------------------------------------------
    */

    /**
     * Mutator para asegurar que la descripción esté siempre en mayúsculas (ejemplo).
     *
     * @param string $value
     * @return void
     */
    // public function setDescriptionAttribute(string $value): void
    // {
    //     $this->attributes['description'] = ucwords($value);
    // }

    /**
     * Accesor para obtener una descripción legible del estado (status).
     *
     * @return string
     */
    public function getStatusTextAttribute(): string
    {
        return match ($this->status) {
            0 => 'Pendiente',
            1 => 'Acreditado',
            2 => 'Debitado',
            3 => 'Rechazado',
            4 => 'Bloqueado',
            5 => 'Diferido',
            default => 'Desconocido',
        };
    }
}
