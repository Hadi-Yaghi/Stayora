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

            'name' => [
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

            'name.required' =>
                'The name cannot be empty.',

            'phone.required' =>
                'The phone number cannot be empty.',

            'email.prohibited' =>
                'You cannot change your email address.',

            'role.prohibited' =>
                'You cannot change your account role.',

            'password.prohibited' =>
                'Please use the change password endpoint.',

            'email_verified_at.prohibited' =>
                'You cannot modify your email verification status.'

        ];
    }
}
