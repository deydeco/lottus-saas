<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUpdateBetsRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // Valida que el request sea un array
            '*' => 'required|array',

            // Reglas para los campos internos de cada objeto
            '*.lotto_id' => 'required|integer|exists:lottos,id',
            '*.draw_id'  => 'required|integer|exists:draws,id',
            '*.draw'     => 'required|string',
            '*.number'   => 'required|string|min:1|max:3',
            '*.name'     => 'required|string',
            '*.amount'   => 'required|numeric|min:0.01',
            '*.date_bet' => 'required|date_format:Y-m-d',
            '*.hour_bet' => 'required|date_format:H:i:s',
            '*.user_id'  => 'required|integer|exists:users,id',
            '*.serial'   => 'required|string',
            '*.nticket'  => 'required|integer',

            // Campos opcionales o con valores por defecto
            '*.prize'    => 'nullable|integer',
            '*.award'    => 'nullable|numeric',
        ];
    }
}
