<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProfileService
{
    public function getProfile(User $user): User
    {
        return $user;
    }

    public function updateProfile(
        User $user,
        array $data
    ): User
    {
        if (array_key_exists('full_name', $data)) {

            $user->full_name = $data['full_name'];
        }

        if (array_key_exists('phone', $data)) {

            $user->phone = $data['phone'];
        }

        if ($user->isDirty(['full_name', 'phone'])) {

            $user->save();
        }

        return $user;
    }

    public function changePassword(
        User $user,
        array $data
    ): User
    {
        return DB::transaction(function () use ($user, $data) {

            $account = User::query()
                ->lockForUpdate()
                ->findOrFail($user->id);

            if (!Hash::check(
                $data['current_password'],
                $account->password
            )) {

                throw ValidationException::withMessages([
                    'current_password' => [
                        'The current password is incorrect.'
                    ]
                ]);
            }

            if (
                config('hashing.driver', 'bcrypt') === 'bcrypt'
                && strlen($data['password']) > 72
            ) {

                throw ValidationException::withMessages([
                    'password' => [
                        'The new password cannot exceed 72 bytes.'
                    ]
                ]);
            }

            if (str_contains($data['password'], "\0")) {

                throw ValidationException::withMessages([
                    'password' => [
                        'The password contains an invalid character.'
                    ]
                ]);
            }

            if (Hash::check(
                $data['password'],
                $account->password
            )) {

                throw ValidationException::withMessages([
                    'password' => [
                        'The new password must be different from the current password.'
                    ]
                ]);
            }

            $account->password = Hash::make(
                $data['password']
            );

            $account->setRememberToken(
                Str::random(60)
            );

            $account->save();

            return $account;

        }, 3);
    }
}
