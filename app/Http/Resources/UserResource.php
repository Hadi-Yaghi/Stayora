<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use BackedEnum;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,

            'role' => $this->role instanceof BackedEnum
                ? $this->role->value
                : $this->role,

            'email_verified_at' => $this->email_verified_at
        ];
    }
}
