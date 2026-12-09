<?php

namespace App\Support;

use App\Models\Household;
use Illuminate\Http\Request;

class ActiveHousehold
{
    public static function get(Request $request): ?Household
    {
        $households = $request->user()->households()->orderBy('households.name')->get();
        $selected = $request->session()->get('active_household_id');

        return $households->firstWhere('id', $selected) ?? $households->first();
    }

    public static function id(Request $request): ?int
    {
        return self::get($request)?->id;
    }

    public static function ensure(Request $request, ?int $householdId): void
    {
        abort_unless($householdId !== null && self::id($request) === $householdId, 404);
    }
}
