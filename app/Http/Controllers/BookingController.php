<?php

namespace App\Http\Controllers;

use App\Http\Requests\CreateBookingRequest;
use App\Http\Requests\VerifyEmailRequest;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Services\BookingService;
use App\Services\BookingVerificationService;
use App\Services\BookingNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class BookingController extends Controller
{
    public function __construct(
        private BookingService $bookingService,
        private BookingVerificationService $bookingVerificationService,
        private BookingNotificationService $bookingNotificationService
    )
    {
    }

    public function index(Request $request): JsonResponse
    {
        $bookings = $this->bookingService
            ->getCustomerBookings($request->user());

        return response()->json([

            'bookings' => BookingResource::collection(
                $bookings
            )->resolve($request),

            'count' => $bookings->count()

        ], 200);
    }

    public function show(
        Request $request,
        int $id
    ): JsonResponse
    {
        $booking = $this->bookingService
            ->getCustomerBooking(
                $request->user(),
                $id
            );

        return response()->json([

            'booking' => (new BookingResource($booking))
                ->resolve($request)

        ], 200);
    }

    public function store(
        CreateBookingRequest $request
    ): JsonResponse
    {
        $booking = $this->bookingService
            ->createBooking(
                $request->user(),
                $request->validated()
            );

        $emailSent = $this->bookingVerificationService
            ->sendCode(
                $request->user(),
                $booking->id
            );

        $booking->load('room');

        return response()->json([

            'message' => $emailSent
                ? 'Reservation created successfully. Please verify your reservation.'
                : 'Reservation created, but the verification email could not be sent.',

            'verification_required' => true,

            'verification_email_sent' => $emailSent,

            'expires_in' => 600,

            'resend_after' => 60,

            'booking' => (new BookingResource($booking))
                ->resolve($request)

        ], 201);
    }

    public function verify(
        VerifyEmailRequest $request,
        int $id
    ): JsonResponse
    {
        $booking = $this->bookingVerificationService
            ->verifyCode(
                $request->user(),
                $id,
                $request->validated()['code']
            );

        $this->notifyCustomer($booking);

        return response()->json([

            'message' =>
                'Reservation verified successfully. Awaiting administrator approval.',

            'booking' => (new BookingResource($booking))
                ->resolve($request)

        ], 200);
    }

    public function resend(
        Request $request,
        int $id
    ): JsonResponse
    {
        $emailSent = $this->bookingVerificationService
            ->sendCode(
                $request->user(),
                $id
            );

        if (!$emailSent) {

            return response()->json([

                'message' =>
                    'Verification email could not be sent. Please try again later.',

                'verification_email_sent' => false,

                'resend_after' => 60

            ], 503);
        }

        return response()->json([

            'message' =>
                'Verification code sent successfully.',

            'verification_email_sent' => true,

            'expires_in' => 600,

            'resend_after' => 60

        ], 200);
    }

    public function cancel(
        Request $request,
        int $id
    ): JsonResponse
    {
        $booking = $this->bookingService
            ->cancelCustomerBooking(
                $request->user(),
                $id
            );

        $this->notifyCustomer($booking);

        return response()->json([

            'message' => 'Reservation cancelled successfully.',

            'booking' => (new BookingResource($booking))
                ->resolve($request)

        ], 200);
    }

    private function notifyCustomer(Booking $booking): void
    {
        try {

            $this->bookingNotificationService
                ->sendStatusUpdate($booking);

        } catch (Throwable $exception) {

            report($exception);

        }
    }
}
