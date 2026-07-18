<?php

namespace App\Http\Requests;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Foundation\Http\FormRequest;

class StoreCasherRequest extends FormRequest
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
            'section'      => 'required|string|max:200',
            'concept'      => 'required|string|max:100',
            'note'         => 'nullable|string|max:500',
            'module'       => 'required|string|max:200',
            'send'         => 'required|string|max:200',
            'receive'      => 'required|string|max:200',
            'reference'    => 'required|string|unique:cashers,reference',
            'operation'    => 'required|string',
            'dateDeposit'  => 'required|date|before_or_equal:today',
            'amount'       => 'required|numeric|min:0.01',
            'coin'         => 'required|string|size:3',
            'description'  => 'nullable|string|max:500',
            'supportImage' => 'required|image|mimes:jpeg,png,jpg|max:2048',
        ];
    }

    public function messages(): array
    {
        return [
            'reference.unique' => 'This reference number has already been registered.',
            'supportImage.image' => 'The receipt must be a valid image.',
            'dateDeposit.before_or_equal' => 'The date cannot be in the future.',
        ];
    }

    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => $validator->errors()->first(),
            'errors'  => $validator->errors()
        ], 422));
    }
}
