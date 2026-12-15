<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\VerificationController;
use App\Http\Controllers\RoomController;
use App\Http\Controllers\BookingController;


// Health Check

Route::get('/health', [HealthController::class, 'index']);


// Authentication Routes

Route::prefix('auth')->group(function () {

    Route::post('/register', [
        AuthController::class, 'register'
    ])->middleware('throttle:5,1');

    Route::post('/login', [
        AuthController::class, 'login'
    ])->middleware('throttle:5,1');


    // Authenticated Users

    Route::middleware('auth:sanctum')->group(function () {

        Route::post('/logout', [
            AuthController::class, 'logout'
        ]);

        Route::get('/me', [
            AuthController::class, 'me'
        ]);


        // Customer Email Verification

        Route::middleware('role:customer')->group(function () {

            Route::post('/verify-email', [
                VerificationController::class, 'verify'
            ])->middleware('throttle:10,1,verify-email');

            Route::post('/resend-code', [
                VerificationController::class, 'resend'
            ])->middleware('throttle:5,1,resend-email');

        });

    });

});


// Public Room Routes

Route::get('/rooms', [
    RoomController::class, 'index'
]);

Route::get('/rooms/available', [
    RoomController::class, 'available'
]);

Route::get('/rooms/{id}', [
    RoomController::class, 'show'
])->whereNumber('id');


// Administrator Routes

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'role:admin'])
    ->group(function () {

        // Room Management

        Route::get('/rooms', [
            RoomController::class, 'adminIndex'
        ]);

        Route::get('/rooms/{id}', [
            RoomController::class, 'adminShow'
        ])->whereNumber('id');

        Route::post('/rooms', [
            RoomController::class, 'store'
        ]);

        Route::patch('/rooms/{room}', [
            RoomController::class, 'update'
        ])->whereNumber('room');

    });


// Customer Routes

Route::prefix('customer')
    ->middleware(['auth:sanctum', 'role:customer'])
    ->group(function () {

        // Customer Profile Routes
        // Will be implemented later.


        // Reservation Routes

        Route::middleware('email.verified')
            ->group(function () {

                Route::post('/bookings', [
                    BookingController::class, 'store'
                ])->middleware('throttle:5,1,create-booking');


                Route::post('/bookings/{id}/verify', [
                    BookingController::class, 'verify'
                ])->whereNumber('id')
                  ->middleware('throttle:10,1,verify-booking');


                Route::post('/bookings/{id}/resend-code', [
                    BookingController::class, 'resend'
                ])->whereNumber('id')
                  ->middleware('throttle:5,1,resend-booking');

            });

    });
