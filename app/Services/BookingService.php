<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use DateTimeImmutable;
use Illuminate\Database\Eloquent\Collection;
use App\Models\VerificationCode;

class BookingService
{
    public function __construct(
        private AvailabilityService $availabilityService
    )
    {
    }

    public function createBooking(
        User $user,
        array $data
    ): Booking
    {
        return DB::transaction(function () use ($user, $data) {

            $room = Room::query()
                ->lockForUpdate()
                ->findOrFail($data['room_id']);

            $available = $this->availabilityService
                ->isRoomAvailable(
                    $room->id,
                    $data['check_in'],
                    $data['check_out'],
                    (int) $data['guest_count']
                );

            if (!$available) {

                throw ValidationException::withMessages([
                    'room_id' => [
                        'The selected room is not available for the requested dates or guest count.'
                    ]
                ]);
            }

            $nights = $this->calculateNights(
                $data['check_in'],
                $data['check_out']
            );

            $totalAmount = $this->calculateTotal(
                $room->price_per_night,
                $nights
            );

            $booking = new Booking();

            $booking->booking_reference =
                $this->generateBookingReference();

            $booking->user_id = $user->id;

            $booking->room_id = $room->id;

            $booking->guest_name = $data['guest_name'];

            $booking->guest_email = $data['guest_email'];

            $booking->guest_phone = $data['guest_phone'];

            $booking->check_in = $data['check_in'];

            $booking->check_out = $data['check_out'];

            $booking->guest_count = $data['guest_count'];

            $booking->price_per_night =
                $room->price_per_night;

            $booking->total_amount = $totalAmount;

            $booking->status = 'pending_verification';

            $booking->save();

            return $booking;
        });
    }

    public function calculateNights(
        string $checkIn,
        string $checkOut
    ): int
    {
        $start = new DateTimeImmutable($checkIn);

        $end = new DateTimeImmutable($checkOut);

        if ($end <= $start) {

            throw ValidationException::withMessages([
                'check_out' => [
                    'Check-out must be after check-in.'
                ]
            ]);
        }

        return (int) $start->diff($end)->days;
    }

    public function calculateTotal(
        string $pricePerNight,
        int $nights
    ): string
    {
        $parts = explode('.', $pricePerNight);

        $dollars = (int) $parts[0];

        $cents = (int) str_pad(
            $parts[1] ?? '0',
            2,
            '0',
            STR_PAD_RIGHT
        );

        $priceInCents = ($dollars * 100) + $cents;

        $totalInCents = $priceInCents * $nights;

        if ($totalInCents > 9999999999) {

            throw ValidationException::withMessages([
                'check_out' => [
                    'The reservation total exceeds the supported amount.'
                ]
            ]);
        }

        return intdiv($totalInCents, 100)
            . '.'
            . str_pad(
                (string) ($totalInCents % 100),
                2,
                '0',
                STR_PAD_LEFT
            );
    }

    private function generateBookingReference(): string
    {
        return 'BB-' . strtoupper(
            bin2hex(random_bytes(8))
        );
    }
    public function getCustomerBookings(User $user): Collection
{
    return Booking::query()
        ->where('user_id', $user->id)
        ->with('room')
        ->orderByDesc('created_at')
        ->get();
}
public function getCustomerBooking(
    User $user,
    int $id
): Booking
{
    return Booking::query()
        ->where('user_id', $user->id)
        ->with('room')
        ->findOrFail($id);
}
public function cancelCustomerBooking(
    User $user,
    int $id
): Booking
{
    $existingBooking = Booking::query()
        ->where('user_id', $user->id)
        ->findOrFail($id);

    return DB::transaction(function () use (
        $user,
        $id,
        $existingBooking
    ) {

        Room::query()
            ->lockForUpdate()
            ->findOrFail($existingBooking->room_id);

        $booking = Booking::query()
            ->where('user_id', $user->id)
            ->where('room_id', $existingBooking->room_id)
            ->lockForUpdate()
            ->findOrFail($id);

        $allowedStatuses = [
            'pending_verification',
            'pending',
            'confirmed'
        ];

        if (!in_array(
            $booking->status,
            $allowedStatuses,
            true
        )) {
            abort(
                409,
                'This reservation cannot be cancelled.'
            );
        }

        if (
            $booking->check_in->toDateString()
            <= now()->toDateString()
        ) {
            abort(
                409,
                'Reservations cannot be cancelled on or after the check-in date.'
            );
        }

        if ($booking->payment()
            ->where('status', 'paid')
            ->exists()) {

            abort(
                409,
                'Please contact the hotel to cancel a paid reservation.'
            );
        }

        $booking->status = 'cancelled';

        $booking->cancelled_at = now();

        $booking->save();

        VerificationCode::query()
            ->where('booking_id', $booking->id)
            ->where('purpose', 'booking_verification')
            ->whereNull('used_at')
            ->update([
                'used_at' => now()
            ]);

        return $booking->load('room');

    }, 3);
}
}
