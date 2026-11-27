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
 * @property Carbon $performed_at
 * @property int|null $source_deadline_id
 * @property int|null $mileage
 * @property string|null $cost
 * @property string|null $notes
 */
#[Fillable(['name', 'performed_at', 'source_deadline_id', 'mileage', 'cost', 'notes'])]
class CarHistoryEntry extends Model
{
    /** @return BelongsTo<Car, $this> */
    public function car(): BelongsTo
    {
        return $this->belongsTo(Car::class);
    }

    protected function casts(): array
    {
        return ['performed_at' => 'date', 'mileage' => 'integer', 'cost' => 'decimal:2'];
    }
}
