<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("
            ALTER TABLE rooms
            ADD CONSTRAINT chk_room_values
            CHECK (
                price_per_night > 0
                AND max_guests > 0
                AND size_m2 > 0
            )
        ");

        DB::statement("
            ALTER TABLE bookings
            ADD CONSTRAINT chk_booking_values
            CHECK (
                check_out > check_in
                AND guest_count > 0
                AND price_per_night > 0
                AND total_amount > 0
            )
        ");

        DB::statement("
            ALTER TABLE payments
            ADD CONSTRAINT chk_payment_amount
            CHECK (amount > 0)
        ");
    }

    public function down(): void
    {
        $version = DB::selectOne(
            'SELECT VERSION() AS version'
        )->version;

        $drop = str_contains(
            strtolower($version), 'mariadb'
        ) ? 'DROP CONSTRAINT' : 'DROP CHECK';

        DB::statement("
            ALTER TABLE payments
            $drop chk_payment_amount
        ");

        DB::statement("
            ALTER TABLE bookings
            $drop chk_booking_values
        ");

        DB::statement("
            ALTER TABLE rooms
            $drop chk_room_values
        ");
    }
};