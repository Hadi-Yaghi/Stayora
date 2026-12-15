<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\BookingService;
use App\Services\AvailabilityService;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class BookingTest extends TestCase
{
    private BookingService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = new BookingService(
            new AvailabilityService()
        );
    }

    public function test_calculate_number_of_nights(): void
    {
        $nights = $this->service->calculateNights(
            '2027-01-20',
            '2027-01-25'
        );

        $this->assertSame(5, $nights);
    }

    public function test_single_night_reservation(): void
    {
        $nights = $this->service->calculateNights(
            '2027-01-20',
            '2027-01-21'
        );

        $this->assertSame(1, $nights);
    }

    public function test_reservation_across_two_years(): void
    {
        $nights = $this->service->calculateNights(
            '2027-12-30',
            '2028-01-02'
        );

        $this->assertSame(3, $nights);
    }

    public function test_same_checkin_and_checkout_is_rejected(): void
    {
        $this->expectException(ValidationException::class);

        $this->service->calculateNights(
            '2027-01-20',
            '2027-01-20'
        );
    }

    public function test_checkout_before_checkin_is_rejected(): void
    {
        $this->expectException(ValidationException::class);

        $this->service->calculateNights(
            '2027-01-25',
            '2027-01-20'
        );
    }

    public function test_total_price_calculation(): void
    {
        $total = $this->service->calculateTotal(
            '85.00',
            5
        );

        $this->assertSame('425.00', $total);
    }

    public function test_decimal_price_calculation(): void
    {
        $total = $this->service->calculateTotal(
            '85.75',
            5
        );

        $this->assertSame('428.75', $total);
    }

    public function test_price_precision(): void
    {
        $total = $this->service->calculateTotal(
            '0.10',
            3
        );

        $this->assertSame('0.30', $total);
    }

    public function test_total_amount_overflow_is_rejected(): void
    {
        $this->expectException(ValidationException::class);

        $this->service->calculateTotal(
            '99999999.99',
            2
        );
    }

    public function test_guest_cannot_create_booking(): void
    {
        $this->postJson('/api/customer/bookings')
            ->assertStatus(401);
    }

    public function test_unverified_customer_cannot_create_booking(): void
    {
        $user = new User();

        $user->id = 1;
        $user->role = 'customer';
        $user->email_verified_at = null;

        $this->actingAs($user, 'web');

        $this->postJson('/api/customer/bookings')
            ->assertStatus(403);
    }

    public function test_admin_cannot_create_customer_booking(): void
    {
        $user = new User();

        $user->id = 2;
        $user->role = 'admin';
        $user->email_verified_at = now();

        $this->actingAs($user, 'web');

        $this->postJson('/api/customer/bookings')
            ->assertStatus(403);
    }

    public function test_guest_cannot_verify_booking(): void
    {
        $this->postJson(
            '/api/customer/bookings/1/verify',
            ['code' => '123456']
        )->assertStatus(401);
    }

    public function test_guest_cannot_resend_booking_code(): void
    {
        $this->postJson(
            '/api/customer/bookings/1/resend-code'
        )->assertStatus(401);
    }
}
