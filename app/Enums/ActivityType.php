<?php

namespace App\Enums;

enum ActivityType: string
{
    case Active = 'active';
    case Added = 'added';
    case Moved = 'moved';
    case Created = 'created';
    case Updated = 'updated';
    case Deleted = 'deleted';
    case Completed = 'completed';
    case Skipped = 'skipped';
    case Paused = 'paused';
    case Resumed = 'resumed';
    case Archived = 'archived';
    case Restored = 'restored';

    public function isRoutineTerm(): bool
    {
        return $this === self::Completed || $this === self::Skipped;
    }
}