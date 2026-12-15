<?php

namespace App\Services;

use App\Models\Room;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Arr;
use RuntimeException;
use Throwable;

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

    public function createRoom(array $data): Room
    {
        return $this->saveRoom($data);
    }

    public function updateRoom(
        int $id,
        array $data
    ): Room
    {
        return $this->saveRoom($data, $id);
    }

    private function saveRoom(
        array $data,
        ?int $id = null
    ): Room
    {
        $uploadedPath = null;

        if (isset($data['image'])) {

            $uploadedPath = $data['image']
                ->store('rooms', 'public');

            if ($uploadedPath === false) {

                throw new RuntimeException(
                    'Unable to store room image.'
                );
            }
        }

        try {

            return DB::transaction(function () use (
                $data,
                $id,
                $uploadedPath
            ) {

                if ($id === null) {

                    $room = new Room();
                    $room->is_active = true;

                } else {

                    $room = Room::query()
                        ->lockForUpdate()
                        ->findOrFail($id);
                }

                $attributes = Arr::only($data, [
                    'room_number',
                    'name',
                    'room_type',
                    'description',
                    'price_per_night',
                    'max_guests',
                    'size_m2',
                    'is_active'
                ]);

                foreach ($attributes as $key => $value) {

                    $room->{$key} = $value;
                }

                if ($uploadedPath !== null) {

                    $room->image_path =
                        'storage/' . $uploadedPath;
                }

                $room->save();

                return $room;
            });

        } catch (Throwable $exception) {

            if ($uploadedPath !== null) {

                Storage::disk('public')
                    ->delete($uploadedPath);
            }

            throw $exception;
        }
    }
}
