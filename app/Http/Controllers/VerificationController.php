<?php

namespace App\Http\Controllers;

use App\Http\Requests\VerifyEmailRequest;
use App\Http\Resources\UserResource;
use App\Services\AccountVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VerificationController extends Controller
{
    public function __construct(
        private AccountVerificationService $verificationService
    )
    {
    }

    public function verify(
        VerifyEmailRequest $request
    ): JsonResponse
    {
        $user = $request->user();

        $this->verificationService->verifyCode(
            $user,
            $request->validated()['code']
        );

        return response()->json([

            'message' => 'Email verified successfully.',

            'user' => (new UserResource($user->refresh()))
                ->resolve($request)

        ], 200);
    }

    public function resend(
        Request $request
    ): JsonResponse
    {
        $user = $request->user();

        $sent = $this->verificationService
            ->sendCode($user);

        if (!$sent) {

            return response()->json([

                'message' => 'Unable to send verification code.',
                'verification_email_sent' => false

            ], 503);
        }

        return response()->json([

            'message' => 'Verification code sent successfully.',
            'verification_email_sent' => true,
            'expires_in' => 600,
            'resend_after' => 60

        ], 200);
    }
}
