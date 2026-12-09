<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Household;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use App\Support\ActiveHousehold;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ExpenseController extends Controller
{
    private const DEFAULT_CATEGORIES = ['Jedzenie', 'Dom', 'Rachunki', 'Transport', 'Zdrowie', 'Rozrywka', 'Zakupy', 'Inne'];

    private const PAYMENT_METHODS = ['Karta', 'Gotówka', 'Przelew', 'Inne'];

    public function index(Request $request): Response
    {
        $household = $this->currentHousehold($request);

        return Inertia::render('expenses/index', [
            'expenses' => $this->expenses($household),
            'categories' => $this->categories($household),
            'householdId' => $household ? $household->id : 0,
        ]);
    }

    public function categoriesPage(Request $request): Response
    {
        return Inertia::render('expenses/categories', [
            'expenses' => $this->expenses($this->currentHousehold($request)),
        ]);
    }

    public function create(Request $request): Response
    {
        $household = $this->currentHousehold($request);
        $copy = $request->query('copy');
        $copied = ctype_digit((string) $copy) && $household
            ? $household->expenses()->with('category')->find($copy)
            : null;

        return Inertia::render('expenses/add', [
            'expense' => null,
            'copiedExpense' => $copied ? $this->present($copied) : null,
            'categories' => $this->categories($household),
            'householdId' => $household ? $household->id : 0,
        ]);
    }

    public function edit(Request $request, Expense $expense): Response
    {
        $this->ensureAccess($request, $expense);
        $expense->load('category');

        return Inertia::render('expenses/add', [
            'expense' => $this->present($expense),
            'copiedExpense' => null,
            'categories' => $this->categories($expense->household),
            'householdId' => $expense->household_id,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validatedData($request);
        ActiveHousehold::ensure($request, (int) $data['householdId']);
        $household = $request->user()->households()->whereKey($data['householdId'])->firstOrFail();

        DB::transaction(function () use ($household, $data): void {
            $category = $this->category($household, $data['category']);
            $household->expenses()->create($this->attributes($data, $category));
        });

        return to_route('expenses');
    }

    public function update(Request $request, Expense $expense): RedirectResponse
    {
        $this->ensureAccess($request, $expense);
        $data = $this->validatedData($request);
        abort_unless($expense->household_id === (int) $data['householdId'], 403);

        DB::transaction(function () use ($expense, $data): void {
            $category = $this->category($expense->household, $data['category']);
            $expense->update($this->attributes($data, $category));
        });

        return to_route('expenses');
    }

    public function destroy(Request $request, Expense $expense): RedirectResponse
    {
        $this->ensureAccess($request, $expense);
        $expense->delete();

        return to_route('expenses');
    }

    private function currentHousehold(Request $request): ?Household
    {
        return ActiveHousehold::get($request);
    }

    private function ensureAccess(Request $request, Expense $expense): void
    {
        abort_unless($request->user()->households()->whereKey($expense->household_id)->exists(), 404);
        ActiveHousehold::ensure($request, $expense->household_id);
    }

    /** @return array<int, array<string, mixed>> */
    private function expenses(?Household $household): array
    {
        if (! $household) {
            return [];
        }

        return $household->expenses()->with('category')->orderByDesc('date')->orderByDesc('id')->get()
            ->map(fn (Expense $expense) => $this->present($expense))->all();
    }

    /** @return array<int, string> */
    private function categories(?Household $household): array
    {
        if (! $household) {
            return self::DEFAULT_CATEGORIES;
        }

        return array_values(array_unique([
            ...self::DEFAULT_CATEGORIES,
            ...$household->expenseCategories()->orderBy('name')->pluck('name')->all(),
        ]));
    }

    private function category(Household $household, string $name): ExpenseCategory
    {
        foreach ($this->categories($household) as $existingName) {
            if (mb_strtolower($existingName) === mb_strtolower($name)) {
                $name = $existingName;
                break;
            }
        }

        return $household->expenseCategories()->firstOrCreate(['name' => $name]);
    }

    /** @return array<string, mixed> */
    private function present(Expense $expense): array
    {
        return [
            'id' => $expense->id,
            'householdId' => $expense->household_id,
            'name' => $expense->name,
            'amount' => (float) $expense->amount,
            'date' => $expense->date->toDateString(),
            'category' => $expense->category->name,
            'paymentMethod' => $expense->payment_method,
            'notes' => $expense->notes ?? '',
            'createdAt' => $expense->created_at->toIso8601String(),
        ];
    }

    /** @return array<string, mixed> */
    private function validatedData(Request $request): array
    {
        foreach (['name', 'category', 'notes'] as $field) {
            $value = $request->input($field);

            if (is_string($value)) {
                $request->merge([$field => trim($value)]);
            }
        }

        return $request->validate([
            'householdId' => ['required', 'integer'],
            'name' => ['required', 'string', 'max:120'],
            'amount' => ['required', 'numeric', 'min:0.01', 'max:99999999', 'decimal:0,2'],
            'date' => ['required', 'date_format:Y-m-d', 'before_or_equal:'.now('Europe/Warsaw')->toDateString()],
            'category' => ['required', 'string', 'max:50'],
            'paymentMethod' => ['required', Rule::in(self::PAYMENT_METHODS)],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);
    }

    /** @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function attributes(array $data, ExpenseCategory $category): array
    {
        return [
            'expense_category_id' => $category->id,
            'name' => $data['name'],
            'amount' => $data['amount'],
            'date' => $data['date'],
            'payment_method' => $data['paymentMethod'],
            'notes' => $data['notes'] ?? null,
        ];
    }
}
