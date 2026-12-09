<?php

namespace App\Support;

use App\Models\Household;

class HouseholdDeletion
{
    /** @return list<string> */
    public static function delete(Household $household): array
    {
        $paths = [];
        foreach ($household->documents()->with('attachments')->get() as $document) {
            foreach ($document->attachments as $attachment) {
                $paths[] = $attachment->path;
            }
        }

        $household->delete();

        return $paths;
    }
}
