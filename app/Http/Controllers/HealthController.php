<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

class HealthController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'application' => 'Bonjour Beirut',
            'status' => 'running',
            'message' => 'Backend API is working'
        ]);
    }
}
