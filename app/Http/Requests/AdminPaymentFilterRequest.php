<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminPaymentFilterRequest extends FormRequest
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

            'status' => [
                'nullable',
                Rule::in([
                    'pending',
                    'paid'
                ])
            ],

            'booking_status' => [
                'nullable',
                Rule::in([
                    'confirmed',
                    'cancelled',
                    'completed'
                ])
            ],

            'min_amount' => [
                'nullable',
                'numeric',
                'min:0'
            ],

            'max_amount' => [
                'nullable',
                'numeric',
                'min:0',
                Rule::when(
                    $this->filled('min_amount'),
                    'gte:min_amount'
                )
            ],

            'paid_from' => [
                'nullable',
                'date_format:Y-m-d'
            ],

            'paid_to' => [
                'nullable',
                'date_format:Y-m-d',
                Rule::when(
                    $this->filled('paid_from'),
                    'after_or_equal:paid_from'
                )
            ],

            'recorded_by' => [
                'nullable',
                'integer',
                'min:1'
            ],

            'sort_by' => [
                'nullable',
                Rule::in([
                    'created_at',
                    'amount',
                    'paid_at',
                    'status'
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
