<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $household_id
 * @property string $name
 * @property string $normalized_name
 * @property string $category
 * @property string $quantity
 * @property string $unit
 * @property string $minimum_quantity
 * @property string|null $location
 * @property string|null $notes
 * @property int $stock_version
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
#[Fillable(['household_id', 'name', 'normalized_name', 'category', 'quantity', 'unit', 'minimum_quantity', 'location', 'notes', 'stock_version'])]
class Supply extends Model
{
    /** @return BelongsTo<Household, $this> */
    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    /** @return HasMany<ShoppingItem, $this> */
    public function shoppingItems(): HasMany
    {
        return $this->hasMany(ShoppingItem::class);
    }

    /** @return HasMany<PurchaseItem, $this> */
    public function purchaseItems(): HasMany
    {
        return $this->hasMany(PurchaseItem::class);
    }

    protected function casts(): array
    {
        return [
            'household_id' => 'integer',
            'quantity' => 'decimal:2',
            'minimum_quantity' => 'decimal:2',
            'stock_version' => 'integer',
        ];
    }
}
