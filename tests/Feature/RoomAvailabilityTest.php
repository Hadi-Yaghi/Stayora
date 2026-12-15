<?php

namespace Tests\Feature;

use App\Services\AvailabilityService;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Tests\TestCase;

class RoomAvailabilityTest extends TestCase
{
    private function validFilters(): array
    {
        return [
            'check_in' => now()->addDays(5)->toDateString(),
            'check_out' => now()->addDays(10)->toDateString(),
            'guests' => 2
        ];
    }

    private function endpoint(array $filters = []): string
    {
        return '/api/rooms/available?' . http_build_query($filters);
    }

    public function test_required_fields(): void
    {
        $response = $this->getJson('/api/rooms/available');

        $response->assertStatus(422)
            ->assertJsonValidationErrors([
                'check_in',
                'check_out',
                'guests'
            ]);
    }

    public function test_past_check_in_is_rejected(): void
    {
        $filters = $this->validFilters();

        $filters['check_in'] = now()
            ->subDay()
            ->toDateString();

        $this->getJson($this->endpoint($filters))
            ->assertStatus(422)
            ->assertJsonValidationErrors('check_in');
    }

    public function test_checkout_before_checkin_is_rejected(): void
    {
        $filters = $this->validFilters();

        $filters['check_out'] = now()
            ->addDays(2)
            ->toDateString();

        $this->getJson($this->endpoint($filters))
            ->assertStatus(422)
            ->assertJsonValidationErrors('check_out');
    }

    public function test_same_checkin_and_checkout_is_rejected(): void
    {
        $filters = $this->validFilters();

        $filters['check_out'] = $filters['check_in'];

        $this->getJson($this->endpoint($filters))
            ->assertStatus(422)
            ->assertJsonValidationErrors('check_out');
    }

    public function test_zero_guests_is_rejected(): void
    {
        $filters = $this->validFilters();

        $filters['guests'] = 0;

        $this->getJson($this->endpoint($filters))
            ->assertStatus(422)
            ->assertJsonValidationErrors('guests');
    }

    public function test_excessive_guest_count_is_rejected(): void
    {
        $filters = $this->validFilters();

        $filters['guests'] = 101;

        $this->getJson($this->endpoint($filters))
            ->assertStatus(422)
            ->assertJsonValidationErrors('guests');
    }

    public function test_invalid_room_type_is_rejected(): void
    {
        $filters = $this->validFilters();

        $filters['room_type'] = 'invalid_type';

        $this->getJson($this->endpoint($filters))
            ->assertStatus(422)
            ->assertJsonValidationErrors('room_type');
    }

    public function test_negative_price_is_rejected(): void
    {
        $filters = $this->validFilters();

        $filters['max_price'] = -100;

        $this->getJson($this->endpoint($filters))
            ->assertStatus(422)
            ->assertJsonValidationErrors('max_price');
    }

    public function test_invalid_date_format_is_rejected(): void
    {
        $filters = $this->validFilters();

        $filters['check_in'] = 'invalid-date';

        $this->getJson($this->endpoint($filters))
            ->assertStatus(422)
            ->assertJsonValidationErrors('check_in');
    }

    public function test_valid_availability_request(): void
    {
        $filters = $this->validFilters();

        $mock = Mockery::mock(AvailabilityService::class);

        $mock->shouldReceive('getAvailableRooms')
            ->once()
            ->with(Mockery::on(function ($data) use ($filters) {

                return $data['check_in'] === $filters['check_in']
                    && $data['check_out'] === $filters['check_out']
                    && (int) $data['guests'] === $filters['guests'];

            }))
            ->andReturn(new Collection());

        $this->app->instance(
            AvailabilityService::class,
            $mock
        );

        $this->getJson($this->endpoint($filters))
            ->assertStatus(200)
            ->assertJson([
                'rooms' => [],
                'count' => 0,
                'check_in' => $filters['check_in'],
                'check_out' => $filters['check_out'],
                'guests' => 2
            ]);
    }
}
