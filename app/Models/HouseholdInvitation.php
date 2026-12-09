<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $household_id
 * @property string $email
 * @property string $token_hash
 * @property int|null $invited_by
 * @property string $status
 * @property Carbon $expires_at
 * @property Carbon|null $accepted_at
 * @property-read Household $household
 */
#[Fillable(['email', 'token_hash', 'invited_by', 'status', 'expires_at', 'accepted_at'])]
class HouseholdInvitation extends Model
{
    /** @return BelongsTo<Household, $this> */
    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    /** @return BelongsTo<User, $this> */
    public function inviter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by');
    }

    protected function casts(): array
    {
        return ['expires_at' => 'datetime', 'accepted_at' => 'datetime'];
    }
}
