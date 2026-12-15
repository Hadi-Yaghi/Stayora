<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Payment;
use Illuminate\Support\Facades\Mail;
use Throwable;

class BookingNotificationService
{
    public function sendStatusUpdate(Booking $booking): bool
    {
        if ($booking->verified_at === null) {

            return false;
        }

        $notification = match ($booking->status) {

            'pending' => [

                'subject' => 'Reservation Verified',

                'message' =>
                    'Your reservation has been verified successfully. ' .
                    'It is now awaiting administrator approval.'

            ],

            'confirmed' => [

                'subject' => 'Reservation Confirmed',

                'message' =>
                    'Your reservation has been confirmed. ' .
                    'We look forward to welcoming you to Bonjour Beirut. ' .
                    'Payment will be collected at the hotel.'

            ],

            'rejected' => [

                'subject' => 'Reservation Rejected',

                'message' =>
                    'Unfortunately, your reservation request ' .
                    'could not be approved.'

            ],

            'cancelled' => [

                'subject' => 'Reservation Cancelled',

                'message' =>
                    'Your reservation has been cancelled.'

            ],

            'completed' => [

                'subject' => 'Reservation Completed',

                'message' =>
                    'Thank you for staying at Bonjour Beirut. ' .
                    'We hope to welcome you again soon.'

            ],

            default => null

        };

        if ($notification === null) {

            return false;
        }

        $body = $this->buildBookingMessage(
            $booking,
            $notification['message']
        );

        return $this->send(
            $booking->guest_email,
            $notification['subject'],
            $body
        );
    }

    public function sendPaymentReceipt(
        Booking $booking,
        Payment $payment
    ): bool
    {
        if ($booking->verified_at === null) {

            return false;
        }

        if ($payment->status !== 'paid') {

            return false;
        }

        if ((string) $payment->booking_id !== (string) $booking->id) {

            return false;
        }

        $message =
            'Your payment has been received and recorded successfully.';

        $body = $this->buildBookingMessage(
            $booking,
            $message
        );

        $body .= "\n\nPayment Details:";

        $body .= "\nPayment ID: " . $payment->id;

        $body .= "\nAmount Paid: USD " . $payment->amount;

        $body .= "\nPayment Method: Pay at Hotel";

        $body .= "\nPayment Status: Paid";

        $body .= "\nPayment Date: " .
            $payment->paid_at?->format('Y-m-d H:i');

        return $this->send(
            $booking->guest_email,
            'Payment Receipt',
            $body
        );
    }

    private function buildBookingMessage(
        Booking $booking,
        string $message
    ): string
    {
        return implode("\n", [

            'Dear ' . $booking->guest_name . ',',

            '',

            $message,

            '',

            'Reservation Details:',

            'Reservation Reference: ' .
                $booking->booking_reference,

            'Check-in: ' .
                $booking->check_in->toDateString(),

            'Check-out: ' .
                $booking->check_out->toDateString(),

            'Number of Guests: ' .
                $booking->guest_count,

            'Total Amount: USD ' .
                $booking->total_amount,

            '',

            'Thank you for choosing Bonjour Beirut.',

            '',

            'Bonjour Beirut Management'

        ]);
    }

    private function send(
        string $email,
        string $subject,
        string $body
    ): bool
    {
        try {

            Mail::raw(
                $body,
                function ($mail) use ($email, $subject) {

                    $mail->to($email)
                        ->subject('Bonjour Beirut - ' . $subject);

                }
            );

            return true;

        } catch (Throwable $exception) {

            report($exception);

            return false;
        }
    }
}
