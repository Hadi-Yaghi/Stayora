<?php

namespace Tests\Feature;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RoomImageStorageTest extends TestCase
{
    public function test_image_can_be_stored(): void
    {
        Storage::fake('public');

        $image = UploadedFile::fake()
            ->image('room.jpg', 800, 600);

        $path = $image->store('rooms', 'public');

        Storage::disk('public')->assertExists($path);
    }

    public function test_images_have_unique_names(): void
    {
        Storage::fake('public');

        $firstImage = UploadedFile::fake()
            ->image('room.jpg');

        $secondImage = UploadedFile::fake()
            ->image('room.jpg');

        $firstPath = $firstImage->store('rooms', 'public');

        $secondPath = $secondImage->store('rooms', 'public');

        $this->assertNotSame($firstPath, $secondPath);
    }

    public function test_image_can_be_deleted(): void
    {
        Storage::fake('public');

        $image = UploadedFile::fake()
            ->image('room.jpg');

        $path = $image->store('rooms', 'public');

        Storage::disk('public')->delete($path);

        Storage::disk('public')->assertMissing($path);
    }
}
