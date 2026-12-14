<?php

namespace App\Http\Controllers;

use App\Http\Requests\RoomFilterRequest;
use App\Http\Resources\RoomResource;
use App\Services\RoomService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoomController extends Controller
{
    public function __construct(
        private RoomService $roomService
    )
    {
    }

    public function index(
        RoomFilterRequest $request
    ): JsonResponse
    {
        $rooms = $this->roomService->getRooms(
            $request->validated()
        );

        return response()->json([
            'rooms' => RoomResource::collection(
                $rooms
            )->resolve($request),

            'count' => $rooms->count()
        ], 200);
    }

    public function show(
        Request $request,
        int $id
    ): JsonResponse
    {
        $room = $this->roomService
            ->getRoomById($id);

        return response()->json([
            'room' => (new RoomResource($room))
                ->resolve($request)
        ], 200);
    }

    public function adminIndex(
        RoomFilterRequest $request
    ): JsonResponse
    {
        $rooms = $this->roomService->getRooms(
            $request->validated(),
            true
        );

        return response()->json([
            'rooms' => RoomResource::collection(
                $rooms
            )->resolve($request),

            'count' => $rooms->count()
        ], 200);
    }

    public function adminShow(
        Request $request,
        int $id
    ): JsonResponse
    {
        $room = $this->roomService
            ->getRoomById($id, true);

        return response()->json([
            'room' => (new RoomResource($room))
                ->resolve($request)
        ], 200);
    }
}
