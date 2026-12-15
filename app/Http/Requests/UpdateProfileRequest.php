<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [

            'full_name' => [
                'sometimes',
                'required',
                'string',
                'max:100'
            ],

            'phone' => [
                'sometimes',
                'required',
                'string',
                'max:25'
            ],

            'email' => [
                'prohibited'
            ],

            'role' => [
                'prohibited'
            ],

            'password' => [
                'prohibited'
            ],

            'email_verified_at' => [
                'prohibited'
            ]

        ];
    }

    public function messages(): array
    {
        return [

            'full_name.required' =>
                'The full name cannot be empty.',

            'phone.required' =>
                'The phone number cannot be empty.',

            'email.prohibited' =>
                'The email address cannot be changed here.',

            'role.prohibited' =>
                'You cannot change your account role.',

            'password.prohibited' =>
                'Please use the change password endpoint.',

            'email_verified_at.prohibited' =>
                'Email verification cannot be modified directly.'

        ];
    }
}
