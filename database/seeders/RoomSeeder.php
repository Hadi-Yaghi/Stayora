<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoomSeeder extends Seeder
{
    public function run(): void
    {
        $rooms = [
            [
                'room_number' => '101',
                'name' => 'Classic Room',
                'room_type' => 'classic',
                'description' => 'A comfortable and elegant classic room.',
                'price_per_night' => 85.00,
                'max_guests' => 2,
                'size_m2' => 28.00,
                'image_path' => 'classic.jpg',
                'is_active' => true,
            ],
            [
                'room_number' => '102',
                'name' => 'Deluxe Room',
                'room_type' => 'deluxe',
                'description' => 'A spacious room with premium comfort.',
                'price_per_night' => 120.00,
                'max_guests' => 2,
                'size_m2' => 38.00,
                'image_path' => 'room0.jpg',
                'is_active' => true,
            ],
            [
                'room_number' => '201',
                'name' => 'Family Suite',
                'room_type' => 'family',
                'description' => 'A spacious suite ideal for families.',
                'price_per_night' => 180.00,
                'max_guests' => 4,
                'size_m2' => 56.00,
                'image_path' => 'room2.jpg',
                'is_active' => true,
            ],
            [
                'room_number' => '301',
                'name' => 'Signature Suite',
                'room_type' => 'suite',
                'description' => 'A luxurious suite with elegant interiors.',
                'price_per_night' => 250.00,
                'max_guests' => 3,
                'size_m2' => 70.00,
                'image_path' => 'room1.jpg',
                'is_active' => true,
            ],
        ];

        foreach ($rooms as $room) {

            $exists = DB::table('rooms')
                ->where('room_number', $room['room_number'])
                ->exists();

            if (!$exists) {

                DB::table('rooms')->insert(
                    array_merge($room, [
                        'created_at' => now(),
                        'updated_at' => now(),
                    ])
                );
            }
        }
    }
}