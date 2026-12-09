<?php

namespace App\Services;

use App\Models\Car;
use App\Models\Document;
use App\Models\Thing;
use App\Support\ActiveHousehold;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class DocumentAssignments
{
    /** @return list<array<string, mixed>> */
    public function options(Request $request, ?int $householdId = null): array
    {
        return array_values(Document::query()
            ->where('household_id', $householdId ?? ActiveHousehold::id($request))
            ->with(['cars', 'things.place'])
            ->orderBy('name')
            ->get()
            ->map(fn (Document $document) => [
                'id' => $document->id,
                'householdId' => $document->household_id,
                'name' => $document->name,
                'category' => $document->category,
                'expiresAt' => $document->expires_at?->toDateString() ?? '',
                'targets' => $this->targetsFor($document),
            ])->all());
    }

    /** @return list<array<string, mixed>> */
    public function targets(Request $request): array
    {
        $cars = Car::query()->where('household_id', ActiveHousehold::id($request) ?? 0)->orderBy('name')->get()
            ->map(fn (Car $car) => [
                'kind' => 'car', 'id' => (string) $car->id, 'name' => $car->name,
                'householdId' => $car->household_id, 'device' => false,
            ]);
        $things = Thing::query()->whereHas('place', fn ($query) => $query->whereIn(
            'household_id', array_filter([ActiveHousehold::id($request)]),
        ))->with('place')->orderBy('name')->get()
            ->map(fn (Thing $thing) => [
                'kind' => 'thing', 'id' => (string) $thing->id, 'name' => $thing->name,
                'householdId' => $thing->place->household_id,
                'device' => $thing->requires_maintenance,
            ]);

        return array_values($cars->concat($things)->values()->all());
    }

    /** @return list<array<string, mixed>> */
    public function targetsFor(Document $document): array
    {
        $cars = $document->cars->map(fn (Car $car) => [
            'kind' => 'car', 'id' => (string) $car->id, 'name' => $car->name,
            'householdId' => $car->household_id, 'device' => false,
        ]);
        $things = $document->things->map(fn (Thing $thing) => [
            'kind' => 'thing', 'id' => (string) $thing->id, 'name' => $thing->name,
            'householdId' => $thing->place->household_id,
            'device' => $thing->requires_maintenance,
        ]);

        return array_values($cars->concat($things)->values()->all());
    }

    /** @param list<string> $keys
     * @return array{car: list<int>, thing: list<int>}
     */
    public function validateTargets(Request $request, array $keys, int $householdId, ?Document $document = null): array
    {
        $cars = [];
        $things = [];
        foreach ($keys as $key) {
            [$kind, $id] = explode(':', $key, 2);
            if ($kind === 'car') {
                $cars[] = (int) $id;
            } else {
                $things[] = (int) $id;
            }
        }
        $cars = array_values(array_unique($cars));
        $things = array_values(array_unique($things));
        $ownedCarIds = Car::query()->where('household_id', $householdId)->whereKey($cars)->pluck('id')->all();
        $currentCarIds = $document?->household_id === $householdId
            ? $document->cars->whereNull('household_id')->pluck('id')->all()
            : [];
        if (count(array_diff($cars, $ownedCarIds, $currentCarIds)) > 0) {
            throw ValidationException::withMessages(['targets' => 'Wybierz dostępne samochody.']);
        }
        if (Thing::query()->whereHas('place', fn ($query) => $query->where('household_id', $householdId))
            ->whereKey($things)->count() !== count($things)) {
            throw ValidationException::withMessages(['targets' => 'Wybierz rzeczy z tego samego domu co dokument.']);
        }

        return ['car' => $cars, 'thing' => $things];
    }

    /** @param array{car: list<int>, thing: list<int>} $targets */
    public function syncDocument(Document $document, array $targets): void
    {
        $document->cars()->sync($targets['car']);
        $document->things()->sync($targets['thing']);
    }

    /** @param list<int> $ids */
    public function sync(Request $request, string $kind, int $targetId, array $ids, ?int $householdId = null): void
    {
        $ids = array_values(array_unique($ids));
        $query = Document::query()->whereIn('household_id', $request->user()->households()->select('households.id'));
        if ($householdId !== null) {
            $query->where('household_id', $householdId);
        }
        if ((clone $query)->whereKey($ids)->count() !== count($ids)) {
            throw ValidationException::withMessages(['documentIds' => 'Wybierz dostępne dokumenty z właściwego domu.']);
        }

        if ($kind === 'car') {
            Car::query()->findOrFail($targetId)->documents()->sync($ids);
        } else {
            Thing::query()->findOrFail($targetId)->documents()->sync($ids);
        }
    }
}
