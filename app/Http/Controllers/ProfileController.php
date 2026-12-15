<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfileRequest;
use App\Http\Requests\ChangePasswordRequest;
use App\Http\Resources\UserResource;
use App\Services\ProfileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ProfileController extends Controller
{
    public function __construct(
        private ProfileService $profileService
    )
    {
    }

    public function show(
        Request $request
    ): JsonResponse
    {
        $user = $this->profileService
            ->getProfile($request->user());

        return response()->json([

            'user' => (new UserResource($user))
                ->resolve($request)

        ], 200);
    }

    public function update(
        UpdateProfileRequest $request
    ): JsonResponse
    {
        $user = $this->profileService
            ->updateProfile(
                $request->user(),
                $request->validated()
            );

        return response()->json([

            'message' => 'Profile updated successfully.',

            'user' => (new UserResource($user))
                ->resolve($request)

        ], 200);
    }

    public function changePassword(
        ChangePasswordRequest $request
    ): JsonResponse
    {
        if (!$request->hasSession()) {

            abort(
                400,
                'A valid session is required.'
            );
        }

        $this->profileService
            ->changePassword(
                $request->user(),
                $request->validated()
            );

        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return response()->json([

            'message' =>
                'Password changed successfully. Please log in again.',

            'login_required' => true

        ], 200);
    }
}
