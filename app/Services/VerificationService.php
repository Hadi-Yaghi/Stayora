<?php

namespace App\Services;

use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Carbon;
use DateTimeInterface;
use RuntimeException;

class VerificationService
{
    public const CODE_LENGTH = 6;
    public const EXPIRATION_MINUTES = 10;
    public const MAX_ATTEMPTS = 5;
    public const RESEND_COOLDOWN_SECONDS = 60;

    public function generateCode(): string
    {
        return str_pad(
            (string) random_int(0, 999999),
            self::CODE_LENGTH,
            '0',
            STR_PAD_LEFT
        );
    }

    public function hashCode(string $code): string
    {
        return Hash::make(
            $this->protectCode($code)
        );
    }

    public function checkCode(
        string $code,
        string $hashedCode
    ): bool
    {
        return Hash::check(
            $this->protectCode($code),
            $hashedCode
        );
    }

    public function expirationTime(): Carbon
    {
        return now()->addMinutes(
            self::EXPIRATION_MINUTES
        );
    }

    public function isExpired(
        DateTimeInterface|string $expiresAt
    ): bool
    {
        return Carbon::parse($expiresAt)
            ->lessThanOrEqualTo(now());
    }

    public function canAttempt(int $attempts): bool
    {
        return $attempts >= 0
            && $attempts < self::MAX_ATTEMPTS;
    }

    private function protectCode(string $code): string
    {
        $key = config('app.key');

        if (!is_string($key) || $key === '') {
            throw new RuntimeException(
                'Application key is missing.'
            );
        }

        return hash_hmac('sha256', $code, $key);
    }
}
