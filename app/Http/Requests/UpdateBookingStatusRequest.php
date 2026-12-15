<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBookingStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [

            'status' => [
                'required',
                'string',
                Rule::in([
                    'confirmed',
                    'rejected',
                    'cancelled',
                    'completed'
                ])
            ]

        ];
    }

    public function messages(): array
    {
        return [
            'status.required' =>
                'The reservation status is required.',

            'status.string' =>
                'The reservation status must be a string.',

            'status.in' =>
                'The selected reservation status is invalid.'
        ];
    }
}
