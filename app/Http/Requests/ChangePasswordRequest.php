<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ChangePasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [

            'current_password' => [
                'required',
                'string',
                'current_password:web'
            ],

            'password' => [
                'required',
                'string',
                'min:8',
                'max:72',
                'regex:/\A(?=.*[0-9])(?=.*[\p{P}\p{S}]).{8,}\z/u',
                'different:current_password',
                'confirmed'
            ]

        ];
    }

    public function messages(): array
    {
        return [

            'current_password.required' =>
                'Please enter your current password.',

            'current_password.current_password' =>
                'The current password is incorrect.',

            'password.required' =>
                'Please enter a new password.',

            'password.min' =>
                'The new password must contain at least 8 characters.',

            'password.max' =>
                'The new password cannot exceed 72 characters.',

            'password.regex' =>
                'The new password must contain at least one number and one special character.',

            'password.different' =>
                'The new password must be different from the current password.',

            'password.confirmed' =>
                'The password confirmation does not match.'

        ];
    }
}
