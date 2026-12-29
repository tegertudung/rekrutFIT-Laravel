<?php

declare(strict_types=1);

namespace App\Services;

final class StaffRubric
{
    public const array CRITERIA = [
        'Penguasaan materi',
        'Penguasaan audiens',
        'Sistematika (kemudahan dipahami)',
        'Kejelasan suara',
        'Kejelasan tulisan',
        'Penggunaan alat bantu atau media ajar',
        'Visi, misi, dan wawasan',
        'Motivasi dan minat sebagai dosen',
        'Bidang peminatan, keahlian, atau ilmu',
        'Keterampilan khusus yang relevan',
        'DIKJAR (pengajaran, asistensi, bimbingan, perwalian, pengujian, pendampingan dan pengembangan pengajaran)',
    ];

    public const array SCALE = [1 => 'Sangat kurang', 2 => 'Kurang', 3 => 'Cukup', 4 => 'Baik', 5 => 'Sangat baik'];

    /** @param non-empty-list<array{scores: list<int>}> $sheets */
    public static function average(array $sheets): float
    {
        $total = 0;
        foreach ($sheets as $sheet) {
            $total += array_sum($sheet['scores']);
        }

        return $total / (count($sheets) * count(self::CRITERIA));
    }
}
