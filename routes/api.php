<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\RoomController;

Route::get('/health', [
    HealthController::class,
    'index'
]);

Route::prefix('auth')->group(function () {

    Route::post('/register', [
        AuthController::class,
        'register'
    ])->middleware('throttle:5,1');

    Route::post('/login', [
        AuthController::class,
        'login'
    ])->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {

        Route::post('/logout', [
            AuthController::class,
            'logout'
        ]);

        Route::get('/me', [
            AuthController::class,
            'me'
        ]);

    });
    Route::prefix('admin')
    ->middleware(['auth:sanctum', 'role:admin'])
    ->group(function () {

       Route::prefix('admin')
    ->middleware(['auth:sanctum', 'role:admin'])
    ->group(function () {

        Route::get('/rooms', [
            RoomController::class,
            'adminIndex'
        ]);

        Route::get('/rooms/{id}', [
            RoomController::class,
            'adminShow'
        ])->whereNumber('id');

    });
    });


Route::prefix('customer')
    ->middleware(['auth:sanctum', 'role:customer'])
    ->group(function () {

        // Future customer endpoints

    });

    Route::get('/rooms', [
    RoomController::class,
    'index'
]);

Route::get('/rooms/{id}', [
    RoomController::class,
    'show'
])->whereNumber('id');

});
