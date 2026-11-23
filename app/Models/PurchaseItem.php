<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $purchase_id
 * @property int|null $supply_id
 * @property string $name
 * @property string $quantity
 * @property string $planned_quantity
 * @property string $unit
 * @property int|null $stock_version_after
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
#[Fillable(['supply_id', 'name', 'quantity', 'planned_quantity', 'unit', 'stock_version_after'])]
class PurchaseItem extends Model
{
    /** @return BelongsTo<Purchase, $this> */
    public function purchase(): BelongsTo
    {
        return $this->belongsTo(Purchase::class);
    }

    /** @return BelongsTo<Supply, $this> */
    public function supply(): BelongsTo
    {
        return $this->belongsTo(Supply::class);
    }

    protected function casts(): array
    {
        return [
            'purchase_id' => 'integer',
            'supply_id' => 'integer',
            'quantity' => 'decimal:2',
            'planned_quantity' => 'decimal:2',
            'stock_version_after' => 'integer',
        ];
    }
}
