<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

final class DocumentFactory extends Factory
{
    public function definition(): array
    {
        return ['user_id' => User::factory(), 'kind' => 'cv', 'path' => 'private/'.fake()->uuid().'.pdf', 'original_name' => 'cv.pdf', 'size' => 1024, 'mime' => 'application/pdf'];
    }
}
