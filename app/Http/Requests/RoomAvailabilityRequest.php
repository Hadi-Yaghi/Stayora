<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RoomAvailabilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'check_in' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:today'
            ],

            'check_out' => [
                'required',
                'date_format:Y-m-d',
                'after:check_in'
            ],

            'guests' => [
                'required',
                'integer',
                'min:1',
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
            ]
        ];
    }

    public function messages(): array
    {
        return [
            'check_in.required' =>
                'Please select a check-in date.',

            'check_in.date_format' =>
                'The check-in date must use YYYY-MM-DD format.',

            'check_in.after_or_equal' =>
                'The check-in date cannot be in the past.',

            'check_out.required' =>
                'Please select a check-out date.',

            'check_out.date_format' =>
                'The check-out date must use YYYY-MM-DD format.',

            'check_out.after' =>
                'The check-out date must be after the check-in date.',

            'guests.required' =>
                'Please enter the number of guests.',

            'guests.min' =>
                'At least one guest is required.'
        ];
    }
}
