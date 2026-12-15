<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\VerificationController;
use App\Http\Controllers\RoomController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\AdminBookingController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\AdminCustomerController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\DashboardController;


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


        // Account Email Verification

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

        // Dashboard

        Route::get('/dashboard', [
            DashboardController::class, 'index'
        ])->middleware('throttle:30,1,admin-dashboard');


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


        // Reservation Management

        Route::get('/bookings', [
            AdminBookingController::class, 'index'
        ]);

        Route::get('/bookings/{id}', [
            AdminBookingController::class, 'show'
        ])->whereNumber('id');

        Route::patch('/bookings/{id}/status', [
            AdminBookingController::class, 'updateStatus'
        ])->whereNumber('id')
          ->middleware('throttle:30,1,admin-booking-status');


        // Customer Management

        Route::get('/customers', [
            AdminCustomerController::class, 'index'
        ]);

        Route::get('/customers/{id}', [
            AdminCustomerController::class, 'show'
        ])->whereNumber('id');


        // Payment Management

        Route::get('/payments', [
            PaymentController::class, 'index'
        ]);

        Route::get('/payments/{id}', [
            PaymentController::class, 'show'
        ])->whereNumber('id');

        Route::patch('/payments/{id}/mark-paid', [
            PaymentController::class, 'markAsPaid'
        ])->whereNumber('id')
          ->middleware('throttle:30,1,mark-payment-paid');

    });


// Customer Routes

Route::prefix('customer')
    ->middleware(['auth:sanctum', 'role:customer'])
    ->group(function () {

        // Profile Management

        Route::get('/profile', [
            ProfileController::class, 'show'
        ]);

        Route::patch('/profile', [
            ProfileController::class, 'update'
        ])->middleware('throttle:10,1,update-profile');

        Route::patch('/profile/password', [
            ProfileController::class, 'changePassword'
        ])->middleware('throttle:5,1,change-password');


        // Customer Reservation Management

        Route::get('/bookings', [
            BookingController::class, 'index'
        ]);

        Route::get('/bookings/{id}', [
            BookingController::class, 'show'
        ])->whereNumber('id');

        Route::patch('/bookings/{id}/cancel', [
            BookingController::class, 'cancel'
        ])->whereNumber('id')
          ->middleware('throttle:10,1,cancel-booking');


        // Operations Requiring Verified Email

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
