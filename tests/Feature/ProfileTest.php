<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\ProfileService;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    private function createCustomer(): User
    {
        $user = new User();

        $user->id = 1;
        $user->full_name = 'Test Customer';
        $user->email = 'customer@example.com';
        $user->phone = '70123456';
        $user->role = 'customer';
        $user->password = Hash::make('OldPassword123');
        $user->email_verified_at = now();

        return $user;
    }

    // Authentication Tests

    public function test_guest_cannot_view_profile(): void
    {
        $this->getJson('/api/customer/profile')
            ->assertStatus(401);
    }

    public function test_guest_cannot_update_profile(): void
    {
        $this->patchJson('/api/customer/profile', [
            'full_name' => 'Updated Name'
        ])->assertStatus(401);
    }

    public function test_guest_cannot_change_password(): void
    {
        $this->patchJson('/api/customer/profile/password')
            ->assertStatus(401);
    }

    public function test_admin_cannot_access_customer_profile(): void
    {
        $user = new User();

        $user->id = 2;
        $user->role = 'admin';

        $this->actingAs($user, 'web');

        $this->getJson('/api/customer/profile')
            ->assertStatus(403);
    }

    // Profile Retrieval Tests

    public function test_customer_can_view_profile(): void
    {
        $user = $this->createCustomer();

        $this->actingAs($user, 'web');

        $this->getJson('/api/customer/profile')
            ->assertStatus(200)
            ->assertJsonPath('user.id', 1)
            ->assertJsonPath(
                'user.full_name',
                'Test Customer'
            )
            ->assertJsonPath(
                'user.email',
                'customer@example.com'
            );
    }

    public function test_profile_does_not_expose_password(): void
    {
        $user = $this->createCustomer();

        $this->actingAs($user, 'web');

        $this->getJson('/api/customer/profile')
            ->assertStatus(200)
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('user.remember_token');
    }

    public function test_unverified_customer_can_view_profile(): void
    {
        $user = $this->createCustomer();

        $user->email_verified_at = null;

        $this->actingAs($user, 'web');

        $this->getJson('/api/customer/profile')
            ->assertStatus(200)
            ->assertJsonPath(
                'user.email_verified_at',
                null
            );
    }

    // Profile Update Tests

    public function test_customer_can_update_profile(): void
    {
        $user = $this->createCustomer();

        $updatedUser = clone $user;

        $updatedUser->full_name = 'Updated Customer';
        $updatedUser->phone = '71123456';

        $this->actingAs($user, 'web');

        $data = [
            'full_name' => 'Updated Customer',
            'phone' => '71123456'
        ];

        $this->mock(ProfileService::class)
            ->shouldReceive('updateProfile')
            ->once()
            ->with($user, $data)
            ->andReturn($updatedUser);

        $this->patchJson('/api/customer/profile', $data)
            ->assertStatus(200)
            ->assertJsonPath(
                'user.full_name',
                'Updated Customer'
            )
            ->assertJsonPath(
                'user.phone',
                '71123456'
            );
    }

    public function test_customer_can_update_phone_only(): void
    {
        $user = $this->createCustomer();

        $updatedUser = clone $user;

        $updatedUser->phone = '71123456';

        $this->actingAs($user, 'web');

        $this->mock(ProfileService::class)
            ->shouldReceive('updateProfile')
            ->once()
            ->with($user, [
                'phone' => '71123456'
            ])
            ->andReturn($updatedUser);

        $this->patchJson('/api/customer/profile', [
            'phone' => '71123456'
        ])
            ->assertStatus(200)
            ->assertJsonPath(
                'user.phone',
                '71123456'
            )
            ->assertJsonPath(
                'user.full_name',
                'Test Customer'
            );
    }

    // Profile Validation Tests

    public function test_empty_name_is_rejected(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile', [
            'full_name' => ''
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('full_name');
    }

    public function test_excessive_name_length_is_rejected(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile', [
            'full_name' => str_repeat('A', 101)
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('full_name');
    }

    public function test_empty_phone_is_rejected(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile', [
            'phone' => ''
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('phone');
    }

    public function test_excessive_phone_length_is_rejected(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile', [
            'phone' => str_repeat('1', 26)
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('phone');
    }

    // Security Tests

    public function test_customer_cannot_change_email(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile', [
            'email' => 'another@example.com'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_customer_cannot_change_role(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile', [
            'role' => 'admin'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('role');
    }

    public function test_customer_cannot_modify_verification_status(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile', [
            'email_verified_at' => now()->toDateTimeString()
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email_verified_at');
    }

    public function test_password_cannot_be_changed_through_profile(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile', [
            'password' => 'NewPassword456'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    // Password Validation Tests

    public function test_current_password_is_required(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile/password', [
            'password' => 'NewPassword456',
            'password_confirmation' => 'NewPassword456'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_password');
    }

    public function test_incorrect_current_password_is_rejected(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile/password', [
            'current_password' => 'WrongPassword',
            'password' => 'NewPassword456',
            'password_confirmation' => 'NewPassword456'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_password');
    }

    public function test_short_password_is_rejected(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile/password', [
            'current_password' => 'OldPassword123',
            'password' => '12345',
            'password_confirmation' => '12345'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_excessive_password_length_is_rejected(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $password = str_repeat('A', 73);

        $this->patchJson('/api/customer/profile/password', [
            'current_password' => 'OldPassword123',
            'password' => $password,
            'password_confirmation' => $password
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_same_password_is_rejected(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile/password', [
            'current_password' => 'OldPassword123',
            'password' => 'OldPassword123',
            'password_confirmation' => 'OldPassword123'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_password_confirmation_must_match(): void
    {
        $this->actingAs(
            $this->createCustomer(),
            'web'
        );

        $this->patchJson('/api/customer/profile/password', [
            'current_password' => 'OldPassword123',
            'password' => 'NewPassword456',
            'password_confirmation' => 'DifferentPassword'
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_customer_can_change_password(): void
    {
        config([
            'session.driver' => 'array',
            'sanctum.stateful' => ['localhost']
        ]);

        $user = $this->createCustomer();

        $this->actingAs($user, 'web');

        $this->mock(ProfileService::class)
            ->shouldReceive('changePassword')
            ->once()
            ->with($user, [
                'current_password' => 'OldPassword123',
                'password' => 'NewPassword456'
            ])
            ->andReturn($user);

        $this->withHeader('Origin', 'http://localhost')
            ->patchJson('/api/customer/profile/password', [
                'current_password' => 'OldPassword123',
                'password' => 'NewPassword456',
                'password_confirmation' => 'NewPassword456'
            ])
            ->assertStatus(200)
            ->assertJsonPath('login_required', true)
            ->assertJsonPath(
                'message',
                'Password changed successfully. Please log in again.'
            );

        $this->assertGuest('web');
    }
}
