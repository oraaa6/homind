<?php

namespace App\Http\Controllers;

use App\Models\Car;
use App\Models\Thing;
use App\Services\DocumentAssignments;
use App\Support\ActiveHousehold;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DocumentTargetController extends Controller
{
    public function update(Request $request, string $kind, int $target, DocumentAssignments $assignments): RedirectResponse
    {
        $data = $request->validate([
            'documentIds' => ['present', 'array'],
            'documentIds.*' => ['integer', 'distinct'],
        ]);

        if ($kind === 'car') {
            $car = Car::query()->whereIn('household_id', $request->user()->households()->select('households.id'))->findOrFail($target);
            $householdId = $car->household_id;
        } elseif ($kind === 'thing') {
            $thing = Thing::query()->whereHas('place', fn ($query) => $query->whereIn(
                'household_id', $request->user()->households()->select('households.id'),
            ))->with('place')->findOrFail($target);
            $householdId = $thing->place->household_id;
        } else {
            abort(404);
        }

        ActiveHousehold::ensure($request, $householdId);

        DB::transaction(fn () => $assignments->sync(
            $request, $kind, $target, array_values(array_map('intval', $data['documentIds'])), $householdId,
        ));

        return back();
    }
}
