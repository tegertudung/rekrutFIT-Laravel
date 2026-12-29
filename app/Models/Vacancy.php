<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Vacancy extends Model
{
    use HasFactory;

    protected $fillable = ['code', 'program', 'title', 'quota', 'semester', 'minimum_education', 'description', 'skills', 'schedule', 'published_at', 'deadline', 'closed_at', 'location', 'requirements', 'salary_min', 'salary_max', 'is_sample'];

    protected function casts(): array
    {
        return ['skills' => 'array', 'schedule' => 'array', 'published_at' => 'datetime', 'closed_at' => 'datetime', 'deadline' => 'date', 'is_sample' => 'boolean', 'quota' => 'integer', 'semester' => 'integer'];
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }

    protected function programName(): Attribute
    {
        return Attribute::get(fn (): string => config('programs')[$this->program]['name'] ?? $this->program);
    }

    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('published_at', '<=', now());
    }

    #[Scope]
    protected function open(Builder $query): void
    {
        $query->published()->whereNull('closed_at')->where('deadline', '>=', today()->toDateString());
    }

    public function isOpen(): bool
    {
        return ! $this->closed_at && $this->published_at?->lte(now()) && $this->deadline?->gte(today());
    }
}
