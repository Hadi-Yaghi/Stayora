<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RoomFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => [
                'sometimes',
                'nullable',
                'string',
                'max:100'
            ],

            'room_type' => [
                'sometimes',
                'nullable',
                'in:classic,deluxe,family,suite'
            ],

            'max_price' => [
                'sometimes',
                'nullable',
                'numeric',
                'min:0'
            ],

            'guests' => [
                'sometimes',
                'nullable',
                'integer',
                'min:1'
            ],

            'is_active' => [
                'sometimes',
                'boolean'
            ]
        ];
    }
}
