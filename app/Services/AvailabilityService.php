<?php

namespace App\Services;

use App\Models\Room;
use App\Models\Booking;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class AvailabilityService
{
    public const BLOCKING_STATUSES = [
        'pending',
        'confirmed'
    ];

    public function getAvailableRooms(
        array $filters
    ): Collection
    {
        $query = Room::query()
            ->where('is_active', true)
            ->where('max_guests', '>=', $filters['guests']);

        if (!empty($filters['room_type'])) {

            $query->where(
                'room_type',
                $filters['room_type']
            );
        }

        if (isset($filters['max_price'])) {

            $query->where(
                'price_per_night',
                '<=',
                $filters['max_price']
            );
        }

        $query->whereDoesntHave(
            'bookings',
            function (Builder $query) use ($filters) {

                $this->applyOverlapConditions(
                    $query,
                    $filters['check_in'],
                    $filters['check_out']
                );
            }
        );

        return $query
            ->orderBy('price_per_night')
            ->get();
    }

    public function isRoomAvailable(
        int $roomId,
        string $checkIn,
        string $checkOut,
        int $guests,
        ?int $excludeBookingId = null
    ): bool
    {
        $room = Room::query()
            ->where('is_active', true)
            ->where('max_guests', '>=', $guests)
            ->find($roomId);

        if (!$room) {
            return false;
        }

        $query = Booking::query()
            ->where('room_id', $roomId);

        $this->applyOverlapConditions(
            $query,
            $checkIn,
            $checkOut
        );

        if ($excludeBookingId !== null) {

            $query->where(
                'id',
                '!=',
                $excludeBookingId
            );
        }

        return !$query->exists();
    }

    private function applyOverlapConditions(
        Builder $query,
        string $checkIn,
        string $checkOut
    ): Builder
    {
        return $query
            ->whereIn(
                'status',
                self::BLOCKING_STATUSES
            )
            ->where('check_in', '<', $checkOut)
            ->where('check_out', '>', $checkIn);
    }
}
