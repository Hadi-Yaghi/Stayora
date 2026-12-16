<?php

namespace App\Http\Controllers;

use App\Http\Requests\AdminBookingFilterRequest;
use App\Http\Requests\UpdateBookingStatusRequest;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Services\AdminBookingService;
use App\Services\BookingNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AdminBookingController extends Controller
{
    public function __construct(
        private AdminBookingService $bookingService,
        private BookingNotificationService $bookingNotificationService
    )
    {
    }

    public function index(
        AdminBookingFilterRequest $request
    ): JsonResponse
    {
        $bookings = $this->bookingService
            ->getBookings($request->validated());

        return response()->json([

            'bookings' => BookingResource::collection(
                $bookings->getCollection()
            )->resolve($request),

            'pagination' => [

                'current_page' => $bookings->currentPage(),

                'last_page' => $bookings->lastPage(),

                'per_page' => $bookings->perPage(),

                'total' => $bookings->total(),

                'from' => $bookings->firstItem(),

                'to' => $bookings->lastItem(),

                'has_more_pages' => $bookings->hasMorePages()

            ]

        ], 200);
    }

    public function show(
        Request $request,
        int $id
    ): JsonResponse
    {
        $booking = $this->bookingService
            ->getBooking($id);

        return response()->json([

            'booking' => (new BookingResource($booking))
                ->resolve($request)

        ], 200);
    }

    public function updateStatus(
        UpdateBookingStatusRequest $request,
        int $id
    ): JsonResponse
    {
        $status = $request->validated()['status'];

        $booking = $this->bookingService
            ->updateStatus($id, $status);

        $this->notifyCustomer($booking);

        $message = match ($status) {

            'confirmed' =>
                'Reservation confirmed successfully.',

            'rejected' =>
                'Reservation rejected successfully.',

            'cancelled' =>
                'Reservation cancelled successfully.',

            'completed' =>
                'Reservation completed successfully.',

            default =>
                'Reservation status updated successfully.'

        };

        return response()->json([

            'message' => $message,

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
