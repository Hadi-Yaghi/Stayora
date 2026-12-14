<?php

namespace App\Services;

use Illuminate\Support\Facades\Mail;
use InvalidArgumentException;

class VerificationMailService
{
    public function send(
        string $email,
        string $code,
        string $purpose
    ): void
    {
        $subject = match ($purpose) {

            'email_verification' =>
                'Bonjour Beirut - Verify Your Email',

            'booking_verification' =>
                'Bonjour Beirut - Verify Your Reservation',

            default => throw new InvalidArgumentException(
                'Invalid verification purpose.'
            )
        };

        $expiration =
            VerificationService::EXPIRATION_MINUTES;

        $body = "Welcome to Bonjour Beirut!\n\n"
            . "Your verification code is: $code\n\n"
            . "This code expires in $expiration minutes.\n"
            . "Do not share this code with anyone.\n\n"
            . "If you did not request this code, "
            . "you can ignore this email.\n\n"
            . "Bonjour Beirut Team";

        Mail::raw($body, function ($message) use (
            $email,
            $subject
        ) {
            $message->to($email)
                ->subject($subject);
        });
    }
}
