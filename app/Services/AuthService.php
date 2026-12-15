<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;

class AuthService
{
    public function register(array $data): User
    {
        $user = new User();

        $user->full_name = $data['full_name'];
        $user->email = $data['email'];
        $user->phone = $data['phone'];
        $user->password = Hash::make($data['password']);
        $user->role = 'customer';

        $user->save();

        return $user;
    }

    public function login(array $data): ?User
    {
        $authenticated = Auth::guard('web')->attempt([
            'email' => $data['email'],
            'password' => $data['password']
        ]);

        if (!$authenticated) {
            return null;
        }

        return Auth::guard('web')->user();
    }
}
