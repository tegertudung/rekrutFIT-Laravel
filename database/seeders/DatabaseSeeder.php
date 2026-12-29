<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Vacancy;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

final class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $items = json_decode(file_get_contents(database_path('data/vacancies.json')), true, 512, JSON_THROW_ON_ERROR);
        foreach ($items as $item) {
            $deadline = Carbon::parse($item['deadline']);
            // Pertahankan satu lowongan arsip dan masa pendaftaran contoh ketika tahun berganti.
            if ($deadline->year === 2027 && $deadline->lt(today())) {
                $deadline = today()->addDays(30);
            }
            Vacancy::firstOrCreate(['code' => $item['code']], [
                'title' => $item['title'], 'quota' => $item['quota'], 'program' => $item['programId'],
                'semester' => $item['courseSemester'], 'minimum_education' => substr($item['minimumEducation'], 0, 2),
                'description' => 'Mengampu mata kuliah '.$item['title'].' pada program studi '.config('programs')[$item['programId']]['name'].'.',
                'location' => $item['location'], 'skills' => $item['expertiseChips'], 'schedule' => $item['teachingSchedule'] ?? [],
                'salary_min' => $item['salaryMin'], 'salary_max' => $item['salaryMax'],
                'published_at' => Carbon::parse($item['publishedAt'])->min(now()), 'deadline' => $deadline, 'is_sample' => true,
            ]);
        }
    }
}
