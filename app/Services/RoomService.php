<?php

namespace App\Services;

use App\Models\Room;
use Illuminate\Database\Eloquent\Collection;

class RoomService
{
    public function getRooms(
        array $filters = [],
        bool $admin = false
    ): Collection
    {
        $query = Room::query();

        if (!$admin) {
            $query->where('is_active', true);
        }

        if (!empty($filters['search'])) {

            $search = $filters['search'];

            $query->where(function ($q) use ($search) {

                $q->where(
                    'name',
                    'like',
                    "%{$search}%"
                )->orWhere(
                    'room_number',
                    'like',
                    "%{$search}%"
                );

            });
        }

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

        if (isset($filters['guests'])) {

            $query->where(
                'max_guests',
                '>=',
                $filters['guests']
            );
        }

        if ($admin && isset($filters['is_active'])) {

            $query->where(
                'is_active',
                $filters['is_active']
            );
        }

        return $query
            ->orderBy('price_per_night')
            ->get();
    }

    public function getRoomById(
        int $id,
        bool $admin = false
    ): Room
    {
        $query = Room::query();

        if (!$admin) {
            $query->where('is_active', true);
        }

        return $query->findOrFail($id);
    }
}
