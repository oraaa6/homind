<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $document_id
 * @property string $original_name
 * @property string $path
 * @property string $mime_type
 * @property int $size
 * @property-read Document $document
 */
#[Fillable(['original_name', 'path', 'mime_type', 'size'])]
class DocumentAttachment extends Model
{
    /** @return BelongsTo<Document, $this> */
    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class);
    }
}
