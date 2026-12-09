<?php

namespace App\Http\Controllers;

use App\Http\Requests\DocumentRequest;
use App\Models\Document;
use App\Models\DocumentAttachment;
use App\Models\Household;
use App\Models\MaintenanceVisit;
use App\Services\DocumentAssignments;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use App\Support\ActiveHousehold;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class DocumentController extends Controller
{
    public function __construct(private DocumentAssignments $assignments) {}

    public function index(Request $request): Response
    {
        $documents = Document::query()
            ->where('household_id', ActiveHousehold::id($request))
            ->with(['attachments', 'maintenanceVisit.maintenanceService', 'cars', 'things.place'])
            ->latest()
            ->get()
            ->map(fn (Document $document) => $this->present($document, $request));

        return Inertia::render('documents/index', ['documents' => $documents]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('documents/add', [
            'document' => null,
            'maintenanceVisits' => $this->availableVisits($request),
            'targets' => $this->assignments->targets($request),
        ]);
    }

    public function show(Request $request, Document $document): Response
    {
        $this->ensureAccess($request, $document);

        return Inertia::render('documents/show', [
            'document' => $this->present($document->load(['attachments', 'maintenanceVisit.maintenanceService', 'cars', 'things.place']), $request),
        ]);
    }

    public function edit(Request $request, Document $document): Response
    {
        $this->ensureAccess($request, $document);
        $record = $this->present($document->load(['attachments', 'maintenanceVisit.maintenanceService', 'cars', 'things.place']), $request);
        $targets = $this->assignments->targets($request);
        foreach ($record['targets'] as $linked) {
            if (! collect($targets)->contains(fn (array $target) => $target['kind'] === $linked['kind'] && $target['id'] === $linked['id'])) {
                $targets[] = $linked;
            }
        }

        return Inertia::render('documents/add', [
            'document' => $record,
            'maintenanceVisits' => $this->availableVisits($request),
            'targets' => $targets,
        ]);
    }

    public function store(DocumentRequest $request): RedirectResponse
    {
        $data = $request->validated();
        if (empty($data['files'])) {
            throw ValidationException::withMessages(['files' => 'Wybierz co najmniej jeden plik dokumentu.']);
        }
        ActiveHousehold::ensure($request, (int) $data['householdId']);

        $visit = $this->resolveVisit($request, $data);
        $targets = $this->assignments->validateTargets($request, $data['targets'] ?? [], (int) $data['householdId']);
        $writtenPaths = [];
        try {
            $document = DB::transaction(function () use ($request, $data, $visit, $targets, &$writtenPaths): Document {
                $document = Household::query()
                    ->whereIn('id', $request->user()->households()->select('households.id'))
                    ->findOrFail((int) $data['householdId'])
                    ->documents()->create($this->attributes($data, $visit));
                $this->assignments->syncDocument($document, $targets);
                $this->saveFiles($document, $data['files'], $writtenPaths);

                return $document;
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->delete($writtenPaths);
            throw $exception;
        }

        return to_route('documents.show', $document);
    }

    public function update(DocumentRequest $request, Document $document): RedirectResponse
    {
        $this->ensureAccess($request, $document);
        $data = $request->validated();
        ActiveHousehold::ensure($request, (int) $data['householdId']);
        $retainedIds = array_map('intval', $data['retainedAttachmentIds'] ?? []);
        $existing = $document->attachments()->get();
        if (count($retainedIds) !== $existing->whereIn('id', $retainedIds)->count()) {
            throw ValidationException::withMessages(['files' => 'Odśwież stronę i wybierz załączniki ponownie.']);
        }
        if ($retainedIds === [] && empty($data['files'])) {
            throw ValidationException::withMessages(['files' => 'Wybierz co najmniej jeden plik dokumentu.']);
        }
        $visit = $this->resolveVisit($request, $data);
        $targets = $this->assignments->validateTargets($request, $data['targets'] ?? [], (int) $data['householdId'], $document->load(['cars', 'things']));
        $removed = $existing->whereNotIn('id', $retainedIds);
        $writtenPaths = [];
        try {
            DB::transaction(function () use ($request, $document, $data, $visit, $targets, $removed, &$writtenPaths): void {
                $sameHousehold = $document->household_id === (int) $data['householdId'];
                $household = Household::query()->whereIn('id', $request->user()->households()->select('households.id'))
                    ->findOrFail((int) $data['householdId']);
                $document->household()->associate($household);
                $attributes = $this->attributes($data, $visit);
                if (! empty($data['keepVisitSnapshot']) && $document->maintenance_visit_id === null && $visit === null
                    && $sameHousehold) {
                    unset($attributes['visit_service_name'], $attributes['visit_device_name'], $attributes['visit_completed_at']);
                }
                $document->update($attributes);
                $this->assignments->syncDocument($document, $targets);
                $document->attachments()->whereKey($removed->modelKeys())->delete();
                $this->saveFiles($document, $data['files'] ?? [], $writtenPaths);
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->delete($writtenPaths);
            throw $exception;
        }
        Storage::disk('local')->delete($removed->pluck('path')->all());

        return to_route('documents.show', $document);
    }

    public function destroy(Request $request, Document $document): RedirectResponse
    {
        $this->ensureAccess($request, $document);
        $paths = $document->attachments()->pluck('path')->all();
        $document->delete();
        Storage::disk('local')->delete($paths);

        return to_route('documents');
    }

    public function open(Request $request, Document $document, DocumentAttachment $attachment): StreamedResponse
    {
        $this->ensureAttachmentAccess($request, $document, $attachment);

        return Storage::disk('local')->response($attachment->path, $attachment->original_name, [
            'Content-Type' => $attachment->mime_type,
            'X-Content-Type-Options' => 'nosniff',
        ], 'inline');
    }

    public function download(Request $request, Document $document, DocumentAttachment $attachment): StreamedResponse
    {
        $this->ensureAttachmentAccess($request, $document, $attachment);

        return Storage::disk('local')->download($attachment->path, $attachment->original_name, [
            'Content-Type' => $attachment->mime_type,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function ensureAccess(Request $request, Document $document): void
    {
        abort_unless($request->user()->households()->whereKey($document->household_id)->exists(), 404);
        ActiveHousehold::ensure($request, $document->household_id);
    }

    private function ensureAttachmentAccess(Request $request, Document $document, DocumentAttachment $attachment): void
    {
        $this->ensureAccess($request, $document);
        abort_unless($attachment->document_id === $document->id, 404);
    }

    /** @param array<string, mixed> $data */
    private function resolveVisit(DocumentRequest $request, array $data): ?MaintenanceVisit
    {
        if (empty($data['maintenanceVisitId'])) {
            return null;
        }

        $visit = MaintenanceVisit::query()->with('maintenanceService.thing')
            ->whereHas('maintenanceService.thing.place', fn ($query) => $query->where('household_id', $data['householdId']))
            ->find((int) $data['maintenanceVisitId']);

        if (! $visit || ! $request->user()->households()->whereKey($data['householdId'])->exists()) {
            throw ValidationException::withMessages(['maintenanceVisitId' => 'Wybierz wykonany przegląd z tego samego domu.']);
        }

        return $visit;
    }

    /** @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function attributes(array $data, ?MaintenanceVisit $visit): array
    {
        return [
            'name' => $data['name'],
            'category' => $data['category'],
            'issued_at' => $data['issuedAt'] ?? null,
            'expires_at' => $data['expiresAt'] ?? null,
            'notes' => ($data['notes'] ?? null) ?: null,
            'maintenance_visit_id' => $visit?->id,
            'visit_service_name' => $visit ? Str::limit($visit->maintenanceService->name, 150) : null,
            'visit_device_name' => $visit ? Str::limit($visit->maintenanceService->thing->name, 150) : null,
            'visit_completed_at' => $visit?->performed_at,
        ];
    }

    /** @param list<UploadedFile> $files
     * @param  list<string>  $writtenPaths
     */
    private function saveFiles(Document $document, array $files, array &$writtenPaths): void
    {
        foreach ($files as $file) {
            $path = $file->store('documents/'.$document->id, 'local');
            if ($path === false) {
                throw new \RuntimeException('Nie udało się zapisać załącznika.');
            }
            $writtenPaths[] = $path;
            $document->attachments()->create([
                'original_name' => $file->getClientOriginalName(),
                'path' => $path,
                'mime_type' => $file->getMimeType(),
                'size' => $file->getSize(),
            ]);
        }
    }

    /** @return list<array<string, mixed>> */
    private function availableVisits(Request $request): array
    {
        return array_values(MaintenanceVisit::query()->with('maintenanceService.thing.place')
            ->whereHas('maintenanceService.thing.place', fn ($query) => $query->where('household_id', ActiveHousehold::id($request)))
            ->orderByDesc('performed_at')->get()
            ->map(fn (MaintenanceVisit $visit) => [
                'id' => (string) $visit->id,
                'householdId' => $visit->maintenanceService->thing->place->household_id,
                'serviceName' => $visit->maintenanceService->name,
                'deviceName' => $visit->maintenanceService->thing->name,
                'completedAt' => $visit->performed_at->toDateString(),
                'url' => route('maintenance.show', $visit->maintenanceService->thing_id).'#maintenance-visit-'.$visit->id,
            ])->all());
    }

    /** @return array<string, mixed> */
    private function present(Document $document, Request $request): array
    {
        return [
            'id' => $document->id,
            'householdId' => $document->household_id,
            'name' => $document->name,
            'category' => $document->category,
            'issuedAt' => $document->issued_at?->toDateString() ?? '',
            'expiresAt' => $document->expires_at?->toDateString() ?? '',
            'notes' => $document->notes ?? '',
            'createdAt' => $document->created_at?->toIso8601String() ?? '',
            'targets' => $this->assignments->targetsFor($document),
            'maintenanceVisit' => $document->visit_completed_at ? [
                'id' => $document->maintenance_visit_id ? (string) $document->maintenance_visit_id : null,
                'householdId' => $document->household_id,
                'serviceName' => $document->visit_service_name,
                'deviceName' => $document->visit_device_name,
                'completedAt' => $document->visit_completed_at->toDateString(),
                'url' => $document->maintenance_visit_id
                    ? ($document->maintenanceVisit?->maintenanceService?->thing_id
                        ? route('maintenance.show', $document->maintenanceVisit->maintenanceService->thing_id).'#maintenance-visit-'.$document->maintenance_visit_id
                        : null)
                    : null,
            ] : null,
            'attachments' => $document->attachments->map(fn (DocumentAttachment $attachment) => [
                'id' => $attachment->id,
                'name' => $attachment->original_name,
                'size' => $attachment->size,
                'openUrl' => route('documents.attachments.open', [$document, $attachment]),
                'downloadUrl' => route('documents.attachments.download', [$document, $attachment]),
            ])->all(),
        ];
    }
}
