<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class VerifyEmailRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'code' => [
                'required',
                'string',
                'regex:/^[0-9]{6}$/'
            ]
        ];
    }

    public function messages(): array
    {
        return [
            'code.required' => 'Please enter the verification code.',
            'code.regex' => 'The verification code must contain exactly 6 digits.'
        ];
    }
}
