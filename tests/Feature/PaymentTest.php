<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Payment;
use App\Services\PaymentService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Pagination\LengthAwarePaginator;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class PaymentTest extends TestCase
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

    private function createPayment(
        string $status = 'pending'
    ): Payment
    {
        if (!class_exists(Payment::class)) {

            $this->markTestSkipped(
                'Payment model is not available yet.'
            );
        }

        $payment = new Payment();

        $payment->id = 3;
        $payment->booking_id = 12;
        $payment->amount = '425.00';
        $payment->payment_method = 'pay_at_hotel';
        $payment->status = $status;
        $payment->created_at = now();
        $payment->updated_at = now();

        if ($status === 'paid') {

            $payment->paid_at = now();
            $payment->recorded_by = 1;

            $payment->setRelation(
                'recordedBy',
                $this->createAdmin()
            );

        } else {

            $payment->paid_at = null;
            $payment->recorded_by = null;

            $payment->setRelation('recordedBy', null);
        }

        return $payment;
    }

    private function createPaginator(
        array $payments = [],
        int $perPage = 20,
        int $page = 1
    ): LengthAwarePaginator
    {
        return new LengthAwarePaginator(
            new Collection($payments),
            count($payments),
            $perPage,
            $page
        );
    }

    // Authentication Tests

    public function test_guest_cannot_view_payments(): void
    {
        $this->getJson('/api/admin/payments')
            ->assertStatus(401);
    }

    public function test_guest_cannot_view_payment_details(): void
    {
        $this->getJson('/api/admin/payments/3')
            ->assertStatus(401);
    }

    public function test_guest_cannot_record_payment(): void
    {
        $this->patchJson('/api/admin/payments/3/mark-paid')
            ->assertStatus(401);
    }

    // Authorization Tests

    public function test_customer_cannot_view_payments(): void
    {
        $this->actingAs($this->createCustomer(), 'web');

        $this->getJson('/api/admin/payments')
            ->assertStatus(403);
    }

    public function test_customer_cannot_view_payment_details(): void
    {
        $this->actingAs($this->createCustomer(), 'web');

        $this->getJson('/api/admin/payments/3')
            ->assertStatus(403);
    }

    public function test_customer_cannot_record_payment(): void
    {
        $this->actingAs($this->createCustomer(), 'web');

        $this->patchJson('/api/admin/payments/3/mark-paid')
            ->assertStatus(403);
    }

    // Filter Validation Tests

    public function test_invalid_payment_status_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/payments?status=invalid')
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');
    }

    public function test_invalid_booking_status_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/payments?booking_status=invalid'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('booking_status');
    }

    public function test_negative_amount_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/payments?min_amount=-10')
            ->assertStatus(422)
            ->assertJsonValidationErrors('min_amount');
    }

    public function test_invalid_amount_range_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/payments?min_amount=500&max_amount=100'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('max_amount');
    }

    public function test_invalid_payment_date_range_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/payments?' .
            'paid_from=2027-01-25&paid_to=2027-01-20'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('paid_to');
    }

    public function test_invalid_date_format_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/payments?paid_from=20-01-2027'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('paid_from');
    }

    public function test_invalid_sort_column_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/payments?sort_by=password')
            ->assertStatus(422)
            ->assertJsonValidationErrors('sort_by');
    }

    public function test_invalid_sort_direction_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson(
            '/api/admin/payments?sort_direction=invalid'
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('sort_direction');
    }

    public function test_invalid_page_number_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/payments?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_excessive_page_size_is_rejected(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->getJson('/api/admin/payments?per_page=101')
            ->assertStatus(422)
            ->assertJsonValidationErrors('per_page');
    }

    // Payment List and Pagination Tests

    public function test_admin_can_view_empty_payment_list(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(PaymentService::class)
            ->shouldReceive('getPayments')
            ->once()
            ->with([])
            ->andReturn($this->createPaginator());

        $this->getJson('/api/admin/payments')
            ->assertStatus(200)
            ->assertJsonPath('payments', [])
            ->assertJsonPath('pagination.total', 0)
            ->assertJsonPath('pagination.current_page', 1)
            ->assertJsonPath('pagination.per_page', 20);
    }

    public function test_admin_can_filter_and_paginate_payments(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(PaymentService::class)
            ->shouldReceive('getPayments')
            ->once()
            ->withArgs(function (array $filters) {

                return $filters['status'] === 'paid'
                    && $filters['booking_status'] === 'confirmed'
                    && (int) $filters['min_amount'] === 100
                    && (int) $filters['max_amount'] === 500
                    && $filters['sort_by'] === 'amount'
                    && $filters['sort_direction'] === 'desc'
                    && (int) $filters['page'] === 2
                    && (int) $filters['per_page'] === 10;

            })
            ->andReturn(
                $this->createPaginator([], 10, 2)
            );

        $this->getJson(
            '/api/admin/payments?' .
            'status=paid&' .
            'booking_status=confirmed&' .
            'min_amount=100&max_amount=500&' .
            'sort_by=amount&sort_direction=desc&' .
            'page=2&per_page=10'
        )
            ->assertStatus(200)
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.per_page', 10);
    }

    // Exception Handling Tests

    public function test_missing_payment_returns_not_found(): void
    {
        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(PaymentService::class)
            ->shouldReceive('getPayment')
            ->once()
            ->with(99)
            ->andThrow(
                (new ModelNotFoundException())
                    ->setModel(Payment::class, [99])
            );

        $this->getJson('/api/admin/payments/99')
            ->assertStatus(404);
    }

    public function test_duplicate_payment_returns_conflict(): void
    {
        $admin = $this->createAdmin();

        $this->actingAs($admin, 'web');

        $this->mock(PaymentService::class)
            ->shouldReceive('markAsPaid')
            ->once()
            ->with($admin, 3)
            ->andThrow(
                new HttpException(
                    409,
                    'This payment has already been recorded.'
                )
            );

        $this->patchJson('/api/admin/payments/3/mark-paid')
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'This payment has already been recorded.'
            );
    }

    public function test_ineligible_payment_returns_conflict(): void
    {
        $admin = $this->createAdmin();

        $this->actingAs($admin, 'web');

        $this->mock(PaymentService::class)
            ->shouldReceive('markAsPaid')
            ->once()
            ->with($admin, 3)
            ->andThrow(
                new HttpException(
                    409,
                    'Payments can only be recorded for confirmed reservations.'
                )
            );

        $this->patchJson('/api/admin/payments/3/mark-paid')
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'Payments can only be recorded for confirmed reservations.'
            );
    }

    // Tests Requiring Payment Model

    public function test_admin_can_view_payment_list(): void
    {
        $payment = $this->createPayment();

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(PaymentService::class)
            ->shouldReceive('getPayments')
            ->once()
            ->with([])
            ->andReturn(
                $this->createPaginator([$payment])
            );

        $this->getJson('/api/admin/payments')
            ->assertStatus(200)
            ->assertJsonPath('payments.0.id', 3)
            ->assertJsonPath('payments.0.amount', '425.00')
            ->assertJsonPath('payments.0.status', 'pending')
            ->assertJsonPath('pagination.total', 1);
    }

    public function test_admin_can_view_payment_details(): void
    {
        $payment = $this->createPayment();

        $this->actingAs($this->createAdmin(), 'web');

        $this->mock(PaymentService::class)
            ->shouldReceive('getPayment')
            ->once()
            ->with(3)
            ->andReturn($payment);

        $this->getJson('/api/admin/payments/3')
            ->assertStatus(200)
            ->assertJsonPath('payment.id', 3)
            ->assertJsonPath('payment.booking_id', 12)
            ->assertJsonPath('payment.amount', '425.00')
            ->assertJsonPath('payment.status', 'pending')
            ->assertJsonPath('payment.paid_at', null)
            ->assertJsonPath('payment.recorded_by', null)
            ->assertJsonPath('payment.recorded_by_admin', null);
    }

    public function test_admin_can_record_payment(): void
    {
        $payment = $this->createPayment('paid');

        $admin = $this->createAdmin();

        $this->actingAs($admin, 'web');

        $this->mock(PaymentService::class)
            ->shouldReceive('markAsPaid')
            ->once()
            ->with($admin, 3)
            ->andReturn($payment);

        $this->patchJson('/api/admin/payments/3/mark-paid')
            ->assertStatus(200)
            ->assertJsonPath(
                'message',
                'Payment recorded successfully.'
            )
            ->assertJsonPath('payment.status', 'paid')
            ->assertJsonPath('payment.amount', '425.00')
            ->assertJsonPath('payment.recorded_by', 1)
            ->assertJsonPath('payment.recorded_by_admin.id', 1)
            ->assertJsonStructure([
                'payment' => ['paid_at']
            ])
            ->assertJsonMissingPath(
                'payment.recorded_by_admin.password'
            );
    }
}
