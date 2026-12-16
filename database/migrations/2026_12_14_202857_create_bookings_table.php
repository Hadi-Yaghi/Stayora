<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {

            $table->id();

            $table->string('booking_reference', 30)->unique();

            $table->foreignId('user_id')
                  ->constrained('users')
                  ->restrictOnDelete();

            $table->foreignId('room_id')
                  ->constrained('rooms')
                  ->restrictOnDelete();

            $table->string('guest_name', 100);
            $table->string('guest_email', 255);
            $table->string('guest_phone', 25);

            $table->date('check_in');
            $table->date('check_out');

            $table->unsignedInteger('guest_count');

            $table->decimal('price_per_night', 10, 2);
            $table->decimal('total_amount', 10, 2);

            $table->enum('status', [
                'pending_verification',
                'pending',
                'confirmed',
                'rejected',
                'cancelled',
                'completed'
            ])->default('pending_verification');

            $table->timestamp('verified_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamp('completed_at')->nullable();

            $table->timestamps();

            $table->index([
                'room_id',
                'status',
                'check_in',
                'check_out'
            ]);

            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};