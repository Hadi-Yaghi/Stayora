<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Booking;
use App\Services\AdminBookingService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Pagination\LengthAwarePaginator;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class AdminBookingTest extends TestCase
{
    private function createAdmin(): User
    {
        $user = new User();

        $user->id = 1;
        $user->role = 'admin';

        return $user;
    }

    private function createCustomer(): User
    {
        $user = new User();

        $user->id = 2;
        $user->role = 'customer';
        $user->email_verified_at = now();

        return $user;
    }

    private function createBooking(
        string $status = 'pending'
    ): Booking
    {
        if (!class_exists(Booking::class)) {

            $this->markTestSkipped(
                'Booking model is not available yet.'
            );
        }

        $booking = new Booking();

        $booking->id = 1;
        $booking->booking_reference = 'BB-1234567890ABCDEF';

        $booking->user_id = 2;
        $booking->room_id = 1;

        $booking->guest_name = 'Test Guest';
        $booking->guest_email = 'guest@example.com';
        $booking->guest_phone = '70123456';

        $booking->check_in = now()->addDays(5);
        $booking->check_out = now()->addDays(10);

        $booking->guest_count = 2;
        $booking->price_per_night = '85.00';
        $booking->total_amount = '425.00';

        $booking->status = $status;

        $booking->verified_at = now();
        $booking->created_at = now();
        $booking->updated_at = now();

        return $booking;
    }

    private function emptyPaginator(
        int $perPage = 20,
        int $page = 1
    ): LengthAwarePaginator
    {
        return new LengthAwarePaginator(
            new Collection(),
            0,
            $perPage,
            $page
        );
    }

    // Authentication Tests

    public function test_guest_cannot_view_admin_bookings(): void
    {
        $this->getJson('/api/admin/bookings')
            ->assertStatus(401);
    }

    public function test_guest_cannot_view_admin_booking_details(): void
    {
        $this->getJson('/api/admin/bookings/1')
            ->assertStatus(401);
    }

    public function test_guest_cannot_update_booking_status(): void
    {
        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'confirmed'
        ])->assertStatus(401);
    }

    // Role Authorization Tests

    public function test_customer_cannot_view_admin_bookings(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->getJson('/api/admin/bookings')
            ->assertStatus(403);
    }

    public function test_customer_cannot_view_admin_booking_details(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->getJson('/api/admin/bookings/1')
            ->assertStatus(403);
    }

    public function test_customer_cannot_update_booking_status(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'confirmed'
        ])->assertStatus(403);
    }

    // Filter Validation Tests

    public function test_invalid_status_filter_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/bookings?status=invalid'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');
    }

    public function test_invalid_room_type_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/bookings?room_type=invalid'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('room_type');
    }

    public function test_invalid_payment_status_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/bookings?payment_status=invalid'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('payment_status');
    }

    public function test_invalid_sort_column_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/bookings?sort_by=password'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('sort_by');
    }

    public function test_invalid_sort_direction_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/bookings?sort_direction=invalid'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('sort_direction');
    }

    public function test_invalid_page_number_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/bookings?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_excessive_page_size_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/bookings?per_page=101')
            ->assertStatus(422)
            ->assertJsonValidationErrors('per_page');
    }

    public function test_invalid_date_range_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/bookings?' .
            'check_in_from=2027-01-25&' .
            'check_in_to=2027-01-20'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('check_in_to');
    }

    // Status Validation Tests

    public function test_status_is_required(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->patchJson('/api/admin/bookings/1/status')
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');
    }

    public function test_invalid_status_update_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'invalid'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');
    }

    public function test_admin_cannot_set_pending_verification(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'pending_verification'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');
    }

    public function test_admin_cannot_set_pending_status(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'pending'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');
    }

    // Controller and Pagination Tests

    public function test_admin_can_view_empty_booking_list(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('getBookings')
            ->once()
            ->with([])
            ->andReturn($this->emptyPaginator());

        $this->getJson('/api/admin/bookings')
            ->assertStatus(200)
            ->assertJsonPath('bookings', [])
            ->assertJsonPath('pagination.total', 0)
            ->assertJsonPath('pagination.current_page', 1)
            ->assertJsonPath('pagination.per_page', 20);
    }

    public function test_admin_can_filter_bookings(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('getBookings')
            ->once()
            ->with([
                'status' => 'confirmed',
                'room_type' => 'deluxe'
            ])
            ->andReturn($this->emptyPaginator());

        $this->getJson(
            '/api/admin/bookings?status=confirmed&room_type=deluxe'
        )->assertStatus(200);
    }

    public function test_admin_can_use_custom_pagination(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('getBookings')
            ->once()
            ->withArgs(function (array $filters) {

                return (int) $filters['page'] === 2
                    && (int) $filters['per_page'] === 10;

            })
            ->andReturn($this->emptyPaginator(10, 2));

        $this->getJson(
            '/api/admin/bookings?page=2&per_page=10'
        )
            ->assertStatus(200)
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.per_page', 10);
    }

    public function test_missing_booking_returns_not_found(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('getBooking')
            ->once()
            ->with(99)
            ->andThrow(
                (new ModelNotFoundException())
                    ->setModel(Booking::class, [99])
            );

        $this->getJson('/api/admin/bookings/99')
            ->assertStatus(404);
    }

    public function test_invalid_status_transition_returns_conflict(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('updateStatus')
            ->once()
            ->with(1, 'confirmed')
            ->andThrow(
                new HttpException(
                    409,
                    'Cannot change reservation status.'
                )
            );

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'confirmed'
        ])->assertStatus(409);
    }

    // Tests Requiring Booking Model

    public function test_admin_can_view_booking_list(): void
    {
        $booking = $this->createBooking();

        $this->actingAs($this->createAdmin(), 'web');

        $paginator = new LengthAwarePaginator(
            new Collection([$booking]),
            1,
            20,
            1
        );

        $this->mock(AdminBookingService::class)
            ->shouldReceive('getBookings')
            ->once()
            ->with([])
            ->andReturn($paginator);

        $this->getJson('/api/admin/bookings')
            ->assertStatus(200)
            ->assertJsonPath('bookings.0.id', 1)
            ->assertJsonPath('pagination.total', 1);
    }

    public function test_admin_can_view_booking_details(): void
    {
        $booking = $this->createBooking();

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('getBooking')
            ->once()
            ->with(1)
            ->andReturn($booking);

        $this->getJson('/api/admin/bookings/1')
            ->assertStatus(200)
            ->assertJsonPath('booking.id', 1)
            ->assertJsonPath('booking.total_amount', '425.00');
    }

    public function test_admin_can_confirm_booking(): void
    {
        $booking = $this->createBooking('confirmed');

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('updateStatus')
            ->once()
            ->with(1, 'confirmed')
            ->andReturn($booking);

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'confirmed'
        ])
            ->assertStatus(200)
            ->assertJsonPath('booking.status', 'confirmed')
            ->assertJsonPath(
                'message',
                'Reservation confirmed successfully.'
            );
    }

    public function test_admin_can_reject_booking(): void
    {
        $booking = $this->createBooking('rejected');

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('updateStatus')
            ->once()
            ->with(1, 'rejected')
            ->andReturn($booking);

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'rejected'
        ])
            ->assertStatus(200)
            ->assertJsonPath('booking.status', 'rejected');
    }

    public function test_admin_can_cancel_booking(): void
    {
        $booking = $this->createBooking('cancelled');

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('updateStatus')
            ->once()
            ->with(1, 'cancelled')
            ->andReturn($booking);

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'cancelled'
        ])
            ->assertStatus(200)
            ->assertJsonPath('booking.status', 'cancelled');
    }

    public function test_admin_can_complete_booking(): void
    {
        $booking = $this->createBooking('completed');

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminBookingService::class)
            ->shouldReceive('updateStatus')
            ->once()
            ->with(1, 'completed')
            ->andReturn($booking);

        $this->patchJson('/api/admin/bookings/1/status', [
            'status' => 'completed'
        ])
            ->assertStatus(200)
            ->assertJsonPath('booking.status', 'completed');
    }
}
