<?php

namespace App\Http\Controllers;

use App\Http\Resources\BookingResource;
use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(
        private DashboardService $dashboardService
    )
    {
    }

    public function index(Request $request): JsonResponse
    {
        $dashboard = $this->dashboardService
            ->getDashboard();

        return response()->json([

            'rooms' => $dashboard['rooms'],

            'bookings' => $dashboard['bookings'],

            'customers' => $dashboard['customers'],

            'revenue' => $dashboard['revenue'],

            'charts' => $dashboard['charts'],

            'recent_bookings' => BookingResource::collection(
                $dashboard['recent_bookings']
            )->resolve($request),

            'generated_at' => now()->toIso8601String()

        ], 200);
    }
}
