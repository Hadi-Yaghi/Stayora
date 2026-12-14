<?php

namespace Tests\Feature;

use App\Services\VerificationService;
use Tests\TestCase;

class VerificationServiceTest extends TestCase
{
    private VerificationService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = new VerificationService();
    }

    public function test_code_contains_six_digits(): void
    {
        $code = $this->service->generateCode();

        $this->assertMatchesRegularExpression(
            '/^[0-9]{6}$/',
            $code
        );
    }

    public function test_code_is_hashed(): void
    {
        $code = '123456';

        $hash = $this->service->hashCode($code);

        $this->assertNotSame($code, $hash);
    }

    public function test_correct_code_is_accepted(): void
    {
        $hash = $this->service->hashCode('123456');

        $this->assertTrue(
            $this->service->checkCode('123456', $hash)
        );
    }

    public function test_incorrect_code_is_rejected(): void
    {
        $hash = $this->service->hashCode('123456');

        $this->assertFalse(
            $this->service->checkCode('654321', $hash)
        );
    }

    public function test_expired_code_is_detected(): void
    {
        $this->assertTrue(
            $this->service->isExpired(
                now()->subMinutes(1)
            )
        );
    }

    public function test_valid_code_is_not_expired(): void
    {
        $this->assertFalse(
            $this->service->isExpired(
                now()->addMinutes(5)
            )
        );
    }

    public function test_attempt_limit(): void
    {
        $this->assertTrue(
            $this->service->canAttempt(4)
        );

        $this->assertFalse(
            $this->service->canAttempt(5)
        );
    }

    public function test_expiration_boundary(): void
    {
        $this->assertTrue(
            $this->service->isExpired(now())
        );
    }
}
