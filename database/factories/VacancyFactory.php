<?php

declare(strict_types=1);

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

final class VacancyFactory extends Factory
{
    public function definition(): array
    {
        return [
            'code' => fake()->unique()->bothify('FIT-####-???'), 'program' => 'rpla', 'title' => 'Pemrograman Berbasis Web 1',
            'quota' => 2, 'semester' => 2, 'description' => 'Mengajar pemrograman web.', 'minimum_education' => 'S2',
            'skills' => ['JavaScript', 'HTML'], 'schedule' => [], 'published_at' => now()->subDay(), 'deadline' => today()->addDays(30),
        ];
    }
}
