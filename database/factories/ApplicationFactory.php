<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\User;
use App\Models\Vacancy;
use Illuminate\Database\Eloquent\Factories\Factory;

final class ApplicationFactory extends Factory
{
    public function definition(): array
    {
        return ['user_id' => User::factory(), 'vacancy_id' => Vacancy::factory(), 'status' => 'submitted', 'submitted_at' => now(), 'profile' => ['name' => fake()->name(), 'education' => 'S2']];
    }
}
