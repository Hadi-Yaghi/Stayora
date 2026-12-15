<?php

namespace App\Http\Controllers;

use App\Http\Requests\AdminPaymentFilterRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Payment;
use App\Services\PaymentService;
use App\Services\BookingNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class PaymentController extends Controller
{
    public function __construct(
        private PaymentService $paymentService,
        private BookingNotificationService $bookingNotificationService
    )
    {
    }

    public function index(
        AdminPaymentFilterRequest $request
    ): JsonResponse
    {
        $payments = $this->paymentService
            ->getPayments($request->validated());

        return response()->json([

            'payments' => PaymentResource::collection(
                $payments->getCollection()
            )->resolve($request),

            'pagination' => [

                'current_page' => $payments->currentPage(),

                'last_page' => $payments->lastPage(),

                'per_page' => $payments->perPage(),

                'total' => $payments->total(),

                'from' => $payments->firstItem(),

                'to' => $payments->lastItem(),

                'has_more_pages' => $payments->hasMorePages()

            ]

        ], 200);
    }

    public function show(
        Request $request,
        int $id
    ): JsonResponse
    {
        $payment = $this->paymentService
            ->getPayment($id);

        return response()->json([

            'payment' => (new PaymentResource($payment))
                ->resolve($request)

        ], 200);
    }

    public function markAsPaid(
        Request $request,
        int $id
    ): JsonResponse
    {
        $payment = $this->paymentService
            ->markAsPaid(
                $request->user(),
                $id
            );

        $this->notifyCustomer($payment);

        return response()->json([

            'message' => 'Payment recorded successfully.',

            'payment' => (new PaymentResource($payment))
                ->resolve($request)

        ], 200);
    }

    private function notifyCustomer(Payment $payment): void
    {
        try {

            $payment->loadMissing('booking');

            if ($payment->booking === null) {

                return;
            }

            $this->bookingNotificationService
                ->sendPaymentReceipt(
                    $payment->booking,
                    $payment
                );

        } catch (Throwable $exception) {

            report($exception);

        }
    }
}
