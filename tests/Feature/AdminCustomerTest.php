<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AdminCustomerService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminCustomerTest extends TestCase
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
        $user->full_name = 'Test Customer';
        $user->email = 'customer@example.com';
        $user->phone = '70123456';
        $user->role = 'customer';

        $user->password = Hash::make('Password123');
        $user->remember_token = 'test-token';

        $user->email_verified_at = now();
        $user->created_at = now();
        $user->updated_at = now();

        $user->bookings_count = 5;
        $user->pending_bookings_count = 1;
        $user->confirmed_bookings_count = 2;
        $user->completed_bookings_count = 1;
        $user->cancelled_bookings_count = 1;

        $user->total_spent = '605.00';
        $user->last_booking_at = now()->toDateTimeString();

        return $user;
    }

    private function createPaginator(
        array $customers = [],
        int $perPage = 20,
        int $page = 1
    ): LengthAwarePaginator
    {
        return new LengthAwarePaginator(
            new Collection($customers),
            count($customers),
            $perPage,
            $page
        );
    }

    // Authentication Tests

    public function test_guest_cannot_view_customers(): void
    {
        $this->getJson('/api/admin/customers')
            ->assertStatus(401);
    }

    public function test_guest_cannot_view_customer_details(): void
    {
        $this->getJson('/api/admin/customers/2')
            ->assertStatus(401);
    }

    // Authorization Tests

    public function test_customer_cannot_view_admin_customer_list(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->getJson('/api/admin/customers')
            ->assertStatus(403);
    }

    public function test_customer_cannot_view_admin_customer_details(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->getJson('/api/admin/customers/2')
            ->assertStatus(403);
    }

    // Filter Validation Tests

    public function test_excessive_search_length_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $search = str_repeat('A', 256);

        $this->getJson(
            '/api/admin/customers?search=' . $search
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('search');
    }

    public function test_invalid_verification_status_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/customers?verification_status=invalid'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('verification_status');
    }

    public function test_invalid_sort_column_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/customers?sort_by=password'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('sort_by');
    }

    public function test_invalid_sort_direction_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/customers?sort_direction=invalid'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('sort_direction');
    }

    public function test_invalid_page_number_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/customers?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_invalid_page_size_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/customers?per_page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('per_page');
    }

    public function test_excessive_page_size_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/customers?per_page=101')
            ->assertStatus(422)
            ->assertJsonValidationErrors('per_page');
    }

    // Customer List Tests

    public function test_admin_can_view_empty_customer_list(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminCustomerService::class)
            ->shouldReceive('getCustomers')
            ->once()
            ->with([])
            ->andReturn($this->createPaginator());

        $this->getJson('/api/admin/customers')
            ->assertStatus(200)
            ->assertJsonPath('customers', [])
            ->assertJsonPath('pagination.total', 0)
            ->assertJsonPath('pagination.current_page', 1)
            ->assertJsonPath('pagination.per_page', 20);
    }

    public function test_admin_can_view_customer_list(): void
    {
        $customer = $this->createCustomer();

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminCustomerService::class)
            ->shouldReceive('getCustomers')
            ->once()
            ->with([])
            ->andReturn(
                $this->createPaginator([$customer])
            );

        $this->getJson('/api/admin/customers')
            ->assertStatus(200)
            ->assertJsonPath('customers.0.id', 2)
            ->assertJsonPath(
                'customers.0.full_name',
                'Test Customer'
            )
            ->assertJsonPath(
                'customers.0.is_verified',
                true
            )
            ->assertJsonPath(
                'customers.0.bookings_count',
                5
            )
            ->assertJsonPath(
                'customers.0.total_spent',
                '605.00'
            )
            ->assertJsonPath('pagination.total', 1)
            ->assertJsonMissingPath('customers.0.password')
            ->assertJsonMissingPath('customers.0.remember_token')
            ->assertJsonMissingPath('customers.0.bookings');
    }

    public function test_admin_can_filter_and_paginate_customers(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminCustomerService::class)
            ->shouldReceive('getCustomers')
            ->once()
            ->withArgs(function (array $filters) {

                return $filters['search'] === 'Test'
                    && $filters['verification_status'] === 'verified'
                    && $filters['sort_by'] === 'total_spent'
                    && $filters['sort_direction'] === 'desc'
                    && (int) $filters['page'] === 2
                    && (int) $filters['per_page'] === 10;

            })
            ->andReturn(
                $this->createPaginator([], 10, 2)
            );

        $this->getJson(
            '/api/admin/customers?' .
            'search=Test&' .
            'verification_status=verified&' .
            'sort_by=total_spent&' .
            'sort_direction=desc&' .
            'page=2&per_page=10'
        )
            ->assertStatus(200)
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.per_page', 10);
    }

    // Customer Details Tests

    public function test_admin_can_view_customer_details(): void
    {
        $customer = $this->createCustomer();

        $customer->bookings_count = 0;
        $customer->pending_bookings_count = 0;
        $customer->confirmed_bookings_count = 0;
        $customer->completed_bookings_count = 0;
        $customer->cancelled_bookings_count = 0;
        $customer->total_spent = '0.00';
        $customer->last_booking_at = null;

        $customer->setRelation(
            'bookings',
            new Collection()
        );

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminCustomerService::class)
            ->shouldReceive('getCustomer')
            ->once()
            ->with(2)
            ->andReturn($customer);

        $this->getJson('/api/admin/customers/2')
            ->assertStatus(200)
            ->assertJsonPath('customer.id', 2)
            ->assertJsonPath(
                'customer.email',
                'customer@example.com'
            )
            ->assertJsonPath(
                'customer.phone',
                '70123456'
            )
            ->assertJsonPath(
                'customer.bookings_count',
                0
            )
            ->assertJsonPath(
                'customer.total_spent',
                '0.00'
            )
            ->assertJsonPath(
                'customer.bookings',
                []
            )
            ->assertJsonMissingPath('customer.password')
            ->assertJsonMissingPath('customer.remember_token');
    }

    public function test_missing_customer_returns_not_found(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(AdminCustomerService::class)
            ->shouldReceive('getCustomer')
            ->once()
            ->with(99)
            ->andThrow(
                (new ModelNotFoundException())
                    ->setModel(User::class, [99])
            );

        $this->getJson('/api/admin/customers/99')
            ->assertStatus(404);
    }
}
