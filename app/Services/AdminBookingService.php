<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Room;
use App\Models\Payment;
use App\Models\VerificationCode;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class AdminBookingService
{
    private const STATUS_TRANSITIONS = [
        'pending_verification' => ['cancelled'],
        'pending' => ['confirmed', 'rejected', 'cancelled'],
        'confirmed' => ['cancelled', 'completed'],
        'rejected' => [],
        'cancelled' => [],
        'completed' => []
    ];

    public function getBookings(
        array $filters = []
    ): LengthAwarePaginator
    {
        $query = Booking::query()
            ->with(['room', 'user', 'payment']);

        if (!empty($filters['search'])) {

            $search = '%' . $filters['search'] . '%';

            $query->where(function (Builder $query) use ($search) {

                $query->where('booking_reference', 'like', $search)
                    ->orWhere('guest_name', 'like', $search)
                    ->orWhere('guest_email', 'like', $search)
                    ->orWhere('guest_phone', 'like', $search);

            });
        }

        if (!empty($filters['status'])) {

            $query->where('status', $filters['status']);
        }

        if (!empty($filters['room_id'])) {

            $query->where('room_id', $filters['room_id']);
        }

        if (!empty($filters['room_type'])) {

            $query->whereHas('room', function (Builder $query) use ($filters) {

                $query->where(
                    'room_type',
                    $filters['room_type']
                );

            });
        }

        if (!empty($filters['check_in_from'])) {

            $query->where(
                'check_in',
                '>=',
                $filters['check_in_from']
            );
        }

        if (!empty($filters['check_in_to'])) {

            $query->where(
                'check_in',
                '<=',
                $filters['check_in_to']
            );
        }

        if (!empty($filters['payment_status'])) {

            $query->whereHas(
                'payment',
                function (Builder $query) use ($filters) {

                    $query->where(
                        'status',
                        $filters['payment_status']
                    );

                }
            );
        }

        $sortBy = $filters['sort_by'] ?? 'created_at';

        $sortDirection = $filters['sort_direction'] ?? 'desc';

        $perPage = (int) ($filters['per_page'] ?? 20);

        $page = (int) ($filters['page'] ?? 1);

        return $query
            ->orderBy($sortBy, $sortDirection)
            ->orderByDesc('id')
            ->paginate($perPage, ['*'], 'page', $page);
    }

    public function getBooking(int $id): Booking
    {
        return Booking::query()
            ->with(['room', 'user', 'payment'])
            ->findOrFail($id);
    }

    public function updateStatus(
        int $id,
        string $status
    ): Booking
    {
        $existingBooking = Booking::query()
            ->findOrFail($id);

        return DB::transaction(function () use (
            $id,
            $status,
            $existingBooking
        ) {

            $room = Room::query()
                ->lockForUpdate()
                ->findOrFail($existingBooking->room_id);

            $booking = Booking::query()
                ->where('room_id', $room->id)
                ->lockForUpdate()
                ->findOrFail($id);

            $this->validateStatusTransition(
                $booking->status,
                $status
            );

            switch ($status) {

                case 'confirmed':

                    $this->confirmBooking($booking, $room);

                    break;

                case 'rejected':

                    $this->rejectBooking($booking);

                    break;

                case 'cancelled':

                    $this->cancelBooking($booking);

                    break;

                case 'completed':

                    $this->completeBooking($booking);

                    break;
            }

            return $booking->load([
                'room',
                'user',
                'payment'
            ]);

        }, 3);
    }

    private function validateStatusTransition(
        string $currentStatus,
        string $newStatus
    ): void
    {
        $allowedStatuses =
            self::STATUS_TRANSITIONS[$currentStatus] ?? [];

        if (!in_array(
            $newStatus,
            $allowedStatuses,
            true
        )) {

            abort(
                409,
                "Cannot change reservation status from {$currentStatus} to {$newStatus}."
            );
        }
    }

    private function confirmBooking(
        Booking $booking,
        Room $room
    ): void
    {
        if ($booking->verified_at === null) {

            abort(
                409,
                'The reservation has not been verified.'
            );
        }

        if (
            $booking->check_in->toDateString()
            < now()->toDateString()
        ) {

            abort(
                409,
                'The reservation check-in date has passed.'
            );
        }

        if (
            !$room->is_active ||
            $room->max_guests < $booking->guest_count
        ) {

            abort(
                409,
                'The selected room is no longer available.'
            );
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

            abort(
                409,
                'The room is already reserved for the selected dates.'
            );
        }

        $existingPayment = $booking->payment()
            ->lockForUpdate()
            ->first();

        if ($existingPayment) {

            abort(
                409,
                'A payment record already exists for this reservation.'
            );
        }

        $booking->status = 'confirmed';

        $booking->approved_at = now();

        $booking->save();

        $payment = new Payment();

        $payment->booking_id = $booking->id;

        $payment->amount = $booking->total_amount;

        $payment->payment_method = 'pay_at_hotel';

        $payment->status = 'pending';

        $payment->save();
    }

    private function rejectBooking(
        Booking $booking
    ): void
    {
        $booking->status = 'rejected';

        $booking->save();

        $this->invalidateVerificationCodes($booking);
    }

    private function cancelBooking(
        Booking $booking
    ): void
    {
        $payment = $booking->payment()
            ->lockForUpdate()
            ->first();

        if ($payment && $payment->status === 'paid') {

            abort(
                409,
                'A paid reservation cannot be cancelled without resolving its payment.'
            );
        }

        $booking->status = 'cancelled';

        $booking->cancelled_at = now();

        $booking->save();

        $this->invalidateVerificationCodes($booking);
    }

    private function completeBooking(
        Booking $booking
    ): void
    {
        if (
            $booking->check_out->toDateString()
            > now()->toDateString()
        ) {

            abort(
                409,
                'The reservation cannot be completed before the check-out date.'
            );
        }

        $payment = $booking->payment()
            ->lockForUpdate()
            ->first();

        if (!$payment || $payment->status !== 'paid') {

            abort(
                409,
                'The reservation payment must be recorded before completion.'
            );
        }

        $booking->status = 'completed';

        $booking->completed_at = now();

        $booking->save();
    }

    private function invalidateVerificationCodes(
        Booking $booking
    ): void
    {
        VerificationCode::query()
            ->where('booking_id', $booking->id)
            ->where('purpose', 'booking_verification')
            ->whereNull('used_at')
            ->update([
                'used_at' => now()
            ]);
    }
}
