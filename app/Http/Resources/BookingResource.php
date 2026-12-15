<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use BackedEnum;

class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [

            'id' => $this->id,

            'booking_reference' => $this->booking_reference,

            'user_id' => $this->user_id,

            'room_id' => $this->room_id,

            'guest_name' => $this->guest_name,

            'guest_email' => $this->guest_email,

            'guest_phone' => $this->guest_phone,

            'check_in' => $this->check_in->toDateString(),

            'check_out' => $this->check_out->toDateString(),

            'nights' => (int) $this->check_in
                ->diff($this->check_out)->days,

            'guest_count' => (int) $this->guest_count,

            'price_per_night' => (string) $this->price_per_night,

            'total_amount' => (string) $this->total_amount,

            'status' => $this->status instanceof BackedEnum
                ? $this->status->value
                : $this->status,

            'verified_at' =>
                $this->verified_at?->toIso8601String(),

            'approved_at' =>
                $this->approved_at?->toIso8601String(),

            'cancelled_at' =>
                $this->cancelled_at?->toIso8601String(),

            'completed_at' =>
                $this->completed_at?->toIso8601String(),

            'created_at' =>
                $this->created_at?->toIso8601String(),

            'updated_at' =>
                $this->updated_at?->toIso8601String(),


            // Room Information

            'room' => $this->whenLoaded(
                'room',
                function () use ($request) {

                    return (new RoomResource($this->room))
                        ->resolve($request);
                }
            ),


            // Customer Account Information

            'customer' => $this->whenLoaded(
                'user',
                function ($user) {

                    return [

                        'id' => $user->id,

                        'full_name' => $user->full_name,

                        'email' => $user->email,

                        'phone' => $user->phone,

                        'email_verified_at' =>
                            $user->email_verified_at?->toIso8601String()

                    ];
                }
            ),


            // Payment Information

            'payment' => $this->whenLoaded(
                'payment',
                function ($payment) {

                    return [

                        'id' => $payment->id,

                        'booking_id' => $payment->booking_id,

                        'amount' => (string) $payment->amount,

                        'payment_method' => $payment->payment_method,

                        'status' => $payment->status,

                        'paid_at' =>
                            $payment->paid_at?->toIso8601String(),

                        'recorded_by' => $payment->recorded_by

                    ];
                }
            )

        ];
    }
}
