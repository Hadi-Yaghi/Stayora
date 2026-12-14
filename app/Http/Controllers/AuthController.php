<?php

namespace App\Http\Controllers;

use App\Http\Requests\RegisterRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\UserResource;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function __construct(
        private AuthService $authService
    )
    {
    }

    public function register(
        RegisterRequest $request
    ): JsonResponse
    {
        abort_unless(
            $request->hasSession(),
            400,
            'A stateful session is required.'
        );

        if (Auth::guard('web')->check()) {
            return response()->json([
                'message' => 'You are already authenticated.'
            ], 409);
        }

        $user = $this->authService->register(
            $request->validated()
        );

        Auth::guard('web')->login($user);

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Account created successfully.',
            'user' => (new UserResource($user))->resolve($request)
        ], 201);
    }

    public function login(
        LoginRequest $request
    ): JsonResponse
    {
        abort_unless(
            $request->hasSession(),
            400,
            'A stateful session is required.'
        );

        if (Auth::guard('web')->check()) {
            return response()->json([
                'message' => 'You are already authenticated.'
            ], 409);
        }

        $user = $this->authService->login(
            $request->validated()
        );

        if (!$user) {
            return response()->json([
                'message' => 'Invalid email or password.'
            ], 401);
        }

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Login successful.',
            'user' => (new UserResource($user))->resolve($request)
        ], 200);
    }

    public function logout(Request $request): JsonResponse
    {
        abort_unless(
            $request->hasSession(),
            400,
            'A stateful session is required.'
        );

        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Logged out successfully.'
        ], 200);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => (
                new UserResource($request->user())
            )->resolve($request)
        ], 200);
    }
}
