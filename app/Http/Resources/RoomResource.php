<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use BackedEnum;

class RoomResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'room_number' => $this->room_number,

            'name' => $this->name,

            'room_type' =>
                $this->room_type instanceof BackedEnum
                    ? $this->room_type->value
                    : $this->room_type,

            'description' => $this->description,

            'price_per_night' =>
                (float) $this->price_per_night,

            'max_guests' =>
                (int) $this->max_guests,

            'size_m2' =>
                (float) $this->size_m2,

            'image_path' => $this->image_path,

            'image_url' => $this->image_path
                ? '/' . ltrim($this->image_path, '/')
                : null,

            'is_active' =>
                (bool) $this->is_active
        ];
    }
}
