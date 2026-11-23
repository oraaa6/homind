<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $household_id
 * @property Carbon $purchased_at
 * @property string|null $store
 * @property int|null $confirmed_by
 * @property string|null $confirmed_by_name
 * @property Carbon|null $cancelled_at
 * @property int|null $cancelled_by
 * @property string|null $cancelled_by_name
 * @property Carbon $created_at
 * @property Carbon $updated_at
 * @property-read Household $household
 * @property-read Collection<int, PurchaseItem> $items
 */
#[Fillable(['household_id', 'purchased_at', 'store', 'confirmed_by', 'confirmed_by_name', 'cancelled_at', 'cancelled_by', 'cancelled_by_name'])]
class Purchase extends Model
{
    /** @return BelongsTo<Household, $this> */
    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    /** @return HasMany<PurchaseItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseItem::class);
    }

    protected function casts(): array
    {
        return [
            'household_id' => 'integer',
            'confirmed_by' => 'integer',
            'cancelled_by' => 'integer',
            'purchased_at' => 'date',
            'cancelled_at' => 'datetime',
        ];
    }
}
