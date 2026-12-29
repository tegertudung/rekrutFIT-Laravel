<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ApplicationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id, 'revision' => count($this->history ?? []), 'vacancy' => new VacancyResource($this->whenLoaded('vacancy')),
            'status' => $this->status, 'label' => $this->status_label, 'submitted_at' => $this->submitted_at?->toIso8601String(),
            'public_message' => $this->public_message,
        ];
    }
}
