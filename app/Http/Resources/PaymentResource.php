<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [

            'id' => $this->id,

            'booking_id' => $this->booking_id,

            'amount' => (string) $this->amount,

            'payment_method' => $this->payment_method,

            'status' => $this->status,

            'paid_at' =>
                $this->paid_at?->toIso8601String(),

            'recorded_by' => $this->recorded_by,

            'created_at' =>
                $this->created_at?->toIso8601String(),

            'updated_at' =>
                $this->updated_at?->toIso8601String(),


            // Reservation Information

            'booking' => $this->whenLoaded(
                'booking',
                function ($booking) use ($request) {

                    return [

                        'id' => $booking->id,

                        'booking_reference' =>
                            $booking->booking_reference,

                        'guest_name' =>
                            $booking->guest_name,

                        'guest_email' =>
                            $booking->guest_email,

                        'guest_phone' =>
                            $booking->guest_phone,

                        'check_in' =>
                            $booking->check_in->toDateString(),

                        'check_out' =>
                            $booking->check_out->toDateString(),

                        'guest_count' =>
                            (int) $booking->guest_count,

                        'total_amount' =>
                            (string) $booking->total_amount,

                        'status' => $booking->status,


                        // Room Information

                        'room' => $this->when(
                            $booking->relationLoaded('room'),
                            function () use ($booking, $request) {

                                return $booking->room
                                    ? (new RoomResource($booking->room))
                                        ->resolve($request)
                                    : null;
                            }
                        ),


                        // Customer Information

                        'customer' => $this->when(
                            $booking->relationLoaded('user'),
                            function () use ($booking) {

                                $user = $booking->user;

                                if (!$user) {
                                    return null;
                                }

                                return [

                                    'id' => $user->id,

                                    'full_name' => $user->full_name,

                                    'email' => $user->email,

                                    'phone' => $user->phone

                                ];
                            }
                        )

                    ];
                }
            ),


            // Administrator Information

            'recorded_by_admin' => $this->whenLoaded(
                'recordedBy',
                function ($admin) {

                    return [

                        'id' => $admin->id,

                        'full_name' => $admin->full_name,

                        'email' => $admin->email

                    ];
                }
            )

        ];
    }
}
