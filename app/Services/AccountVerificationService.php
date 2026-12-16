<?php

namespace App\Services;

use App\Models\User;
use App\Models\VerificationCode;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class AccountVerificationService
{
    public function __construct(
        private VerificationService $verificationService,
        private VerificationMailService $mailService
    )
    {
    }

    public function sendCode(User $user): bool
    {
        $code = DB::transaction(function () use ($user) {

            $lockedUser = User::query()
                ->lockForUpdate()
                ->findOrFail($user->id);

            if ($lockedUser->email_verified_at !== null) {

                throw ValidationException::withMessages([
                    'email' => ['Email is already verified.']
                ]);
            }

            $latestCode = VerificationCode::query()
                ->where('user_id', $lockedUser->id)
                ->where('purpose', 'email_verification')
                ->whereNull('booking_id')
                ->latest('id')
                ->first();

            if (
                $latestCode &&
                $latestCode->created_at->gt(
                    now()->subSeconds(
                        VerificationService::RESEND_COOLDOWN_SECONDS
                    )
                )
            ) {
                throw ValidationException::withMessages([
                    'code' => [
                        'Please wait 60 seconds before requesting another code.'
                    ]
                ]);
            }

            VerificationCode::query()
                ->where('user_id', $lockedUser->id)
                ->where('purpose', 'email_verification')
                ->whereNull('booking_id')
                ->whereNull('used_at')
                ->update([
                    'used_at' => now()
                ]);

            $code = $this->verificationService
                ->generateCode();

            VerificationCode::create([

                'user_id' => $lockedUser->id,

                'booking_id' => null,

                'email' => $lockedUser->email,

                'code_hash' => $this->verificationService
                    ->hashCode($code),

                'purpose' => 'email_verification',

                'expires_at' => $this->verificationService
                    ->expirationTime(),

                'attempts' => 0

            ]);

            return $code;

        }, 3);

        try {

            $this->mailService->send(
                $user->email,
                $code,
                'email_verification'
            );

            return true;

        } catch (TransportExceptionInterface $exception) {

            report($exception);

            return false;
        }
    }

    public function verifyCode(
        User $user,
        string $code
    ): void
    {
        $error = DB::transaction(function () use ($user, $code) {

            $lockedUser = User::query()
                ->lockForUpdate()
                ->findOrFail($user->id);

            if ($lockedUser->email_verified_at !== null) {

                return 'Email is already verified.';
            }

            $verificationCode = VerificationCode::query()
                ->where('user_id', $lockedUser->id)
                ->where('email', $lockedUser->email)
                ->where('purpose', 'email_verification')
                ->whereNull('booking_id')
                ->whereNull('used_at')
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if (!$verificationCode) {

                return 'No valid verification code found.';
            }

            if ($verificationCode->expires_at->lte(now())) {

                return 'Verification code has expired.';
            }

            if (
                $verificationCode->attempts >=
                VerificationService::MAX_ATTEMPTS
            ) {
                return 'Maximum verification attempts reached.';
            }

            if (
                !$this->verificationService->checkCode(
                    $code,
                    $verificationCode->code_hash
                )
            ) {
                $verificationCode->increment('attempts');

                return 'Invalid verification code.';
            }

            $verificationCode->used_at = now();

            $verificationCode->save();

            $lockedUser->email_verified_at = now();

            $lockedUser->save();

            return null;

        }, 3);

        if ($error !== null) {

            throw ValidationException::withMessages([
                'code' => [$error]
            ]);
        }
    }
}
