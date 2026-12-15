<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class PaymentService
{
    public function getPayments(
        array $filters = []
    ): LengthAwarePaginator
    {
        $query = Payment::query()
            ->with([
                'booking.room',
                'booking.user',
                'recordedBy'
            ]);

        if (isset($filters['search']) && $filters['search'] !== '') {

            $search = '%' . $filters['search'] . '%';

            $query->whereHas(
                'booking',
                function (Builder $query) use ($search) {

                    $query->where(function (Builder $query) use ($search) {

                        $query->where(
                            'booking_reference',
                            'like',
                            $search
                        )
                        ->orWhere('guest_name', 'like', $search)
                        ->orWhere('guest_email', 'like', $search)
                        ->orWhere('guest_phone', 'like', $search);

                    });
                }
            );
        }

        if (!empty($filters['status'])) {

            $query->where('status', $filters['status']);
        }

        if (!empty($filters['booking_status'])) {

            $query->whereHas(
                'booking',
                function (Builder $query) use ($filters) {

                    $query->where(
                        'status',
                        $filters['booking_status']
                    );
                }
            );
        }

        if (isset($filters['min_amount'])) {

            $query->where(
                'amount',
                '>=',
                $filters['min_amount']
            );
        }

        if (isset($filters['max_amount'])) {

            $query->where(
                'amount',
                '<=',
                $filters['max_amount']
            );
        }

        if (!empty($filters['paid_from'])) {

            $query->whereDate(
                'paid_at',
                '>=',
                $filters['paid_from']
            );
        }

        if (!empty($filters['paid_to'])) {

            $query->whereDate(
                'paid_at',
                '<=',
                $filters['paid_to']
            );
        }

        if (!empty($filters['recorded_by'])) {

            $query->where(
                'recorded_by',
                $filters['recorded_by']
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

    public function getPayment(int $id): Payment
    {
        return Payment::query()
            ->with([
                'booking.room',
                'booking.user',
                'recordedBy'
            ])
            ->findOrFail($id);
    }

    public function markAsPaid(
        User $admin,
        int $id
    ): Payment
    {
        if ($admin->role !== 'admin') {

            abort(
                403,
                'Only administrators can record payments.'
            );
        }

        $existingPayment = Payment::query()
            ->findOrFail($id);

        $existingBooking = Booking::query()
            ->findOrFail($existingPayment->booking_id);

        return DB::transaction(function () use (
            $admin,
            $id,
            $existingBooking
        ) {

            $room = Room::query()
                ->lockForUpdate()
                ->findOrFail($existingBooking->room_id);

            $booking = Booking::query()
                ->where('room_id', $room->id)
                ->lockForUpdate()
                ->findOrFail($existingBooking->id);

            $payment = Payment::query()
                ->where('booking_id', $booking->id)
                ->lockForUpdate()
                ->findOrFail($id);

            if ($payment->status === 'paid') {

                abort(
                    409,
                    'This payment has already been recorded.'
                );
            }

            if ($payment->status !== 'pending') {

                abort(
                    409,
                    'This payment cannot be recorded.'
                );
            }

            if ($booking->status !== 'confirmed') {

                abort(
                    409,
                    'Payments can only be recorded for confirmed reservations.'
                );
            }

            $payment->status = 'paid';

            $payment->paid_at = now();

            $payment->recorded_by = $admin->id;

            $payment->save();

            return $payment->load([
                'booking.room',
                'booking.user',
                'recordedBy'
            ]);

        }, 3);
    }
}
