<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Payment;
use App\Models\User;
use App\Services\BookingNotificationService;
use App\Services\AdminBookingService;
use Illuminate\Mail\Message;
use Illuminate\Support\Facades\Mail;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class BookingNotificationTest extends TestCase
{
    private function createBooking(
        string $status = 'confirmed',
        bool $verified = true
    ): Booking
    {
        if (!class_exists(Booking::class)) {

            $this->markTestSkipped(
                'Booking model is not available yet.'
            );
        }

        $booking = new Booking();

        $booking->id = 12;
        $booking->user_id = 2;
        $booking->room_id = 1;

        $booking->booking_reference =
            'BB-1234567890ABCDEF';

        $booking->guest_name = 'Test Customer';
        $booking->guest_email = 'guest@example.com';
        $booking->guest_phone = '70123456';

        $booking->check_in = '2027-01-20';
        $booking->check_out = '2027-01-25';

        $booking->guest_count = 2;
        $booking->price_per_night = '85.00';
        $booking->total_amount = '425.00';

        $booking->status = $status;

        $booking->verified_at = $verified
            ? now()
            : null;

        $booking->approved_at = null;
        $booking->cancelled_at = null;
        $booking->completed_at = null;

        $booking->created_at = now();
        $booking->updated_at = now();

        return $booking;
    }

    private function createPayment(
        string $status = 'paid',
        int $bookingId = 12
    ): Payment
    {
        if (!class_exists(Payment::class)) {

            $this->markTestSkipped(
                'Payment model is not available yet.'
            );
        }

        $payment = new Payment();

        $payment->id = 3;
        $payment->booking_id = $bookingId;
        $payment->amount = '425.00';
        $payment->payment_method = 'pay_at_hotel';
        $payment->status = $status;

        $payment->paid_at = $status === 'paid'
            ? now()
            : null;

        $payment->recorded_by = $status === 'paid'
            ? 1
            : null;

        return $payment;
    }

    private function createAdmin(): User
    {
        $user = new User();

        $user->id = 1;
        $user->full_name = 'Hotel Administrator';
        $user->email = 'admin@example.com';
        $user->role = 'admin';

        return $user;
    }

    private function notificationService(): BookingNotificationService
    {
        return app(BookingNotificationService::class);
    }

    private function expectEmail(
        string $subject,
        array $expectedContent
    ): void
    {
        $message = Mockery::mock(Message::class);

        $message->shouldReceive('to')
            ->once()
            ->with('guest@example.com')
            ->andReturnSelf();

        $message->shouldReceive('subject')
            ->once()
            ->with('Bonjour Beirut - ' . $subject)
            ->andReturnSelf();

        Mail::shouldReceive('raw')
            ->once()
            ->andReturnUsing(
                function ($body, $callback) use (
                    $message,
                    $expectedContent
                ) {

                    foreach ($expectedContent as $content) {

                        $this->assertStringContainsString(
                            $content,
                            $body
                        );
                    }

                    $callback($message);

                    return null;
                }
            );
    }


    // Reservation Status Notifications

    public function test_verified_booking_notification_is_sent(): void
    {
        $booking = $this->createBooking('pending');

        $this->expectEmail(
            'Reservation Verified',
            [
                'verified successfully',
                'awaiting administrator approval',
                'BB-1234567890ABCDEF'
            ]
        );

        $result = $this->notificationService()
            ->sendStatusUpdate($booking);

        $this->assertTrue($result);
    }

    public function test_confirmed_booking_notification_is_sent(): void
    {
        $booking = $this->createBooking('confirmed');

        $this->expectEmail(
            'Reservation Confirmed',
            [
                'Your reservation has been confirmed',
                'Payment will be collected at the hotel',
                'BB-1234567890ABCDEF',
                'Check-in: 2027-01-20',
                'Check-out: 2027-01-25',
                'Number of Guests: 2',
                'Total Amount: USD 425.00'
            ]
        );

        $result = $this->notificationService()
            ->sendStatusUpdate($booking);

        $this->assertTrue($result);
    }

    public function test_rejected_booking_notification_is_sent(): void
    {
        $booking = $this->createBooking('rejected');

        $this->expectEmail(
            'Reservation Rejected',
            [
                'could not be approved',
                'BB-1234567890ABCDEF'
            ]
        );

        $result = $this->notificationService()
            ->sendStatusUpdate($booking);

        $this->assertTrue($result);
    }

    public function test_cancelled_booking_notification_is_sent(): void
    {
        $booking = $this->createBooking('cancelled');

        $this->expectEmail(
            'Reservation Cancelled',
            [
                'Your reservation has been cancelled',
                'BB-1234567890ABCDEF'
            ]
        );

        $result = $this->notificationService()
            ->sendStatusUpdate($booking);

        $this->assertTrue($result);
    }

    public function test_completed_booking_notification_is_sent(): void
    {
        $booking = $this->createBooking('completed');

        $this->expectEmail(
            'Reservation Completed',
            [
                'Thank you for staying at Bonjour Beirut',
                'BB-1234567890ABCDEF'
            ]
        );

        $result = $this->notificationService()
            ->sendStatusUpdate($booking);

        $this->assertTrue($result);
    }


    // Notification Restrictions

    public function test_unverified_booking_notification_is_not_sent(): void
    {
        $booking = $this->createBooking(
            'cancelled',
            false
        );

        Mail::shouldReceive('raw')->never();

        $result = $this->notificationService()
            ->sendStatusUpdate($booking);

        $this->assertFalse($result);
    }

    public function test_unsupported_status_notification_is_not_sent(): void
    {
        $booking = $this->createBooking(
            'pending_verification'
        );

        Mail::shouldReceive('raw')->never();

        $result = $this->notificationService()
            ->sendStatusUpdate($booking);

        $this->assertFalse($result);
    }


    // Payment Receipt Tests

    public function test_paid_payment_receipt_is_sent(): void
    {
        $booking = $this->createBooking();

        $payment = $this->createPayment('paid');

        $this->expectEmail(
            'Payment Receipt',
            [
                'Your payment has been received',
                'Payment ID: 3',
                'Amount Paid: USD 425.00',
                'Payment Method: Pay at Hotel',
                'Payment Status: Paid',
                'Payment Date:'
            ]
        );

        $result = $this->notificationService()
            ->sendPaymentReceipt(
                $booking,
                $payment
            );

        $this->assertTrue($result);
    }

    public function test_pending_payment_receipt_is_not_sent(): void
    {
        $booking = $this->createBooking();

        $payment = $this->createPayment('pending');

        Mail::shouldReceive('raw')->never();

        $result = $this->notificationService()
            ->sendPaymentReceipt(
                $booking,
                $payment
            );

        $this->assertFalse($result);
    }

    public function test_mismatched_payment_receipt_is_not_sent(): void
    {
        $booking = $this->createBooking();

        $payment = $this->createPayment(
            'paid',
            99
        );

        Mail::shouldReceive('raw')->never();

        $result = $this->notificationService()
            ->sendPaymentReceipt(
                $booking,
                $payment
            );

        $this->assertFalse($result);
    }

    public function test_unverified_booking_payment_receipt_is_not_sent(): void
    {
        $booking = $this->createBooking(
            'confirmed',
            false
        );

        $payment = $this->createPayment();

        Mail::shouldReceive('raw')->never();

        $result = $this->notificationService()
            ->sendPaymentReceipt(
                $booking,
                $payment
            );

        $this->assertFalse($result);
    }


    // Email Failure Tests

    public function test_mail_failure_returns_false(): void
    {
        $booking = $this->createBooking();

        Mail::shouldReceive('raw')
            ->once()
            ->andThrow(
                new RuntimeException(
                    'Mail server unavailable.'
                )
            );

        $result = $this->notificationService()
            ->sendStatusUpdate($booking);

        $this->assertFalse($result);
    }

    public function test_notification_failure_does_not_break_booking_response(): void
    {
        $booking = $this->createBooking('confirmed');

        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mock(AdminBookingService::class)
            ->shouldReceive('updateStatus')
            ->once()
            ->with(12, 'confirmed')
            ->andReturn($booking);

        $this->mock(BookingNotificationService::class)
            ->shouldReceive('sendStatusUpdate')
            ->once()
            ->with($booking)
            ->andThrow(
                new RuntimeException(
                    'Notification failed.'
                )
            );

        $this->patchJson(
            '/api/admin/bookings/12/status',
            [
                'status' => 'confirmed'
            ]
        )
            ->assertStatus(200)
            ->assertJsonPath(
                'message',
                'Reservation confirmed successfully.'
            )
            ->assertJsonPath(
                'booking.status',
                'confirmed'
            );
    }


    // Unauthorized Operations

    public function test_guest_cannot_trigger_booking_notification(): void
    {
        $this->mock(BookingNotificationService::class)
            ->shouldReceive('sendStatusUpdate')
            ->never();

        $this->patchJson(
            '/api/admin/bookings/12/status',
            [
                'status' => 'confirmed'
            ]
        )
            ->assertStatus(401);
    }

    public function test_guest_cannot_trigger_payment_receipt(): void
    {
        $this->mock(BookingNotificationService::class)
            ->shouldReceive('sendPaymentReceipt')
            ->never();

        $this->patchJson(
            '/api/admin/payments/3/mark-paid'
        )
            ->assertStatus(401);
    }

    public function test_invalid_booking_status_does_not_trigger_notification(): void
    {
        $this->actingAs(
            $this->createAdmin(),
            'web'
        );

        $this->mock(BookingNotificationService::class)
            ->shouldReceive('sendStatusUpdate')
            ->never();

        $this->patchJson(
            '/api/admin/bookings/12/status',
            [
                'status' => 'invalid'
            ]
        )
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');
    }
}
