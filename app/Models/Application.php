<?php

declare(strict_types=1);

namespace App\Models;

use App\Jobs\SendApplicationUpdate;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Application extends Model
{
    use HasFactory;

    public const LABELS = [
        'draft' => 'Draf', 'submitted' => 'Menunggu pemeriksaan SDM', 'revision' => 'Perlu perbaikan',
        'rejected' => 'Tidak lolos', 'review' => 'Tinjauan Kaprodi', 'qualified' => 'Menunggu keputusan jadwal',
        'scheduled' => 'Microteaching terjadwal', 'assessment' => 'Menunggu hasil Kaprodi',
        'passed' => 'Lolos seleksi', 'pks' => 'Jadwal tanda tangan PKS', 'completed' => 'Kode dosen terbit',
    ];

    protected $attributes = ['status' => 'draft'];

    protected $fillable = ['user_id', 'vacancy_id', 'status', 'profile', 'submitted_at', 'public_message', 'internal_notes', 'schedule', 'confirmed_at', 'assessment', 'pks', 'lecturer_code', 'history'];

    protected $hidden = ['internal_notes', 'assessment', 'profile', 'history'];

    protected function casts(): array
    {
        return ['profile' => 'encrypted:array', 'submitted_at' => 'datetime', 'internal_notes' => 'encrypted', 'schedule' => 'encrypted:array', 'confirmed_at' => 'datetime', 'assessment' => 'encrypted:array', 'pks' => 'encrypted:array', 'history' => 'encrypted:array'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function vacancy(): BelongsTo
    {
        return $this->belongsTo(Vacancy::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Document::class);
    }

    protected function statusLabel(): Attribute
    {
        return Attribute::get(fn (): string => self::LABELS[$this->status] ?? 'Dalam proses');
    }

    #[Scope]
    protected function visibleTo(Builder $query, User $user): void
    {
        if ($user->role === 'pelamar') {
            $query->whereBelongsTo($user);

            return;
        }
        if (! $user->isStaff()) {
            $query->whereIn('id', []);

            return;
        }
        $query->where('status', '!=', 'draft');
        if ($user->role === 'kaprodi') {
            $query->whereHas('vacancy', fn (Builder $q) => $q->where('program', $user->program));
        }
    }

    protected static function booted(): void
    {
        self::created(static function (self $record): void {
            if ($record->status !== 'draft') {
                SendApplicationUpdate::dispatch($record->getKey(), $record->status)->afterCommit();
            }
        });
        self::updated(static function (self $record): void {
            $rescheduled = $record->status === 'scheduled' && $record->wasChanged('schedule') && ($record->schedule['reschedule']['status'] ?? null) !== 'pending';
            if ($record->status !== 'draft' && ($record->wasChanged('status') || $rescheduled)) {
                SendApplicationUpdate::dispatch($record->getKey(), $record->status)->afterCommit();
            }
        });
    }
}
