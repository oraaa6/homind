<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $car_id
 * @property string $name
 * @property Carbon $due_date
 * @property int|null $due_mileage
 */
#[Fillable(['name', 'due_date', 'due_mileage'])]
class CarDeadline extends Model
{
    /** @return BelongsTo<Car, $this> */
    public function car(): BelongsTo
    {
        return $this->belongsTo(Car::class);
    }

    protected function casts(): array
    {
        return ['due_date' => 'date', 'due_mileage' => 'integer'];
    }
}
