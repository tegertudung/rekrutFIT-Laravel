<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class VacancyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return ['id' => $this->id, 'code' => $this->code, 'title' => $this->title, 'program' => $this->program, 'program_name' => $this->program_name,
            'quota' => $this->quota, 'semester' => $this->semester, 'deadline' => $this->deadline->toDateString(), 'open' => $this->isOpen(),
            'description' => $this->description, 'location' => $this->location, 'skills' => $this->skills, 'minimum_education' => $this->minimum_education,
            'is_sample' => (bool) $this->is_sample];
    }
}
