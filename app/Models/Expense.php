<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $household_id
 * @property string $name
 * @property string $amount
 * @property Carbon $date
 * @property string $payment_method
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property-read Household $household
 * @property-read ExpenseCategory $category
 */
#[Fillable(['household_id', 'expense_category_id', 'name', 'amount', 'date', 'payment_method', 'notes'])]
class Expense extends Model
{
    protected function casts(): array
    {
        return ['date' => 'date', 'amount' => 'decimal:2'];
    }

    /** @return BelongsTo<Household, $this> */
    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    /** @return BelongsTo<ExpenseCategory, $this> */
    public function category(): BelongsTo
    {
        return $this->belongsTo(ExpenseCategory::class, 'expense_category_id');
    }
}
