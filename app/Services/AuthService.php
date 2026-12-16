<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class AuthService
{
    public function register(array $data): User
    {
        $user = new User();

        $user->name = $data['name'];

        $user->email = $data['email'];

        $user->phone = $data['phone'];

        $user->password = Hash::make($data['password']);

        $user->role = 'customer';

        $user->save();

        return $user;
    }

    public function login(array $data): ?User
    {
        $credentials = [

            'email' => $data['email'],

            'password' => $data['password']

        ];

        if (!Auth::guard('web')->attempt($credentials)) {

            return null;
        }

        return Auth::guard('web')->user();
    }
}
