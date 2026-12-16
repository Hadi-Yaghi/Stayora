<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('rooms', 'name')) {
            Schema::table('rooms', function (Blueprint $table) {
                $table->string('name', 100);
            });
        }

        if (!Schema::hasColumn('rooms', 'size_m2')) {
            Schema::table('rooms', function (Blueprint $table) {
                $table->decimal('size_m2', 6, 2);
            });
        }

        if (
            Schema::hasColumn('rooms', 'capacity') &&
            !Schema::hasColumn('rooms', 'max_guests')
        ) {
            DB::statement("
                ALTER TABLE rooms
                CHANGE COLUMN capacity max_guests
                INT UNSIGNED NOT NULL
            ");
        }
    }

    public function down(): void
    {
        if (
            Schema::hasColumn('rooms', 'max_guests') &&
            !Schema::hasColumn('rooms', 'capacity')
        ) {
            DB::statement("
                ALTER TABLE rooms
                CHANGE COLUMN max_guests capacity
                INT UNSIGNED NOT NULL
            ");
        }

        Schema::table('rooms', function (Blueprint $table) {

            $table->dropColumn(['name', 'size_m2']);

        });
    }
};