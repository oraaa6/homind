<?php

namespace App\Http\Controllers;

use App\Models\Car;
use App\Models\Thing;
use App\Services\DocumentAssignments;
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
            Car::query()->where('user_id', $request->user()->id)->findOrFail($target);
            $householdId = null;
        } elseif ($kind === 'thing') {
            $thing = Thing::query()->whereHas('place', fn ($query) => $query->whereIn(
                'household_id', $request->user()->households()->select('households.id'),
            ))->with('place')->findOrFail($target);
            $householdId = $thing->place->household_id;
        } else {
            abort(404);
        }

        DB::transaction(fn () => $assignments->sync(
            $request, $kind, $target, array_values(array_map('intval', $data['documentIds'])), $householdId,
        ));

        return back();
    }
}
