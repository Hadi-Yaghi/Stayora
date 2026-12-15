<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminCustomerFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [

            'search' => [
                'nullable',
                'string',
                'max:255'
            ],

            'verification_status' => [
                'nullable',
                Rule::in([
                    'verified',
                    'unverified'
                ])
            ],

            'sort_by' => [
                'nullable',
                Rule::in([
                    'full_name',
                    'created_at',
                    'bookings_count',
                    'total_spent'
                ])
            ],

            'sort_direction' => [
                'nullable',
                Rule::in([
                    'asc',
                    'desc'
                ])
            ],

            'page' => [
                'nullable',
                'integer',
                'min:1'
            ],

            'per_page' => [
                'nullable',
                'integer',
                'min:1',
                'max:100'
            ]

        ];
    }
}
