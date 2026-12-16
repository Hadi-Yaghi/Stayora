<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rooms', function (Blueprint $table) {

            $table->string('room_number', 10)->change();

            $table->enum('room_type', [
                'classic',
                'deluxe',
                'family',
                'suite'
            ])->change();

            $table->text('description')->nullable(false)->change();
        });

        if (!Schema::hasIndex(
            'rooms',
            'rooms_is_active_room_type_price_per_night_index'
        )) {
            Schema::table('rooms', function (Blueprint $table) {

                $table->index([
                    'is_active',
                    'room_type',
                    'price_per_night'
                ]);
            });
        }
    }

    public function down(): void
    {
        Schema::table('rooms', function (Blueprint $table) {

            $table->dropIndex([
                'is_active',
                'room_type',
                'price_per_night'
            ]);

            $table->string('room_number', 255)->change();

            $table->string('room_type', 255)->change();

            $table->text('description')->nullable()->change();
        });
    }
};