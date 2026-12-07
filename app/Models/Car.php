<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $household_id
 * @property string $name
 * @property string|null $brand
 * @property string|null $model
 * @property int|null $year
 * @property string|null $registration
 * @property string|null $vin
 * @property int|null $mileage
 * @property Carbon|null $mileage_updated_at
 * @property-read Collection<int, CarDeadline> $deadlines
 * @property-read Collection<int, CarHistoryEntry> $historyEntries
 */
#[Fillable(['household_id', 'name', 'brand', 'model', 'year', 'registration', 'vin', 'mileage', 'mileage_updated_at'])]
class Car extends Model
{
    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<Household, $this> */
    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    /** @return HasMany<CarDeadline, $this> */
    public function deadlines(): HasMany
    {
        return $this->hasMany(CarDeadline::class);
    }

    /** @return HasMany<CarHistoryEntry, $this> */
    public function historyEntries(): HasMany
    {
        return $this->hasMany(CarHistoryEntry::class);
    }

    /** @return BelongsToMany<Document, $this> */
    public function documents(): BelongsToMany
    {
        return $this->belongsToMany(Document::class);
    }

    protected function casts(): array
    {
        return ['mileage_updated_at' => 'date', 'year' => 'integer', 'mileage' => 'integer'];
    }
}
