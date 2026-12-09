<?php

namespace App\Http\Controllers;

use App\Enums\ActivityType;
use App\Models\CarDeadline;
use App\Models\Document;
use App\Models\MaintenanceService;
use App\Models\Routine;
use App\Support\ActiveHousehold;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ToDoController extends Controller
{
    public function index(Request $request): Response
    {
        $householdId = ActiveHousehold::id($request) ?? 0;
        $today = CarbonImmutable::today('Europe/Warsaw');
        $items = [];

        foreach (Routine::query()->where('household_id', $householdId)
            ->where('state', ActivityType::Active->value)->get() as $routine) {
            $items[] = $this->item($routine->name, 'Rutyny', $routine->next_due_at, route('routines.show', $routine), $today);
        }

        foreach (MaintenanceService::query()->whereHas('thing.place', fn ($query) => $query->where('household_id', $householdId))
            ->whereNotNull('due_at')->with('thing')->get() as $service) {
            $items[] = $this->item($service->thing->name.' · '.$service->name, 'Utrzymanie', $service->due_at, route('maintenance.show', $service->thing_id), $today);
        }

        foreach (Document::query()->where('household_id', $householdId)->whereNotNull('expires_at')->get() as $document) {
            $items[] = $this->item($document->name, 'Dokumenty', $document->expires_at, route('documents.show', $document), $today);
        }

        foreach (CarDeadline::query()->whereHas('car', fn ($query) => $query->where('household_id', $householdId))
            ->with('car')->get() as $deadline) {
            $items[] = $this->item($deadline->car->name.' · '.$deadline->name, 'Samochody', $deadline->due_date, route('cars.show', $deadline->car_id), $today);
        }

        usort($items, fn (array $a, array $b) => strcmp($a['date'], $b['date']));

        return Inertia::render('to-do/index', ['items' => $items]);
    }

    /** @return array{title: string, category: string, dueLabel: string, date: string, status: string, url: string} */
    private function item(string $title, string $category, CarbonInterface $date, string $url, CarbonImmutable $today): array
    {
        $due = CarbonImmutable::parse($date->toDateString(), 'Europe/Warsaw')->startOfDay();
        $days = $today->diffInDays($due, false);

        return [
            'title' => $title,
            'category' => $category,
            'dueLabel' => $days < 0 ? $due->format('d.m.Y') : ($days === 0.0 ? 'Dzisiaj' : $due->format('d.m.Y')),
            'date' => $due->toDateString(),
            'status' => $days < 0 ? 'overdue' : ($days === 0.0 ? 'today' : ($days <= 7 ? 'thisWeek' : 'later')),
            'url' => $url,
        ];
    }
}
