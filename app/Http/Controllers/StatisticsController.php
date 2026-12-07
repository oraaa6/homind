<?php

namespace App\Http\Controllers;

use App\Enums\RoutineAction;
use App\Enums\RoutineState;
use App\Models\Car;
use App\Models\Document;
use App\Models\Expense;
use App\Models\MaintenanceService;
use App\Models\Place;
use App\Models\Routine;
use App\Models\RoutineHistoryEntry;
use App\Models\ShoppingItem;
use App\Models\Supply;
use App\Models\Thing;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class StatisticsController extends Controller
{
    public function index(Request $request): Response
    {
        $household = $request->user()->households()->orderBy('households.name')->first();
        $householdId = $household?->id;
        $today = CarbonImmutable::today('Europe/Warsaw');
        $start = $today->startOfMonth()->subMonths(11);

        $expenses = Expense::query()->where('household_id', $householdId)
            ->whereDate('date', '>=', $start)->with('category:id,name')->get();
        $history = RoutineHistoryEntry::query()->whereHas('routine', fn ($query) => $query->where('household_id', $householdId))
            ->whereNull('cancelled_at')->whereIn('type', [RoutineAction::Completed->value, RoutineAction::Skipped->value])
            ->whereDate('action_at', '>=', $start)->get();

        $routines = Routine::query()->where('household_id', $householdId)->get();
        $places = Place::query()->where('household_id', $householdId)->get();
        $things = Thing::query()->whereIn('place_id', $places->modelKeys())->with('category:id,name')->get();
        $services = MaintenanceService::query()->whereIn('thing_id', $things->modelKeys())->get();
        $documents = Document::query()->where('household_id', $householdId)->get();
        $cars = Car::query()->where('user_id', $request->user()->id)
            ->where('household_id', $householdId)->with('deadlines')->get();
        $supplies = Supply::query()->where('household_id', $householdId)->get();
        $activeRoutines = $routines->where('state', RoutineState::Active);

        return Inertia::render('statistics/index', [
            'householdName' => $household?->name,
            'months' => $this->months($start, $expenses, $history),
            'activeRoutines' => $activeRoutines->count(),
            'deadlines' => $this->deadlines($activeRoutines, $services, $documents, $cars),
            'things' => $this->thingsSummary($things),
            'places' => $this->placesSummary($places, $things),
            'cars' => $this->carsSummary($cars),
            'maintenance' => $this->maintenanceSummary($services, $today),
            'supplies' => $this->suppliesSummary($supplies, $householdId),
            'documents' => $this->documentsSummary($documents, $today),
        ]);
    }

    /**
     * @param  Collection<int, Expense>  $expenses
     * @param  Collection<int, RoutineHistoryEntry>  $history
     * @return list<array{key: string, categories: array<array-key, float>, total: float, completed: int, skipped: int}>
     */
    private function months(CarbonImmutable $start, Collection $expenses, Collection $history): array
    {
        return array_values(collect(range(0, 11))->map(function (int $offset) use ($start, $expenses, $history) {
            $key = $start->addMonths($offset)->format('Y-m');
            $monthExpenses = $expenses->filter(fn ($expense) => $expense->date->format('Y-m') === $key);
            $monthHistory = $history->filter(fn ($entry) => $entry->action_at->format('Y-m') === $key);

            return [
                'key' => $key,
                'categories' => $monthExpenses->groupBy(fn ($expense) => $expense->category->name)
                    ->map(fn ($items) => round($items->sum(fn ($expense) => (float) $expense->amount), 2))->all(),
                'total' => round($monthExpenses->sum(fn ($expense) => (float) $expense->amount), 2),
                'completed' => $monthHistory->where('type', RoutineAction::Completed)->count(),
                'skipped' => $monthHistory->where('type', RoutineAction::Skipped)->count(),
            ];
        })->all());
    }

    /**
     * @param  Collection<int, Routine>  $routines
     * @param  Collection<int, MaintenanceService>  $services
     * @param  Collection<int, Document>  $documents
     * @param  Collection<int, Car>  $cars
     * @return Collection<int, array{name: string, source: string, date: string}>
     */
    private function deadlines(Collection $routines, Collection $services, Collection $documents, Collection $cars): Collection
    {
        $deadlines = collect();

        foreach ($routines as $routine) {
            $deadlines->push(['name' => $routine->name, 'source' => 'Rutyna', 'date' => $routine->next_due_at->toDateString()]);
        }
        foreach ($services as $service) {
            $date = $service->appointment_at ?? $service->due_at;
            if ($date) {
                $deadlines->push(['name' => $service->name, 'source' => 'Serwis', 'date' => $date->toDateString()]);
            }
        }
        foreach ($documents->whereNotNull('expires_at') as $document) {
            $deadlines->push(['name' => $document->name, 'source' => 'Dokument', 'date' => $document->expires_at->toDateString()]);
        }
        foreach ($cars as $car) {
            foreach ($car->deadlines as $deadline) {
                $deadlines->push(['name' => $deadline->name, 'source' => $car->name, 'date' => $deadline->due_date->toDateString()]);
            }
        }

        return $deadlines->sortBy('date')->values();
    }

    /**
     * @param  Collection<int, Thing>  $things
     * @return array{total: int, categories: array<string, int>}
     */
    private function thingsSummary(Collection $things): array
    {
        return [
            'total' => $things->count(),
            'categories' => $things->groupBy(fn ($thing) => $thing->category->name)->map->count()->all(),
        ];
    }

    /**
     * @param  Collection<int, Place>  $places
     * @param  Collection<int, Thing>  $things
     * @return array{total: int, items: Collection<int, array{name: string, count: int}>}
     */
    private function placesSummary(Collection $places, Collection $things): array
    {
        return [
            'total' => $places->count(),
            'items' => $places->map(fn ($place) => [
                'name' => $place->name,
                'count' => $things->where('place_id', $place->id)->count(),
            ])->sortByDesc('count')->take(4)->values(),
        ];
    }

    /**
     * @param  Collection<int, Car>  $cars
     * @return list<array{name: string, mileage: int|null, deadline: string|null, dueDate: string|null}>
     */
    private function carsSummary(Collection $cars): array
    {
        return array_values($cars->map(function ($car) {
            $deadline = $car->deadlines->sortBy('due_date')->first();

            return [
                'name' => $car->name,
                'mileage' => $car->mileage,
                'deadline' => $deadline?->name,
                'dueDate' => $deadline?->due_date?->toDateString(),
            ];
        })->all());
    }

    /**
     * @param  Collection<int, MaintenanceService>  $services
     * @return array{urgent: int, upcoming: int, scheduled: int, items: Collection<int, array{name: string, date: string}>}
     */
    private function maintenanceSummary(Collection $services, CarbonImmutable $today): array
    {
        return [
            'urgent' => $services->filter(fn ($service) => $service->due_at && $service->due_at->lte($today->addDays(7)))->count(),
            'upcoming' => $services->filter(fn ($service) => $service->due_at && $service->due_at->gt($today->addDays(7)) && $service->due_at->lte($today->addDays(30)))->count(),
            'scheduled' => $services->whereNotNull('appointment_at')->count(),
            'items' => $services->filter(fn ($service) => $service->due_at || $service->appointment_at)
                ->sortBy(fn ($service) => $service->appointment_at ?? $service->due_at)->take(3)
                ->map(fn ($service) => ['name' => $service->name, 'date' => ($service->appointment_at ?? $service->due_at)->toDateString()])->values(),
        ];
    }

    /**
     * @param  Collection<int, Supply>  $supplies
     * @return array{total: int, available: int, low: int, empty: int, shopping: int}
     */
    private function suppliesSummary(Collection $supplies, ?int $householdId): array
    {
        return [
            'total' => $supplies->count(),
            'available' => $supplies->filter(fn ($supply) => (float) $supply->quantity > 0 && (float) $supply->quantity >= (float) $supply->minimum_quantity)->count(),
            'low' => $supplies->filter(fn ($supply) => (float) $supply->quantity > 0 && (float) $supply->quantity < (float) $supply->minimum_quantity)->count(),
            'empty' => $supplies->filter(fn ($supply) => (float) $supply->quantity === 0.0)->count(),
            'shopping' => ShoppingItem::query()->where('household_id', $householdId)->where('purchased', false)->count(),
        ];
    }

    /**
     * @param  Collection<int, Document>  $documents
     * @return array{total: int, categories: array<string, int>, expiring: int}
     */
    private function documentsSummary(Collection $documents, CarbonImmutable $today): array
    {
        return [
            'total' => $documents->count(),
            'categories' => $documents->groupBy('category')->map->count()->all(),
            'expiring' => $documents->filter(fn ($document) => $document->expires_at && $document->expires_at->betweenIncluded($today, $today->addDays(30)))->count(),
        ];
    }
}
