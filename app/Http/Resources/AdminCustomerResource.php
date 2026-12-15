<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

class AdminCustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [

            'id' => $this->id,

            'full_name' => $this->full_name,

            'email' => $this->email,

            'phone' => $this->phone,

            'is_verified' =>
                $this->email_verified_at !== null,

            'email_verified_at' =>
                $this->email_verified_at?->toIso8601String(),

            'created_at' =>
                $this->created_at?->toIso8601String(),

            'updated_at' =>
                $this->updated_at?->toIso8601String(),


            // Reservation Statistics

            'bookings_count' =>
                (int) $this->bookings_count,

            'pending_bookings_count' =>
                (int) $this->pending_bookings_count,

            'confirmed_bookings_count' =>
                (int) $this->confirmed_bookings_count,

            'completed_bookings_count' =>
                (int) $this->completed_bookings_count,

            'cancelled_bookings_count' =>
                (int) $this->cancelled_bookings_count,


            // Spending Statistics

            'total_spent' =>
                (string) ($this->total_spent ?? '0.00'),

            'last_booking_at' =>
                $this->last_booking_at
                    ? Carbon::parse($this->last_booking_at)
                        ->toIso8601String()
                    : null,


            // Reservation History

            'bookings' => $this->whenLoaded(
                'bookings',
                function ($bookings) use ($request) {

                    return BookingResource::collection(
                        $bookings
                    )->resolve($request);
                }
            )

        ];
    }
}
