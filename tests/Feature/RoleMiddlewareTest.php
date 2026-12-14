<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class RoleMiddlewareTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Route::get('/test/admin', function () {
            return response()->json([
                'message' => 'Access granted.'
            ]);
        })->middleware([
            'auth:sanctum',
            'role:admin'
        ]);
    }

    public function test_guest_cannot_access_admin_route(): void
    {
        $this->getJson('/test/admin')
            ->assertStatus(401);
    }

    public function test_customer_cannot_access_admin_route(): void
    {
        $user = new User();

        $user->id = 1;
        $user->role = 'customer';

        $this->actingAs($user, 'web')
            ->getJson('/test/admin')
            ->assertStatus(403);
    }

    public function test_admin_can_access_admin_route(): void
    {
        $user = new User();

        $user->id = 2;
        $user->role = 'admin';

        $this->actingAs($user, 'web')
            ->getJson('/test/admin')
            ->assertStatus(200);
    }
}
