<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [

            'name' => [
                'required',
                'string',
                'max:100'
            ],

            'email' => [
                'required',
                'email',
                'max:255',
                'unique:users,email'
            ],

            'phone' => [
                'required',
                'string',
                'max:25'
            ],

            'password' => [
            'required',
            'string',
            'min:8',
            'max:72',
            'regex:/\A(?=.*[0-9])(?=.*[\p{P}\p{S}]).{8,}\z/u',
            'confirmed'
]

        ];

}
    }

