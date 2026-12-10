<?php

namespace App\Http\Controllers;

use App\Enums\ActivityType;
use App\Models\CarDeadline;
use App\Models\Document;
use App\Models\MaintenanceService;
use App\Models\Routine;
use App\Models\Thing;
use App\Support\ActiveHousehold;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $household = ActiveHousehold::get($request);
        $householdId = $household === null ? 0 : $household->id;
        $today = CarbonImmutable::today('Europe/Warsaw');
        $deadlines = [];

        foreach (Routine::query()->where('household_id', $householdId)
            ->where('state', ActivityType::Active->value)->get() as $routine) {
            $deadlines[] = $this->deadline('routine-'.$routine->id, $routine->name, 'Rutyny', $routine->next_due_at, route('routines.show', $routine), $today);
        }

        foreach (MaintenanceService::query()->whereHas('thing.place', fn ($query) => $query->where('household_id', $householdId))
            ->where(fn ($query) => $query->whereNotNull('appointment_at')->orWhereNotNull('due_at'))
            ->with('thing')->get() as $service) {
            $date = $service->appointment_at ?? $service->due_at;
            if ($date !== null) {
                $deadlines[] = $this->deadline('maintenance-'.$service->id, $service->thing->name.' · '.$service->name, 'Utrzymanie', $date, route('maintenance.show', $service->thing_id), $today);
            }
        }

        foreach (Document::query()->where('household_id', $householdId)->whereNotNull('expires_at')->get() as $document) {
            $deadlines[] = $this->deadline('document-'.$document->id, $document->name, 'Dokumenty', $document->expires_at, route('documents.show', $document), $today);
        }

        foreach (CarDeadline::query()->whereHas('car', fn ($query) => $query->where('household_id', $householdId))
            ->with('car')->get() as $deadline) {
            $deadlines[] = $this->deadline('car-deadline-'.$deadline->id, $deadline->car->name.' · '.$deadline->name, 'Samochody', $deadline->due_date, route('cars.show', $deadline->car_id), $today);
        }

        usort($deadlines, fn (array $a, array $b) => strcmp($a['date'], $b['date']));

        return Inertia::render('dashboard', [
            'householdName' => $household?->name,
            'summary' => [
                'things' => Thing::query()->whereHas('place', fn ($query) => $query->where('household_id', $householdId))->count(),
                'places' => $household?->places()->count() ?? 0,
                'routines' => $household?->routines()->where('state', ActivityType::Active->value)->count() ?? 0,
                'cars' => $household?->cars()->count() ?? 0,
            ],
            'deadlineCounts' => [
                'overdue' => count(array_filter($deadlines, fn (array $item) => $item['status'] === 'overdue')),
                'today' => count(array_filter($deadlines, fn (array $item) => $item['status'] === 'today')),
                'upcoming' => count(array_filter($deadlines, fn (array $item) => in_array($item['status'], ['thisWeek', 'later'], true))),
            ],
            'deadlines' => $deadlines,
        ]);
    }

    /** @return array{id: string, title: string, category: string, dueLabel: string, date: string, status: string, url: string} */
    private function deadline(string $id, string $title, string $category, CarbonInterface $date, string $url, CarbonImmutable $today): array
    {
        $due = CarbonImmutable::parse($date->toDateString(), 'Europe/Warsaw')->startOfDay();
        $days = $today->diffInDays($due, false);

        return [
            'id' => $id,
            'title' => $title,
            'category' => $category,
            'dueLabel' => $days === 0.0 ? 'Dzisiaj' : $due->format('d.m.Y'),
            'date' => $due->toDateString(),
            'status' => $days < 0 ? 'overdue' : ($days === 0.0 ? 'today' : ($days <= 7 ? 'thisWeek' : 'later')),
            'url' => $url,
        ];
    }
}
