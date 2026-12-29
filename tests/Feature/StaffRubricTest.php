<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Services\StaffRubric;
use PHPUnit\Framework\TestCase;

final class StaffRubricTest extends TestCase
{
    public function test_each_of_the_eleven_scores_has_equal_weight(): void
    {
        $marks = [2, 2, 2, 2, 2, 2, 4, 4, 4, 4, 4];
        $this->assertCount(11, StaffRubric::CRITERIA);
        $this->assertSame(32 / 11, StaffRubric::average([['scores' => $marks]]));
    }

    public function test_two_assessors_have_equal_weight_without_intermediate_rounding(): void
    {
        $rows = [
            ['scores' => [1, 2, 3, 3, 2, 1, 2, 3, 4, 5, 5]],
            ['scores' => [4, 4, 4, 4, 5, 4, 3, 5, 5, 5, 2]],
        ];
        $this->assertEqualsWithDelta((31 + 45) / 22, StaffRubric::average($rows), 0.000001);
    }
}
