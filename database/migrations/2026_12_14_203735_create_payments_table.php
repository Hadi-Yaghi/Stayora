<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {

            $table->id();

            $table->foreignId('booking_id')
                  ->unique()
                  ->constrained('bookings')
                  ->restrictOnDelete();

            $table->decimal('amount', 10, 2);

            $table->enum('payment_method', ['pay_at_hotel'])
                  ->default('pay_at_hotel');

            $table->enum('status', ['pending', 'paid'])
                  ->default('pending');

            $table->timestamp('paid_at')->nullable();

            $table->foreignId('recorded_by')
                  ->nullable()
                  ->constrained('users')
                  ->nullOnDelete();

            $table->timestamps();

            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};