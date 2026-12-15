<?php

namespace App\Http\Requests;

use App\Models\Room;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveRoomRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $room = $this->route('room');

        $updating = $room instanceof Room;

        $presence = $updating
            ? ['sometimes', 'required']
            : ['required'];

        $uniqueRoomNumber = Rule::unique(
            'rooms',
            'room_number'
        );

        if ($updating) {
            $uniqueRoomNumber->ignore($room);
        }

        return [
            'room_number' => [
                ...$presence,
                'string',
                'max:10',
                $uniqueRoomNumber
            ],

            'name' => [
                ...$presence,
                'string',
                'max:100'
            ],

            'room_type' => [
                ...$presence,
                'in:classic,deluxe,family,suite'
            ],

            'description' => [
                ...$presence,
                'string',
                'max:5000'
            ],

            'price_per_night' => [
                ...$presence,
                'numeric',
                'decimal:0,2',
                'min:0.01',
                'max:99999999.99'
            ],

            'max_guests' => [
                ...$presence,
                'integer',
                'min:1',
                'max:100'
            ],

            'size_m2' => [
                ...$presence,
                'numeric',
                'decimal:0,2',
                'min:1',
                'max:9999.99'
            ],

            'is_active' => [
                'sometimes',
                'boolean'
            ],

            'image' => [
                'sometimes',
                'required',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:5120'
            ]
        ];
    }
}
