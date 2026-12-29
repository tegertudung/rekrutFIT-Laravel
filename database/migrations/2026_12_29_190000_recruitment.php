<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t): void {
            $t->string('username')->nullable()->unique();
            $t->string('role', 16)->default('pelamar');
            $t->string('program', 64)->nullable();
            $t->longText('profile')->nullable();
        });
        Schema::create('vacancies', function (Blueprint $t): void {
            $t->id();
            $t->string('code')->unique();
            $t->string('program', 64)->index();
            $t->string('title');
            $t->string('location')->default('Kampus FIT · Bandung');
            $t->unsignedSmallInteger('quota');
            $t->unsignedTinyInteger('semester');
            $t->string('minimum_education', 20)->default('S2');
            $t->text('description')->nullable();
            $t->text('requirements')->nullable();
            $t->json('skills')->nullable();
            $t->json('schedule')->nullable();
            $t->unsignedInteger('salary_min')->nullable();
            $t->unsignedInteger('salary_max')->nullable();
            $t->timestamp('published_at')->nullable();
            $t->date('deadline');
            $t->timestamp('closed_at')->nullable();
            $t->boolean('is_sample')->default(false);
            $t->index(['published_at', 'deadline']);
            $t->timestamps();
        });
        Schema::create('applications', function (Blueprint $t): void {
            $t->id();
            $t->foreignId('user_id')->constrained()->restrictOnDelete();
            $t->foreignId('vacancy_id')->constrained()->restrictOnDelete();
            $t->unique(['user_id', 'vacancy_id']);
            $t->string('status', 24)->default('draft')->index();
            $t->longText('profile')->nullable();
            $t->timestamp('submitted_at')->nullable();
            $t->text('public_message')->nullable();
            $t->longText('internal_notes')->nullable();
            $t->text('schedule')->nullable();
            $t->timestamp('confirmed_at')->nullable();
            $t->longText('assessment')->nullable();
            $t->text('pks')->nullable();
            $t->string('lecturer_code', 50)->nullable()->unique();
            $t->longText('history')->nullable();
            $t->timestamps();
        });
        Schema::create('documents', function (Blueprint $t): void {
            $t->id();
            $t->foreignId('user_id')->constrained()->restrictOnDelete();
            $t->foreignId('application_id')->nullable()->constrained()->cascadeOnDelete();
            $t->string('kind', 40);
            $t->string('path');
            $t->text('original_name');
            $t->string('mime');
            $t->unsignedBigInteger('size');
            $t->unique(['application_id', 'kind']);
            $t->index(['user_id', 'kind']);
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('documents');
        Schema::dropIfExists('applications');
        Schema::dropIfExists('vacancies');
        Schema::table('users', function (Blueprint $t): void {
            $t->dropUnique(['username']);
            $t->dropColumn(['username', 'role', 'program', 'profile']);
        });
    }
};
