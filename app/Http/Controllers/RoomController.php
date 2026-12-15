<?php

namespace App\Http\Controllers;

use App\Http\Requests\RoomFilterRequest;
use App\Http\Requests\SaveRoomRequest;
use App\Http\Requests\RoomAvailabilityRequest;
use App\Http\Resources\RoomResource;
use App\Models\Room;
use App\Services\RoomService;
use App\Services\AvailabilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoomController extends Controller
{
    public function __construct(
        private RoomService $roomService,
        private AvailabilityService $availabilityService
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
            'rooms' => RoomResource::collection($rooms)
                ->resolve($request),

            'count' => $rooms->count()
        ], 200);
    }

    public function show(
        Request $request,
        int $id
    ): JsonResponse
    {
        $room = $this->roomService->getRoomById($id);

        return response()->json([
            'room' => (new RoomResource($room))
                ->resolve($request)
        ], 200);
    }

    public function available(
        RoomAvailabilityRequest $request
    ): JsonResponse
    {
        $filters = $request->validated();

        $rooms = $this->availabilityService
            ->getAvailableRooms($filters);

        return response()->json([
            'rooms' => RoomResource::collection($rooms)
                ->resolve($request),

            'count' => $rooms->count(),

            'check_in' => $filters['check_in'],

            'check_out' => $filters['check_out'],

            'guests' => (int) $filters['guests']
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
            'rooms' => RoomResource::collection($rooms)
                ->resolve($request),

            'count' => $rooms->count()
        ], 200);
    }

    public function adminShow(
        Request $request,
        int $id
    ): JsonResponse
    {
        $room = $this->roomService->getRoomById(
            $id,
            true
        );

        return response()->json([
            'room' => (new RoomResource($room))
                ->resolve($request)
        ], 200);
    }

    public function store(
        SaveRoomRequest $request
    ): JsonResponse
    {
        $room = $this->roomService->createRoom(
            $request->validated()
        );

        return response()->json([
            'message' => 'Room created successfully.',

            'room' => (new RoomResource($room))
                ->resolve($request)
        ], 201);
    }

    public function update(
        SaveRoomRequest $request,
        Room $room
    ): JsonResponse
    {
        $updatedRoom = $this->roomService->updateRoom(
            $room->id,
            $request->validated()
        );

        return response()->json([
            'message' => 'Room updated successfully.',

            'room' => (new RoomResource($updatedRoom))
                ->resolve($request)
        ], 200);
    }
}
