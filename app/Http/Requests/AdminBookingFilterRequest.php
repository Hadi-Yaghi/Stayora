<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminBookingFilterRequest extends FormRequest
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
                    'pending_verification',
                    'pending',
                    'confirmed',
                    'rejected',
                    'cancelled',
                    'completed'
                ])
            ],

            'room_type' => [
                'nullable',
                Rule::in([
                    'classic',
                    'deluxe',
                    'family',
                    'suite'
                ])
            ],

            'room_id' => [
                'nullable',
                'integer',
                'min:1'
            ],

            'check_in_from' => [
                'nullable',
                'date_format:Y-m-d'
            ],

            'check_in_to' => [
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:check_in_from'
            ],

            'payment_status' => [
                'nullable',
                Rule::in([
                    'pending',
                    'paid'
                ])
            ],

            'sort_by' => [
                'nullable',
                Rule::in([
                    'created_at',
                    'check_in',
                    'check_out',
                    'total_amount'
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
