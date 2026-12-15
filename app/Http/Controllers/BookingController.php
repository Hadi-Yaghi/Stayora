<?php

namespace App\Http\Controllers;

use App\Http\Requests\CreateBookingRequest;
use App\Http\Requests\VerifyEmailRequest;
use App\Http\Resources\BookingResource;
use App\Services\BookingService;
use App\Services\BookingVerificationService;
use App\Services\VerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function __construct(
        private BookingService $bookingService,
        private BookingVerificationService $verificationService
    )
    {
    }

    public function store(
        CreateBookingRequest $request
    ): JsonResponse
    {
        $user = $request->user();

        $booking = $this->bookingService->createBooking(
            $user,
            $request->validated()
        );

        $emailSent = $this->verificationService
            ->sendCode($user, $booking->id);

        $booking->load('room');

        return response()->json([
            'message' => $emailSent
                ? 'Reservation created. Please verify your reservation.'
                : 'Reservation created, but email delivery failed. Please request a new code.',

            'verification_required' => true,

            'verification_email_sent' => $emailSent,

            'expires_in' =>
                VerificationService::EXPIRATION_MINUTES * 60,

            'resend_after' =>
                VerificationService::RESEND_COOLDOWN_SECONDS,

            'booking' => (new BookingResource($booking))
                ->resolve($request)

        ], 201);
    }

    public function verify(
        VerifyEmailRequest $request,
        int $id
    ): JsonResponse
    {
        $booking = $this->verificationService
            ->verifyCode(
                $request->user(),
                $id,
                $request->validated()['code']
            );

        $booking->load('room');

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
        $sent = $this->verificationService
            ->sendCode($request->user(), $id);

        if (!$sent) {

            return response()->json([
                'message' =>
                    'Unable to send the verification email. Please try again later.',

                'resend_after' =>
                    VerificationService::RESEND_COOLDOWN_SECONDS

            ], 503);
        }

        return response()->json([
            'message' =>
                'A new reservation verification code has been sent.',

            'expires_in' =>
                VerificationService::EXPIRATION_MINUTES * 60,

            'resend_after' =>
                VerificationService::RESEND_COOLDOWN_SECONDS

        ], 200);
    }

    public function index(
        Request $request
    ): JsonResponse
    {
        $bookings = $this->bookingService
            ->getCustomerBookings(
                $request->user()
            );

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

        return response()->json([
            'message' =>
                'Reservation cancelled successfully.',

            'booking' => (new BookingResource($booking))
                ->resolve($request)

        ], 200);
    }
}
