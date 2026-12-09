<?php

namespace App\Http\Controllers;

use App\Http\Requests\CarRequest;
use App\Models\Car;
use App\Models\CarDeadline;
use App\Models\CarHistoryEntry;
use App\Services\DocumentAssignments;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use App\Support\ActiveHousehold;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CarController extends Controller
{
    public function __construct(private DocumentAssignments $assignments) {}

    public function index(Request $request): Response
    {
        $householdId = ActiveHousehold::id($request);
        $cars = Car::query()->where('household_id', $householdId ?? 0)
            ->with(['deadlines', 'historyEntries'])->latest()->get()
            ->map(fn (Car $car) => $this->present($car));

        return Inertia::render('cars/index', ['cars' => $cars]);
    }

    public function create(Request $request): Response|RedirectResponse
    {
        $householdId = ActiveHousehold::id($request);
        if ($householdId === null) {
            return to_route('households.index');
        }

        return Inertia::render('cars/add', [
            'car' => null,
            'householdId' => $householdId,
            'documents' => $this->assignments->options($request),
        ]);
    }

    public function store(CarRequest $request): RedirectResponse
    {
        $household = ActiveHousehold::get($request);
        if ($household === null) {
            return to_route('households.index');
        }

        $data = $request->validated();
        $car = DB::transaction(function () use ($request, $data, $household): Car {
            $car = $household->cars()->create($this->attributes($data, null));
            $this->assignments->sync($request, 'car', $car->id, array_values(array_map('intval', $data['documentIds'] ?? [])), $car->household_id);

            return $car;
        });

        return to_route('cars.show', $car);
    }

    public function show(Request $request, Car $car): Response
    {
        $this->ensureAccess($request, $car);
        $car->load(['deadlines', 'historyEntries']);

        return Inertia::render('cars/show', [
            'car' => $this->present($car),
            'documents' => $this->assignments->options($request, $car->household_id),
        ]);
    }

    public function edit(Request $request, Car $car): Response
    {
        $this->ensureAccess($request, $car);

        return Inertia::render('cars/add', [
            'car' => $this->present($car->load(['deadlines', 'historyEntries'])),
            'householdId' => $car->household_id,
            'documents' => $this->assignments->options($request, $car->household_id),
        ]);
    }

    public function update(CarRequest $request, Car $car): RedirectResponse
    {
        $this->ensureAccess($request, $car);
        $data = $request->validated();
        DB::transaction(function () use ($request, $car, $data): void {
            $car->update($this->attributes($data, $car));
            $this->assignments->sync($request, 'car', $car->id, array_values(array_map('intval', $data['documentIds'] ?? [])), $car->household_id);
        });

        return to_route('cars.show', $car);
    }

    public function destroy(Request $request, Car $car): RedirectResponse
    {
        $this->ensureAccess($request, $car);
        $car->delete();

        return to_route('cars');
    }

    public function updateMileage(Request $request, Car $car): RedirectResponse
    {
        $this->ensureAccess($request, $car);
        $data = $request->validate(['mileage' => ['required', 'integer', 'min:0']]);
        $car->update(['mileage' => $data['mileage'], 'mileage_updated_at' => now()->toDateString()]);

        return to_route('cars.show', $car);
    }

    public function storeDeadline(Request $request, Car $car): RedirectResponse
    {
        $this->ensureAccess($request, $car);
        $car->deadlines()->create($this->deadlineData($request));

        return to_route('cars.show', $car);
    }

    public function updateDeadline(Request $request, Car $car, CarDeadline $deadline): RedirectResponse
    {
        $this->ensureDeadlineAccess($request, $car, $deadline);
        $deadline->update($this->deadlineData($request));

        return to_route('cars.show', $car);
    }

    public function destroyDeadline(Request $request, Car $car, CarDeadline $deadline): RedirectResponse
    {
        $this->ensureDeadlineAccess($request, $car, $deadline);
        $deadline->delete();

        return to_route('cars.show', $car);
    }

    public function completeDeadline(Request $request, Car $car, CarDeadline $deadline): RedirectResponse
    {
        $this->ensureDeadlineAccess($request, $car, $deadline);
        DB::transaction(function () use ($car, $deadline): void {
            $car->historyEntries()->create([
                'name' => $deadline->name,
                'performed_at' => now()->toDateString(),
                'source_deadline_id' => $deadline->id,
                'mileage' => $car->mileage,
            ]);
            $deadline->delete();
        });

        return to_route('cars.show', $car);
    }

    public function storeHistory(Request $request, Car $car): RedirectResponse
    {
        $this->ensureAccess($request, $car);
        $car->historyEntries()->create($this->historyData($request));

        return to_route('cars.show', $car);
    }

    public function updateHistory(Request $request, Car $car, CarHistoryEntry $entry): RedirectResponse
    {
        $this->ensureHistoryAccess($request, $car, $entry);
        $entry->update($this->historyData($request));

        return to_route('cars.show', $car);
    }

    public function destroyHistory(Request $request, Car $car, CarHistoryEntry $entry): RedirectResponse
    {
        $this->ensureHistoryAccess($request, $car, $entry);
        $entry->delete();

        return to_route('cars.show', $car);
    }

    /** @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function attributes(array $data, ?Car $car): array
    {
        $mileage = $data['mileage'] ?? null;

        return [
            'name' => $data['name'],
            'brand' => ($data['brand'] ?? null) ?: null,
            'model' => ($data['model'] ?? null) ?: null,
            'year' => $data['year'] ?? null,
            'registration' => ($data['registration'] ?? null) ?: null,
            'vin' => ($data['vin'] ?? null) ?: null,
            'mileage' => $mileage,
            'mileage_updated_at' => $car && $car->mileage === $mileage
                ? $car->mileage_updated_at
                : ($mileage === null ? null : now()->toDateString()),
        ];
    }

    /** @return array<string, mixed> */
    private function deadlineData(Request $request): array
    {
        $request->merge(['name' => trim((string) $request->input('name'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'dueDate' => ['required', 'date_format:Y-m-d'],
            'dueMileage' => ['nullable', 'integer', 'min:0'],
        ]);

        return [
            'name' => trim($data['name']),
            'due_date' => $data['dueDate'],
            'due_mileage' => $data['dueMileage'] ?? null,
        ];
    }

    /** @return array<string, mixed> */
    private function historyData(Request $request): array
    {
        $request->merge(['name' => trim((string) $request->input('name'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'date' => ['required', 'date_format:Y-m-d'],
            'mileage' => ['nullable', 'integer', 'min:0'],
            'cost' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        return [
            'name' => trim($data['name']),
            'performed_at' => $data['date'],
            'mileage' => $data['mileage'] ?? null,
            'cost' => $data['cost'] ?? null,
            'notes' => trim($data['notes'] ?? '') ?: null,
        ];
    }

    private function ensureAccess(Request $request, Car $car): void
    {
        abort_unless($request->user()->households()->whereKey($car->household_id)->exists(), 404);
        ActiveHousehold::ensure($request, $car->household_id);
    }

    private function ensureDeadlineAccess(Request $request, Car $car, CarDeadline $deadline): void
    {
        $this->ensureAccess($request, $car);
        abort_unless($deadline->car_id === $car->id, 404);
    }

    private function ensureHistoryAccess(Request $request, Car $car, CarHistoryEntry $entry): void
    {
        $this->ensureAccess($request, $car);
        abort_unless($entry->car_id === $car->id, 404);
    }

    /** @return array<string, mixed> */
    private function present(Car $car): array
    {
        return [
            'id' => (string) $car->id,
            'householdId' => $car->household_id,
            'name' => $car->name,
            'brand' => $car->brand ?? '',
            'model' => $car->model ?? '',
            'year' => $car->year,
            'registration' => $car->registration ?? '',
            'vin' => $car->vin ?? '',
            'mileage' => $car->mileage,
            'mileageUpdatedAt' => $car->mileage_updated_at?->toDateString() ?? '',
            'deadlines' => $car->deadlines->map(fn (CarDeadline $deadline) => [
                'id' => (string) $deadline->id,
                'name' => $deadline->name,
                'dueDate' => $deadline->due_date->toDateString(),
                'dueMileage' => $deadline->due_mileage,
            ])->all(),
            'history' => $car->historyEntries->map(fn (CarHistoryEntry $entry) => [
                'id' => (string) $entry->id,
                'name' => $entry->name,
                'date' => $entry->performed_at->toDateString(),
                'sourceDeadlineId' => $entry->source_deadline_id ? (string) $entry->source_deadline_id : null,
                'mileage' => $entry->mileage,
                'cost' => $entry->cost === null ? null : (float) $entry->cost,
                'notes' => $entry->notes ?? '',
            ])->all(),
        ];
    }
}
