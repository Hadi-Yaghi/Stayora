<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use App\Models\VerificationCode;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class BookingVerificationService
{
    private const PURPOSE = 'booking_verification';

    public function __construct(
        private VerificationService $verificationService,
        private VerificationMailService $mailService
    )
    {
    }

    public function sendCode(
        User $user,
        int $bookingId
    ): bool
    {
        $delivery = DB::transaction(function () use (
            $user,
            $bookingId
        ) {

            $booking = Booking::query()
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->findOrFail($bookingId);

            if ($booking->status !== 'pending_verification') {

                abort(
                    409,
                    'This reservation does not require verification.'
                );
            }

            if ($booking->check_in->toDateString()
                < now()->toDateString()) {

                abort(409, 'The check-in date has passed.');
            }

            $latestCode = VerificationCode::query()
                ->where('user_id', $user->id)
                ->where('booking_id', $booking->id)
                ->where('purpose', self::PURPOSE)
                ->orderByDesc('id')
                ->first();

            if (
                $latestCode &&
                $latestCode->created_at->copy()
                    ->addSeconds(
                        VerificationService::RESEND_COOLDOWN_SECONDS
                    )
                    ->isFuture()
            ) {

                abort(
                    429,
                    'Please wait before requesting another code.'
                );
            }

            VerificationCode::query()
                ->where('user_id', $user->id)
                ->where('booking_id', $booking->id)
                ->where('purpose', self::PURPOSE)
                ->whereNull('used_at')
                ->update([
                    'used_at' => now()
                ]);

            $code = $this->verificationService
                ->generateCode();

            $verification = new VerificationCode();

            $verification->user_id = $user->id;

            $verification->booking_id = $booking->id;

            $verification->email = $booking->guest_email;

            $verification->code_hash =
                $this->verificationService->hashCode($code);

            $verification->purpose = self::PURPOSE;

            $verification->expires_at =
                $this->verificationService->expirationTime();

            $verification->attempts = 0;

            $verification->save();

            return [
                'email' => $booking->guest_email,
                'code' => $code
            ];

        }, 3);

        try {

            $this->mailService->send(
                $delivery['email'],
                $delivery['code'],
                self::PURPOSE
            );

            return true;

        } catch (TransportExceptionInterface $exception) {

            return false;
        }
    }

    public function verifyCode(
        User $user,
        int $bookingId,
        string $code
    ): Booking
    {
        $existingBooking = Booking::query()
            ->where('user_id', $user->id)
            ->findOrFail($bookingId);

        $result = DB::transaction(function () use (
            $user,
            $bookingId,
            $code,
            $existingBooking
        ) {

            $room = Room::query()
                ->lockForUpdate()
                ->findOrFail($existingBooking->room_id);

            $booking = Booking::query()
                ->where('user_id', $user->id)
                ->where('room_id', $room->id)
                ->lockForUpdate()
                ->findOrFail($bookingId);

            if ($booking->status !== 'pending_verification') {

                abort(
                    409,
                    'This reservation does not require verification.'
                );
            }

            $verification = VerificationCode::query()
                ->where('user_id', $user->id)
                ->where('booking_id', $booking->id)
                ->where('email', $booking->guest_email)
                ->where('purpose', self::PURPOSE)
                ->whereNull('used_at')
                ->orderByDesc('id')
                ->lockForUpdate()
                ->first();

            if (!$verification) {

                return [
                    'code' => [
                        'No active verification code found.'
                    ]
                ];
            }

            if ($this->verificationService->isExpired(
                $verification->expires_at
            )) {

                return [
                    'code' => [
                        'The verification code has expired.'
                    ]
                ];
            }

            if (!$this->verificationService->canAttempt(
                $verification->attempts
            )) {

                return [
                    'code' => [
                        'Maximum attempts reached. Request a new code.'
                    ]
                ];
            }

            if (!$this->verificationService->checkCode(
                $code,
                $verification->code_hash
            )) {

                $verification->increment('attempts');

                return [
                    'code' => [
                        'Incorrect verification code.'
                    ]
                ];
            }

            if ($booking->check_in->toDateString()
                < now()->toDateString()) {

                return [
                    'check_in' => [
                        'The check-in date has passed.'
                    ]
                ];
            }

            if (
                !$room->is_active ||
                $room->max_guests < $booking->guest_count
            ) {

                return [
                    'room_id' => [
                        'The selected room is no longer available.'
                    ]
                ];
            }

            $conflictingBooking = Booking::query()
                ->where('room_id', $room->id)
                ->where('id', '!=', $booking->id)
                ->whereIn(
                    'status',
                    AvailabilityService::BLOCKING_STATUSES
                )
                ->where(
                    'check_in',
                    '<',
                    $booking->check_out->toDateString()
                )
                ->where(
                    'check_out',
                    '>',
                    $booking->check_in->toDateString()
                )
                ->lockForUpdate()
                ->first();

            if ($conflictingBooking) {

                return [
                    'room_id' => [
                        'The room is no longer available for the selected dates.'
                    ]
                ];
            }

            $verification->used_at = now();

            $verification->save();

            $booking->status = 'pending';

            $booking->verified_at = now();

            $booking->save();

            return $booking;

        }, 3);

        if (is_array($result)) {

            throw ValidationException::withMessages(
                $result
            );
        }

        return $result;
    }
}
