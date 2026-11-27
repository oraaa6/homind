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
 * @property int $household_id
 * @property string $name
 * @property string $category
 * @property Carbon|null $issued_at
 * @property Carbon|null $expires_at
 * @property string|null $notes
 * @property int|null $maintenance_visit_id
 * @property string|null $visit_service_name
 * @property string|null $visit_device_name
 * @property Carbon|null $visit_completed_at
 * @property Carbon|null $created_at
 * @property-read Household $household
 * @property-read MaintenanceVisit|null $maintenanceVisit
 * @property-read Collection<int, DocumentAttachment> $attachments
 */
#[Fillable(['household_id', 'name', 'category', 'issued_at', 'expires_at', 'notes', 'maintenance_visit_id', 'visit_service_name', 'visit_device_name', 'visit_completed_at'])]
class Document extends Model
{
    /** @return BelongsTo<Household, $this> */
    public function household(): BelongsTo
    {
        return $this->belongsTo(Household::class);
    }

    /** @return BelongsTo<MaintenanceVisit, $this> */
    public function maintenanceVisit(): BelongsTo
    {
        return $this->belongsTo(MaintenanceVisit::class);
    }

    /** @return BelongsToMany<Car, $this> */
    public function cars(): BelongsToMany
    {
        return $this->belongsToMany(Car::class);
    }

    /** @return BelongsToMany<Thing, $this> */
    public function things(): BelongsToMany
    {
        return $this->belongsToMany(Thing::class);
    }

    /** @return HasMany<DocumentAttachment, $this> */
    public function attachments(): HasMany
    {
        return $this->hasMany(DocumentAttachment::class);
    }

    protected function casts(): array
    {
        return [
            'issued_at' => 'date',
            'expires_at' => 'date',
            'visit_completed_at' => 'date',
        ];
    }
}
