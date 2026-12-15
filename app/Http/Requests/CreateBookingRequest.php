<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CreateBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'room_id' => [
                'required',
                'integer',
                'min:1',
                'exists:rooms,id'
            ],

            'guest_name' => [
                'required',
                'string',
                'max:100'
            ],

            'guest_email' => [
                'required',
                'email',
                'max:255'
            ],

            'guest_phone' => [
                'required',
                'string',
                'max:25'
            ],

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

            'guest_count' => [
                'required',
                'integer',
                'min:1',
                'max:100'
            ]
        ];
    }

    public function messages(): array
    {
        return [
            'room_id.required' =>
                'Please select a room.',

            'room_id.exists' =>
                'The selected room does not exist.',

            'guest_name.required' =>
                'Please enter the guest name.',

            'guest_email.required' =>
                'Please enter the guest email.',

            'guest_email.email' =>
                'Please enter a valid email address.',

            'guest_phone.required' =>
                'Please enter the guest phone number.',

            'check_in.required' =>
                'Please select a check-in date.',

            'check_in.after_or_equal' =>
                'The check-in date cannot be in the past.',

            'check_out.required' =>
                'Please select a check-out date.',

            'check_out.after' =>
                'The check-out date must be after the check-in date.',

            'guest_count.required' =>
                'Please enter the number of guests.',

            'guest_count.min' =>
                'At least one guest is required.'
        ];
    }
}
