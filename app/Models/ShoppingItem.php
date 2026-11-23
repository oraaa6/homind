<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $household_id
 * @property int|null $supply_id
 * @property string $name
 * @property string $quantity
 * @property string $unit
 * @property bool $purchased
 * @property string|null $purchased_quantity
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
#[Fillable(['household_id', 'supply_id', 'name', 'quantity', 'unit', 'purchased', 'purchased_quantity'])]
class ShoppingItem extends Model
{
    /** @return BelongsTo<Household, $this> */
    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    /** @return BelongsTo<Supply, $this> */
    public function supply(): BelongsTo
    {
        return $this->belongsTo(Supply::class);
    }

    protected function casts(): array
    {
        return [
            'household_id' => 'integer',
            'supply_id' => 'integer',
            'quantity' => 'decimal:2',
            'purchased' => 'boolean',
            'purchased_quantity' => 'decimal:2',
        ];
    }
}
