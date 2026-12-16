<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('verification_codes', function (Blueprint $table) {

            $table->id();

            $table->foreignId('user_id')
                  ->constrained('users')
                  ->restrictOnDelete();

            $table->foreignId('booking_id')
                  ->nullable()
                  ->constrained('bookings')
                  ->restrictOnDelete();

            $table->string('email', 255);

            $table->string('code_hash', 255);

            $table->enum('purpose', [
                'email_verification',
                'booking_verification'
            ]);

            $table->timestamp('expires_at');

            $table->timestamp('used_at')->nullable();

            $table->unsignedInteger('attempts')->default(0);

            $table->timestamp('created_at')->useCurrent();

            $table->index(['user_id', 'purpose', 'created_at']);

            $table->index(['booking_id', 'purpose']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('verification_codes');
    }
};