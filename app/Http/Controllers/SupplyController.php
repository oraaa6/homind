<?php

namespace App\Http\Controllers;

use App\Enums\SupplyCategory;
use App\Models\Purchase;
use App\Models\ShoppingItem;
use App\Models\Supply;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use App\Support\ActiveHousehold;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SupplyController extends Controller
{
    private const UNITS = ['szt.', 'opak.', 'kg', 'g', 'l', 'ml', 'rol.'];

    private const MAX_CENTS = 999999999999;

    public function index(Request $request): Response
    {
        return Inertia::render('supplies/index', $this->pageData($request));
    }

    public function create(Request $request): Response
    {
        $legacyId = $request->query('product');
        $product = null;
        if ($legacyId !== null) {
            abort_unless(ctype_digit((string) $legacyId) && (int) $legacyId > 0, 404);
            $product = $this->presentSupply($this->accessibleSupply($request, (int) $legacyId));
        }

        return Inertia::render('supplies/add', [...$this->pageData($request), 'product' => $product]);
    }

    public function show(Request $request, int $supply): Response
    {
        $product = $this->accessibleSupply($request, $supply);

        return Inertia::render('supplies/show', [
            ...$this->pageData($request),
            'product' => $this->presentSupply($product),
        ]);
    }

    public function edit(Request $request, int $supply): Response
    {
        $product = $this->accessibleSupply($request, $supply);

        return Inertia::render('supplies/add', [
            ...$this->pageData($request),
            'product' => $this->presentSupply($product),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateSupply($request);
        $household = $request->user()->households()->whereKey($data['householdId'])->firstOrFail();
        $normalized = $this->normalizeName($data['name']);
        $this->ensureUniqueSupply($household->id, $normalized, $data['unit']);

        $product = $household->supplies()->create([
            ...$this->supplyAttributes($data),
            'normalized_name' => $normalized,
            'stock_version' => 0,
        ]);

        return to_route('supplies.show', $product);
    }

    public function update(Request $request, int $supply): RedirectResponse
    {
        $data = $this->validateSupply($request);

        DB::transaction(function () use ($request, $supply, $data): void {
            $product = $this->accessibleSupplyQuery($request)->whereKey($supply)->lockForUpdate()->firstOrFail();
            if ($product->household_id !== (int) $data['householdId']) {
                throw ValidationException::withMessages(['householdId' => 'Nie można zmienić domu istniejącego produktu.']);
            }

            $normalized = $this->normalizeName($data['name']);
            $this->ensureUniqueSupply($product->household_id, $normalized, $data['unit'], $product->id);
            if ($product->unit !== $data['unit']) {
                $hasShopping = ShoppingItem::query()->where('household_id', $product->household_id)
                    ->get()
                    ->contains(fn (ShoppingItem $row) => $row->supply_id === $product->id ||
                        (! $row->supply_id && $row->unit === $product->unit && $this->normalizeName($row->name) === $this->normalizeName($product->name)));
                if ($this->cents($product->quantity) > 0 || $hasShopping) {
                    throw ValidationException::withMessages(['unit' => 'Nie można zmienić jednostki przy dodatnim stanie lub powiązanej pozycji zakupowej.']);
                }
            }

            $quantityChanged = $this->cents($product->quantity) !== $this->cents($data['quantity']);
            $product->update([
                ...$this->supplyAttributes($data),
                'normalized_name' => $normalized,
                'stock_version' => $product->stock_version + (int) $quantityChanged,
            ]);
            if ($product->wasChanged('name')) {
                ShoppingItem::query()->where('household_id', $product->household_id)
                    ->where('supply_id', $product->id)->update(['name' => $product->name]);
            }
        }, 3);

        return to_route('supplies.show', $supply);
    }

    public function destroy(Request $request, int $supply): RedirectResponse
    {
        $product = $this->accessibleSupply($request, $supply);
        $householdId = $product->household_id;
        $product->delete();

        return to_route('supplies', ['household' => $householdId]);
    }

    public function adjustQuantity(Request $request, int $supply): RedirectResponse
    {
        $data = $request->validate([
            'quantity' => ['required', 'numeric', 'decimal:0,2', 'between:0,9999999999.99'],
        ]);
        DB::transaction(function () use ($request, $supply, $data): void {
            $product = $this->accessibleSupplyQuery($request)->whereKey($supply)->lockForUpdate()->firstOrFail();
            $next = $this->cents($data['quantity']);
            if ($next !== $this->cents($product->quantity)) {
                $product->update(['quantity' => $this->amount($next), 'stock_version' => $product->stock_version + 1]);
            }
        }, 3);

        return back();
    }

    public function storeShoppingItem(Request $request): RedirectResponse
    {
        $data = $this->validateShoppingItem($request);
        $this->saveShoppingItem($request, $data);

        return back();
    }

    public function storeMissingShoppingItems(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'householdId' => ['required', 'integer', Rule::exists('household_user', 'household_id')->where('user_id', $request->user()->id)],
        ]);
        ActiveHousehold::ensure($request, (int) $data['householdId']);
        DB::transaction(function () use ($data): void {
            $householdId = (int) $data['householdId'];
            $products = Supply::query()->where('household_id', $householdId)->lockForUpdate()->get();
            $shopping = ShoppingItem::query()->where('household_id', $householdId)->lockForUpdate()->get();
            foreach ($products as $product) {
                $deficit = $this->cents($product->minimum_quantity) - $this->cents($product->quantity);
                if ($this->cents($product->minimum_quantity) === 0 || $deficit <= 0) {
                    continue;
                }

                $matching = $shopping->filter(fn (ShoppingItem $row) => $row->supply_id === $product->id ||
                    (! $row->supply_id && $row->unit === $product->unit && $this->normalizeName($row->name) === $this->normalizeName($product->name)));
                $planned = $matching->sum(fn (ShoppingItem $row) => $this->cents($row->quantity));
                $missing = $deficit - $planned;
                if ($missing <= 0) {
                    continue;
                }

                $existing = $matching->first(fn (ShoppingItem $row) => $row->supply_id === $product->id) ?? $matching->first();
                if ($existing) {
                    $existing->update([
                        'supply_id' => $product->id,
                        'name' => $product->name,
                        'quantity' => $this->amount($this->cents($existing->quantity) + $missing),
                    ]);

                    continue;
                }

                ShoppingItem::query()->create([
                    'household_id' => $householdId,
                    'supply_id' => $product->id,
                    'name' => $product->name,
                    'quantity' => $this->amount($missing),
                    'unit' => $product->unit,
                    'purchased' => false,
                ]);
            }
        }, 3);

        return back();
    }

    public function updateShoppingItem(Request $request, int $item): RedirectResponse
    {
        $data = $this->validateShoppingItem($request);
        $this->saveShoppingItem($request, $data, $item);

        return back();
    }

    public function toggleShoppingItem(Request $request, int $item): RedirectResponse
    {
        $entry = $this->accessibleShoppingItem($request, $item);
        $entry->update([
            'purchased' => ! $entry->purchased,
            'purchased_quantity' => $entry->purchased ? null : $entry->quantity,
        ]);

        return back();
    }

    public function destroyShoppingItem(Request $request, int $item): RedirectResponse
    {
        $this->accessibleShoppingItem($request, $item)->delete();

        return back();
    }

    public function storePurchase(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'householdId' => ['required', 'integer', Rule::exists('household_user', 'household_id')->where('user_id', $request->user()->id)],
            'purchasedAt' => ['required', 'date_format:Y-m-d', 'before_or_equal:'.now('Europe/Warsaw')->toDateString()],
            'store' => ['nullable', 'string', 'max:150'],
            'quantities' => ['required', 'array', 'min:1'],
            'quantities.*' => ['required', 'numeric', 'decimal:0,2', 'between:0.01,9999999999.99'],
        ]);
        ActiveHousehold::ensure($request, (int) $data['householdId']);
        foreach (array_keys($data['quantities']) as $itemId) {
            if (! ctype_digit((string) $itemId) || (int) $itemId < 1 || (string) (int) $itemId !== (string) $itemId) {
                throw ValidationException::withMessages(['quantities' => 'Wybierz prawidłowe pozycje zakupów.']);
            }
        }

        DB::transaction(function () use ($request, $data): void {
            $householdId = (int) $data['householdId'];
            $rows = ShoppingItem::query()->where('household_id', $householdId)
                ->whereIn('id', array_keys($data['quantities']))->orderBy('id')->lockForUpdate()->get();
            if ($rows->count() !== count($data['quantities']) || $rows->contains(fn (ShoppingItem $row) => ! $row->purchased)) {
                throw ValidationException::withMessages(['quantities' => 'Lista zakupów zmieniła się. Odśwież stronę i spróbuj ponownie.']);
            }

            $purchase = Purchase::query()->create([
                'household_id' => $householdId,
                'purchased_at' => $data['purchasedAt'],
                'store' => trim($data['store'] ?? '') ?: null,
                'confirmed_by' => $request->user()->id,
                'confirmed_by_name' => $request->user()->name,
            ]);
            $touched = [];
            foreach ($rows as $row) {
                $quantity = $this->cents($data['quantities'][$row->id]);
                $product = $row->supply_id
                    ? Supply::query()->where('household_id', $householdId)->whereKey($row->supply_id)->lockForUpdate()->first()
                    : Supply::query()->where('household_id', $householdId)
                        ->where('normalized_name', $this->normalizeName($row->name))->where('unit', $row->unit)
                        ->lockForUpdate()->first();
                if ($row->supply_id && (! $product || $product->unit !== $row->unit)) {
                    throw ValidationException::withMessages(['quantities' => "Produkt „{$row->name}” nie jest już dostępny w tej jednostce."]);
                }
                if (! $product) {
                    $product = Supply::query()->create([
                        'household_id' => $householdId,
                        'name' => $row->name,
                        'normalized_name' => $this->normalizeName($row->name),
                        'category' => SupplyCategory::Other->value,
                        'quantity' => '0.00',
                        'unit' => $row->unit,
                        'minimum_quantity' => '1.00',
                        'stock_version' => 0,
                    ]);
                }
                $next = $this->cents($product->quantity) + $quantity;
                if ($next > self::MAX_CENTS) {
                    throw ValidationException::withMessages(['quantities' => "Przekroczono maksymalną ilość produktu „{$row->name}”."]);
                }
                $product->update(['quantity' => $this->amount($next), 'stock_version' => $product->stock_version + 1]);
                $line = $purchase->items()->create([
                    'supply_id' => $product->id,
                    'name' => $row->name,
                    'quantity' => $this->amount($quantity),
                    'planned_quantity' => $row->quantity,
                    'unit' => $row->unit,
                ]);
                $touched[$product->id][] = $line;
                $remaining = $this->cents($row->quantity) - $quantity;
                if ($remaining > 0) {
                    $row->update(['supply_id' => $product->id, 'quantity' => $this->amount($remaining), 'purchased' => false, 'purchased_quantity' => null]);
                } else {
                    $row->delete();
                }
            }
            foreach ($touched as $productId => $lines) {
                $version = Supply::query()->whereKey($productId)->firstOrFail()->stock_version;
                foreach ($lines as $line) {
                    $line->update(['stock_version_after' => $version]);
                }
            }
        }, 3);

        return back();
    }

    public function undoPurchase(Request $request, int $purchase): RedirectResponse
    {
        DB::transaction(function () use ($request, $purchase): void {
            $record = Purchase::query()->whereIn('household_id', $this->householdIds($request))
                ->with('items')->whereKey($purchase)->lockForUpdate()->firstOrFail();
            $latest = Purchase::query()->where('household_id', $record->household_id)
                ->whereNull('cancelled_at')->orderByDesc('created_at')->orderByDesc('id')->first();
            if ($record->cancelled_at || $latest?->id !== $record->id) {
                throw ValidationException::withMessages(['purchase' => 'Możesz cofnąć tylko ostatni zatwierdzony zakup w tym domu.']);
            }

            $needed = [];
            $products = [];
            foreach ($record->items as $line) {
                if (! $line->supply_id) {
                    throw ValidationException::withMessages(['purchase' => 'Produkt z tego zakupu został usunięty.']);
                }
                $product = $products[$line->supply_id] ?? Supply::query()->where('household_id', $record->household_id)
                    ->whereKey($line->supply_id)->lockForUpdate()->first();
                if (! $product || $product->unit !== $line->unit || $product->stock_version !== $line->stock_version_after) {
                    throw ValidationException::withMessages(['purchase' => "Nie można cofnąć zakupu „{$line->name}”, ponieważ stan produktu został później zmieniony."]);
                }
                $products[$product->id] = $product;
                $needed[$product->id] = ($needed[$product->id] ?? 0) + $this->cents($line->quantity);
            }
            foreach ($needed as $productId => $quantity) {
                if ($this->cents($products[$productId]->quantity) < $quantity) {
                    throw ValidationException::withMessages(['purchase' => 'Stan produktu jest mniejszy od kupionej ilości.']);
                }
            }

            foreach ($record->items as $line) {
                if ($line->supply_id === null) {
                    throw ValidationException::withMessages(['purchase' => 'Produkt z tego zakupu został usunięty.']);
                }
                $product = $products[$line->supply_id];
                $product->update([
                    'quantity' => $this->amount($this->cents($product->quantity) - $this->cents($line->quantity)),
                    'stock_version' => $product->stock_version + 1,
                ]);
                $quantity = min($this->cents($line->quantity), $this->cents($line->planned_quantity));
                $existing = ShoppingItem::query()->where('household_id', $record->household_id)
                    ->where('unit', $product->unit)->lockForUpdate()->get()
                    ->filter(fn (ShoppingItem $row) => $row->supply_id === $product->id ||
                        (! $row->supply_id && $this->normalizeName($row->name) === $this->normalizeName($product->name)));
                if ($existing->count() > 1) {
                    throw ValidationException::withMessages(['purchase' => "Uporządkuj powtarzające się pozycje „{$line->name}” przed cofnięciem."]);
                }
                if ($existing->isNotEmpty()) {
                    $row = $existing->first();
                    $next = $this->cents($row->quantity) + $quantity;
                    if ($next > self::MAX_CENTS) {
                        throw ValidationException::withMessages(['purchase' => 'Przekroczono maksymalną ilość na liście zakupów.']);
                    }
                    $row->update(['supply_id' => $product->id, 'quantity' => $this->amount($next), 'purchased' => false, 'purchased_quantity' => null]);
                } else {
                    $record->household->shoppingItems()->create([
                        'supply_id' => $product->id,
                        'name' => $product->name,
                        'quantity' => $this->amount($quantity),
                        'unit' => $product->unit,
                        'purchased' => false,
                    ]);
                }
            }
            $record->update(['cancelled_at' => now(), 'cancelled_by' => $request->user()->id, 'cancelled_by_name' => $request->user()->name]);
        }, 3);

        return back();
    }

    /** @return array<string, mixed> */
    private function validateSupply(Request $request): array
    {
        $data = $request->validate([
            'householdId' => ['required', 'integer', Rule::exists('household_user', 'household_id')->where('user_id', $request->user()->id)],
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::enum(SupplyCategory::class)],
            'quantity' => ['required', 'numeric', 'decimal:0,2', 'between:0,9999999999.99'],
            'unit' => ['required', Rule::in(self::UNITS)],
            'minimumQuantity' => ['required', 'numeric', 'decimal:0,2', 'between:0,9999999999.99'],
            'location' => ['nullable', 'string', 'max:150'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        ActiveHousehold::ensure($request, (int) $data['householdId']);

        return $data;
    }

    /** @return array<string, mixed> */
    private function validateShoppingItem(Request $request): array
    {
        $data = $request->validate([
            'householdId' => ['required', 'integer', Rule::exists('household_user', 'household_id')->where('user_id', $request->user()->id)],
            'supplyId' => ['nullable', 'integer'],
            'name' => ['required', 'string', 'max:150'],
            'quantity' => ['required', 'numeric', 'decimal:0,2', 'between:0.01,9999999999.99'],
            'unit' => ['required', Rule::in(self::UNITS)],
        ]);

        ActiveHousehold::ensure($request, (int) $data['householdId']);

        return $data;
    }

    /** @param array<string, mixed> $data */
    private function saveShoppingItem(Request $request, array $data, ?int $itemId = null): void
    {
        DB::transaction(function () use ($request, $data, $itemId): void {
            $householdId = (int) $data['householdId'];
            $edited = $itemId ? $this->accessibleShoppingItem($request, $itemId, true) : null;
            if ($edited && $edited->household_id !== $householdId) {
                throw ValidationException::withMessages(['householdId' => 'Nie można przenieść pozycji zakupów do innego domu.']);
            }
            $product = isset($data['supplyId'])
                ? Supply::query()->where('household_id', $householdId)->whereKey($data['supplyId'])->first()
                : null;
            if (isset($data['supplyId']) && (! $product || $product->unit !== $data['unit'])) {
                throw ValidationException::withMessages(['supplyId' => 'Wybierz produkt z tego samego domu i w wybranej jednostce.']);
            }
            $name = $product !== null ? $product->name : trim($data['name']);
            $candidates = ShoppingItem::query()->where('household_id', $householdId)
                ->where('unit', $data['unit'])->when($edited, fn (Builder $query) => $query->whereKeyNot($edited->id))
                ->lockForUpdate()->get();
            $existing = $candidates->first(fn (ShoppingItem $row) => $product && $row->supply_id === $product->id);
            $manual = $candidates->filter(fn (ShoppingItem $row) => (! $row->supply_id || ! $product)
                && $this->normalizeName($row->name) === $this->normalizeName($name));
            if (! $existing && $manual->count() > 1) {
                throw ValidationException::withMessages(['name' => 'Na liście jest kilka pozycji o tej nazwie i jednostce.']);
            }
            $existing ??= $manual->first();

            if ($edited) {
                if ($existing) {
                    throw ValidationException::withMessages(['name' => 'Ten produkt jest już na liście. Edytuj jego istniejącą pozycję.']);
                }
                $edited->update([
                    'supply_id' => $product !== null ? $product->id : null,
                    'name' => $name,
                    'quantity' => $this->amount($this->cents($data['quantity'])),
                    'unit' => $data['unit'],
                ]);

                return;
            }
            if ($existing) {
                $next = $this->cents($existing->quantity) + $this->cents($data['quantity']);
                if ($next > self::MAX_CENTS) {
                    throw ValidationException::withMessages(['quantity' => 'Przekroczono maksymalną ilość na liście.']);
                }
                $existing->update([
                    'supply_id' => $product !== null ? $product->id : $existing->supply_id,
                    'name' => $name,
                    'quantity' => $this->amount($next),
                    'purchased_quantity' => $existing->purchased && $existing->purchased_quantity === null ? $existing->quantity : $existing->purchased_quantity,
                ]);

                return;
            }
            $request->user()->households()->whereKey($householdId)->firstOrFail()->shoppingItems()->create([
                'supply_id' => $product !== null ? $product->id : null,
                'name' => $name,
                'quantity' => $this->amount($this->cents($data['quantity'])),
                'unit' => $data['unit'],
                'purchased' => false,
            ]);
        }, 3);
    }

    /** @return array<string, mixed> */
    private function pageData(Request $request): array
    {
        $ids = $this->householdIds($request);
        $products = Supply::query()->whereIn('household_id', $ids)->orderBy('name')->get();
        $shopping = ShoppingItem::query()->whereIn('household_id', $ids)->orderBy('id')->get();
        $purchases = Purchase::query()->whereIn('household_id', $ids)->with('items')->orderByDesc('created_at')->orderByDesc('id')->get();
        $history = [];
        foreach ($purchases as $purchase) {
            foreach ($purchase->items as $item) {
                $history[] = [
                    'id' => (string) $item->id,
                    'householdId' => $purchase->household_id,
                    'supplyId' => $item->supply_id ? (string) $item->supply_id : null,
                    'name' => $item->name,
                    'quantity' => (float) $item->quantity,
                    'unit' => $item->unit,
                    'plannedQuantity' => (float) $item->planned_quantity,
                    'stockVersionAfter' => $item->stock_version_after,
                    'purchaseId' => (string) $purchase->id,
                    'store' => $purchase->store,
                    'purchasedAt' => $purchase->purchased_at->toDateString(),
                    'confirmedBy' => $purchase->confirmed_by_name ? ['id' => $purchase->confirmed_by, 'name' => $purchase->confirmed_by_name] : null,
                    'cancelledAt' => $purchase->cancelled_at?->toISOString(),
                    'cancelledBy' => $purchase->cancelled_by_name ? ['id' => $purchase->cancelled_by, 'name' => $purchase->cancelled_by_name] : null,
                    'createdAt' => $purchase->created_at->toISOString(),
                ];
            }
        }

        return [
            'products' => $products->map(fn (Supply $product) => $this->presentSupply($product))->values(),
            'shoppingItems' => $shopping->map(fn (ShoppingItem $item) => [
                'id' => (string) $item->id,
                'householdId' => $item->household_id,
                'supplyId' => $item->supply_id ? (string) $item->supply_id : null,
                'name' => $item->name,
                'quantity' => (float) $item->quantity,
                'unit' => $item->unit,
                'purchased' => $item->purchased,
                'purchasedQuantity' => $item->purchased_quantity === null ? null : (float) $item->purchased_quantity,
                'createdAt' => $item->created_at->toISOString(),
            ])->values(),
            'purchaseHistory' => $history,
        ];
    }

    /** @return array<string, mixed> */
    private function presentSupply(Supply $product): array
    {
        return [
            'id' => (string) $product->id,
            'householdId' => $product->household_id,
            'name' => $product->name,
            'category' => $product->category,
            'quantity' => (float) $product->quantity,
            'unit' => $product->unit,
            'minimumQuantity' => (float) $product->minimum_quantity,
            'location' => $product->location ?? '',
            'notes' => $product->notes ?? '',
            'stockVersion' => $product->stock_version,
            'createdAt' => $product->created_at->toISOString(),
        ];
    }

    /** @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function supplyAttributes(array $data): array
    {
        return [
            'name' => trim($data['name']),
            'category' => $data['category'],
            'quantity' => $this->amount($this->cents($data['quantity'])),
            'unit' => $data['unit'],
            'minimum_quantity' => $this->amount($this->cents($data['minimumQuantity'])),
            'location' => trim($data['location'] ?? '') ?: null,
            'notes' => trim($data['notes'] ?? '') ?: null,
        ];
    }

    private function ensureUniqueSupply(int $householdId, string $name, string $unit, ?int $except = null): void
    {
        if (Supply::query()->where('household_id', $householdId)->where('normalized_name', $name)
            ->where('unit', $unit)->when($except, fn (Builder $query) => $query->whereKeyNot($except))->exists()) {
            throw ValidationException::withMessages(['name' => 'Produkt o tej nazwie i jednostce już istnieje w zapasach.']);
        }
    }

    private function accessibleSupply(Request $request, int $id): Supply
    {
        return $this->accessibleSupplyQuery($request)->whereKey($id)->firstOrFail();
    }

    /** @return Builder<Supply> */
    private function accessibleSupplyQuery(Request $request): Builder
    {
        return Supply::query()->whereIn('household_id', $this->householdIds($request));
    }

    private function accessibleShoppingItem(Request $request, int $id, bool $lock = false): ShoppingItem
    {
        $query = ShoppingItem::query()->whereIn('household_id', $this->householdIds($request));

        return ($lock ? $query->lockForUpdate() : $query)->whereKey($id)->firstOrFail();
    }

    /** @return list<int> */
    private function householdIds(Request $request): array
    {
        return array_filter([ActiveHousehold::id($request)]);
    }

    private function normalizeName(string $name): string
    {
        return mb_strtolower(preg_replace('/\s+/u', ' ', trim($name)));
    }

    private function cents(string|int|float $quantity): int
    {
        return (int) round((float) $quantity * 100);
    }

    private function amount(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }
}
