<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifiedEmailMiddleware
{
    public function handle(
        Request $request,
        Closure $next
    ): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Unauthenticated.'
            ], 401);
        }

        if ($user->email_verified_at === null) {
            return response()->json([
                'message' => 'Please verify your email address.',
                'verification_required' => true
            ], 403);
        }

        return $next($request);
    }
}
