<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Booking;
use App\Services\BookingService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class CustomerBookingTest extends TestCase
{
    private function createCustomer(): User
    {
        $user = new User();

        $user->id = 1;
        $user->role = 'customer';
        $user->email_verified_at = now();

        return $user;
    }

    private function createBooking(
        string $status = 'pending'
    ): Booking
    {
        $booking = new Booking();

        $booking->id = 1;
        $booking->booking_reference = 'BB-TEST1234567890';
        $booking->user_id = 1;
        $booking->room_id = 1;
        $booking->guest_name = 'Test Customer';
        $booking->guest_email = 'customer@example.com';
        $booking->guest_phone = '70123456';

        $booking->check_in = now()->addDays(5);
        $booking->check_out = now()->addDays(10);

        $booking->guest_count = 2;
        $booking->price_per_night = '85.00';
        $booking->total_amount = '425.00';
        $booking->status = $status;
        $booking->created_at = now();
        $booking->updated_at = now();

        if ($status === 'cancelled') {
            $booking->cancelled_at = now();
        }

        return $booking;
    }

    public function test_guest_cannot_view_bookings(): void
    {
        $this->getJson('/api/customer/bookings')
            ->assertStatus(401);
    }

    public function test_guest_cannot_view_booking_details(): void
    {
        $this->getJson('/api/customer/bookings/1')
            ->assertStatus(401);
    }

    public function test_guest_cannot_cancel_booking(): void
    {
        $this->patchJson('/api/customer/bookings/1/cancel')
            ->assertStatus(401);
    }

    public function test_admin_cannot_access_customer_bookings(): void
    {
        $user = new User();

        $user->id = 2;
        $user->role = 'admin';

        $this->actingAs($user, 'web');

        $this->getJson('/api/customer/bookings')
            ->assertStatus(403);
    }
#[\PHPUnit\Framework\Attributes\Group('requires-models')]
    public function test_customer_can_view_booking_history(): void
    {
        $user = $this->createCustomer();

        $booking = $this->createBooking();

        $this->actingAs($user, 'web');

        $this->mock(BookingService::class)
            ->shouldReceive('getCustomerBookings')
            ->once()
            ->with($user)
            ->andReturn(new Collection([$booking]));

        $this->getJson('/api/customer/bookings')
            ->assertStatus(200)
            ->assertJsonPath('count', 1)
            ->assertJsonPath('bookings.0.id', 1)
            ->assertJsonPath('bookings.0.status', 'pending')
            ->assertJsonPath('bookings.0.total_amount', '425.00');
    }

    public function test_customer_with_no_bookings(): void
    {
        $user = $this->createCustomer();

        $this->actingAs($user, 'web');

        $this->mock(BookingService::class)
            ->shouldReceive('getCustomerBookings')
            ->once()
            ->with($user)
            ->andReturn(new Collection());

        $this->getJson('/api/customer/bookings')
            ->assertStatus(200)
            ->assertJson([
                'bookings' => [],
                'count' => 0
            ]);
    }
#[\PHPUnit\Framework\Attributes\Group('requires-models')]
    public function test_customer_can_view_booking_details(): void
    {
        $user = $this->createCustomer();

        $booking = $this->createBooking();

        $this->actingAs($user, 'web');

        $this->mock(BookingService::class)
            ->shouldReceive('getCustomerBooking')
            ->once()
            ->with($user, 1)
            ->andReturn($booking);

        $this->getJson('/api/customer/bookings/1')
            ->assertStatus(200)
            ->assertJsonPath('booking.id', 1)
            ->assertJsonPath('booking.nights', 5)
            ->assertJsonPath('booking.total_amount', '425.00');
    }

    public function test_unavailable_booking_returns_not_found(): void
    {
        $user = $this->createCustomer();

        $this->actingAs($user, 'web');

        $this->mock(BookingService::class)
            ->shouldReceive('getCustomerBooking')
            ->once()
            ->with($user, 99)
            ->andThrow(
                (new ModelNotFoundException())
                    ->setModel(Booking::class, [99])
            );

        $this->getJson('/api/customer/bookings/99')
            ->assertStatus(404);
    }
#[\PHPUnit\Framework\Attributes\Group('requires-models')]
    public function test_customer_can_cancel_booking(): void
    {
        $user = $this->createCustomer();

        $booking = $this->createBooking('cancelled');

        $this->actingAs($user, 'web');

        $this->mock(BookingService::class)
            ->shouldReceive('cancelCustomerBooking')
            ->once()
            ->with($user, 1)
            ->andReturn($booking);

        $this->patchJson('/api/customer/bookings/1/cancel')
            ->assertStatus(200)
            ->assertJsonPath('booking.status', 'cancelled')
            ->assertJsonPath(
                'message',
                'Reservation cancelled successfully.'
            );
    }

    public function test_ineligible_cancellation_returns_conflict(): void
    {
        $user = $this->createCustomer();

        $this->actingAs($user, 'web');

        $this->mock(BookingService::class)
            ->shouldReceive('cancelCustomerBooking')
            ->once()
            ->with($user, 1)
            ->andThrow(
                new HttpException(
                    409,
                    'This reservation cannot be cancelled.'
                )
            );

        $this->patchJson('/api/customer/bookings/1/cancel')
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'This reservation cannot be cancelled.'
            );
    }

    public function test_unverified_customer_can_view_bookings(): void
    {
        $user = $this->createCustomer();

        $user->email_verified_at = null;

        $this->actingAs($user, 'web');

        $this->mock(BookingService::class)
            ->shouldReceive('getCustomerBookings')
            ->once()
            ->with($user)
            ->andReturn(new Collection());

        $this->getJson('/api/customer/bookings')
            ->assertStatus(200);
    }
}
