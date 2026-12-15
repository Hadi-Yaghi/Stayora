<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Booking;
use App\Services\DashboardService;
use Illuminate\Database\Eloquent\Collection;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    private function createAdmin(): User
    {
        $user = new User();

        $user->id = 1;
        $user->full_name = 'Hotel Administrator';
        $user->email = 'admin@example.com';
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

    private function createDashboard(): array
    {
        return [

            'rooms' => [

                'total_rooms' => 22,
                'active_rooms' => 20,
                'inactive_rooms' => 2,
                'available_rooms' => 3,
                'occupied_rooms' => 15,
                'reserved_pending_rooms' => 2,
                'occupancy_rate' => 75

            ],

            'bookings' => [

                'total_bookings' => 150,
                'pending_verification_bookings' => 5,
                'pending_bookings' => 10,
                'confirmed_bookings' => 30,
                'rejected_bookings' => 5,
                'cancelled_bookings' => 10,
                'completed_bookings' => 90,
                'today_check_ins' => 4,
                'today_check_outs' => 3

            ],

            'customers' => [

                'total_customers' => 100,
                'verified_customers' => 85,
                'unverified_customers' => 15

            ],

            'revenue' => [

                'total_revenue' => '25000.00',
                'monthly_revenue' => '3200.00',
                'outstanding_amount' => '4500.00',
                'outstanding_payments_count' => 12

            ],

            'charts' => [

                'labels' => [
                    'Jul 2026',
                    'Aug 2026',
                    'Sep 2026',
                    'Oct 2026',
                    'Nov 2026',
                    'Dec 2026'
                ],

                'revenue' => [
                    '1200.00',
                    '1850.00',
                    '2100.00',
                    '1750.00',
                    '2800.00',
                    '3200.00'
                ],

                'bookings' => [
                    12,
                    18,
                    21,
                    17,
                    28,
                    32
                ]

            ],

            'recent_bookings' => new Collection()

        ];
    }

    private function mockDashboard(array $dashboard): void
    {
        $this->mock(DashboardService::class)
            ->shouldReceive('getDashboard')
            ->once()
            ->andReturn($dashboard);
    }


    // Authentication and Authorization Tests

    public function test_guest_cannot_access_dashboard(): void
    {
        $this->getJson('/api/admin/dashboard')
            ->assertStatus(401);
    }

    public function test_customer_cannot_access_dashboard(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(403);
    }

    public function test_admin_can_access_dashboard(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard(
            $this->createDashboard()
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonStructure([

                'rooms',
                'bookings',
                'customers',
                'revenue',
                'charts',
                'recent_bookings',
                'generated_at'

            ]);
    }


    // Room Statistics Tests

    public function test_dashboard_returns_room_statistics(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard(
            $this->createDashboard()
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('rooms.total_rooms', 22)
            ->assertJsonPath('rooms.active_rooms', 20)
            ->assertJsonPath('rooms.inactive_rooms', 2)
            ->assertJsonPath('rooms.available_rooms', 3)
            ->assertJsonPath('rooms.occupied_rooms', 15)
            ->assertJsonPath('rooms.reserved_pending_rooms', 2)
            ->assertJsonPath('rooms.occupancy_rate', 75);
    }

    public function test_dashboard_supports_zero_room_statistics(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $dashboard = $this->createDashboard();

        $dashboard['rooms'] = [

            'total_rooms' => 0,
            'active_rooms' => 0,
            'inactive_rooms' => 0,
            'available_rooms' => 0,
            'occupied_rooms' => 0,
            'reserved_pending_rooms' => 0,
            'occupancy_rate' => 0

        ];

        $this->mockDashboard($dashboard);

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('rooms.total_rooms', 0)
            ->assertJsonPath('rooms.active_rooms', 0)
            ->assertJsonPath('rooms.occupancy_rate', 0);
    }


    // Reservation Statistics Tests

    public function test_dashboard_returns_booking_statistics(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard(
            $this->createDashboard()
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('bookings.total_bookings', 150)
            ->assertJsonPath(
                'bookings.pending_verification_bookings',
                5
            )
            ->assertJsonPath('bookings.pending_bookings', 10)
            ->assertJsonPath('bookings.confirmed_bookings', 30)
            ->assertJsonPath('bookings.rejected_bookings', 5)
            ->assertJsonPath('bookings.cancelled_bookings', 10)
            ->assertJsonPath('bookings.completed_bookings', 90);
    }

    public function test_dashboard_returns_today_check_ins_and_check_outs(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard(
            $this->createDashboard()
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('bookings.today_check_ins', 4)
            ->assertJsonPath('bookings.today_check_outs', 3);
    }


    // Customer Statistics Tests

    public function test_dashboard_returns_customer_statistics(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard(
            $this->createDashboard()
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('customers.total_customers', 100)
            ->assertJsonPath('customers.verified_customers', 85)
            ->assertJsonPath(
                'customers.unverified_customers',
                15
            );
    }


    // Revenue Statistics Tests

    public function test_dashboard_returns_revenue_statistics(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard(
            $this->createDashboard()
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonPath(
                'revenue.total_revenue',
                '25000.00'
            )
            ->assertJsonPath(
                'revenue.monthly_revenue',
                '3200.00'
            )
            ->assertJsonPath(
                'revenue.outstanding_amount',
                '4500.00'
            )
            ->assertJsonPath(
                'revenue.outstanding_payments_count',
                12
            );
    }

    public function test_dashboard_supports_zero_revenue(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $dashboard = $this->createDashboard();

        $dashboard['revenue'] = [

            'total_revenue' => '0.00',
            'monthly_revenue' => '0.00',
            'outstanding_amount' => '0.00',
            'outstanding_payments_count' => 0

        ];

        $this->mockDashboard($dashboard);

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('revenue.total_revenue', '0.00')
            ->assertJsonPath('revenue.monthly_revenue', '0.00')
            ->assertJsonPath('revenue.outstanding_amount', '0.00')
            ->assertJsonPath(
                'revenue.outstanding_payments_count',
                0
            );
    }


    // Chart Tests

    public function test_dashboard_returns_six_months_of_chart_data(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard(
            $this->createDashboard()
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonCount(6, 'charts.labels')
            ->assertJsonCount(6, 'charts.revenue')
            ->assertJsonCount(6, 'charts.bookings')
            ->assertJsonPath('charts.labels.0', 'Jul 2026')
            ->assertJsonPath('charts.labels.5', 'Dec 2026')
            ->assertJsonPath('charts.revenue.5', '3200.00')
            ->assertJsonPath('charts.bookings.5', 32);
    }


    // Recent Reservation Tests

    public function test_dashboard_supports_empty_recent_bookings(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard(
            $this->createDashboard()
        );

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('recent_bookings', []);
    }

    public function test_dashboard_returns_recent_bookings(): void
    {
        if (!class_exists(Booking::class)) {

            $this->markTestSkipped(
                'Booking model is not available yet.'
            );
        }

        $booking = new Booking();

        $booking->id = 12;
        $booking->booking_reference = 'BB-1234567890ABCDEF';
        $booking->user_id = 2;
        $booking->room_id = 1;

        $booking->guest_name = 'Test Customer';
        $booking->guest_email = 'customer@example.com';
        $booking->guest_phone = '70123456';

        $booking->check_in = '2027-01-20';
        $booking->check_out = '2027-01-25';

        $booking->guest_count = 2;
        $booking->price_per_night = '85.00';
        $booking->total_amount = '425.00';
        $booking->status = 'confirmed';

        $booking->verified_at = now();
        $booking->approved_at = now();
        $booking->cancelled_at = null;
        $booking->completed_at = null;

        $booking->created_at = now();
        $booking->updated_at = now();

        $booking->setRelation('payment', null);

        $dashboard = $this->createDashboard();

        $dashboard['recent_bookings'] = new Collection([
            $booking
        ]);

        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mockDashboard($dashboard);

        $this->getJson('/api/admin/dashboard')
            ->assertStatus(200)
            ->assertJsonCount(1, 'recent_bookings')
            ->assertJsonPath('recent_bookings.0.id', 12)
            ->assertJsonPath(
                'recent_bookings.0.booking_reference',
                'BB-1234567890ABCDEF'
            )
            ->assertJsonPath(
                'recent_bookings.0.status',
                'confirmed'
            )
            ->assertJsonPath(
                'recent_bookings.0.total_amount',
                '425.00'
            )
            ->assertJsonPath('recent_bookings.0.nights', 5);
    }
}
