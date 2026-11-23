<?php

use App\Models\Household;
use App\Models\Purchase;
use App\Models\Supply;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->withoutVite();
    $this->user = User::factory()->create();
    $this->household = Household::factory()->create();
    $this->household->users()->attach($this->user);
    $this->actingAs($this->user);
});

function supplyData(int $householdId, array $overrides = []): array
{
    return [...[
        'householdId' => $householdId,
        'name' => 'Mleko',
        'category' => 'food',
        'quantity' => 1,
        'unit' => 'opak.',
        'minimumQuantity' => 2,
        'location' => '',
        'notes' => '',
    ], ...$overrides];
}

function testSupply(Household $household): Supply
{
    return $household->supplies()->create([
        'name' => 'Mleko',
        'normalized_name' => 'mleko',
        'category' => 'food',
        'quantity' => '1.00',
        'unit' => 'opak.',
        'minimum_quantity' => '2.00',
        'stock_version' => 0,
    ]);
}

test('supplies are scoped to the member households', function () {
    testSupply($this->household);
    $other = Household::factory()->create();
    $foreign = testSupply($other);

    $this->get(route('supplies'))->assertInertia(fn (Assert $page) => $page
        ->has('products', 1)->has('shoppingItems', 0)->has('purchaseHistory', 0));
    $this->get(route('supplies.show', $foreign))->assertNotFound();
    $this->post(route('supplies.store'), supplyData($other->id))->assertSessionHasErrors('householdId');
});

test('renaming a product updates linked shopping rows but keeps purchase snapshots', function () {
    $product = testSupply($this->household);
    $shopping = $this->household->shoppingItems()->create([
        'supply_id' => $product->id, 'name' => 'Mleko', 'quantity' => '2.00', 'unit' => 'opak.',
    ]);
    $purchase = $this->household->purchases()->create([
        'purchased_at' => now('Europe/Warsaw')->toDateString(),
        'confirmed_by' => $this->user->id,
        'confirmed_by_name' => $this->user->name,
    ]);
    $line = $purchase->items()->create([
        'supply_id' => $product->id, 'name' => 'Mleko', 'quantity' => '1.00',
        'planned_quantity' => '1.00', 'unit' => 'opak.', 'stock_version_after' => 0,
    ]);

    $this->put(route('supplies.update', $product), supplyData($this->household->id, [
        'name' => 'Mleko owsiane',
    ]))->assertSessionHasNoErrors();

    expect($shopping->fresh()->name)->toBe('Mleko owsiane')
        ->and($line->fresh()->name)->toBe('Mleko');
});

test('partial purchase updates stock, leaves the remainder and records the author', function () {
    $product = testSupply($this->household);
    $shopping = $this->household->shoppingItems()->create([
        'supply_id' => $product->id, 'name' => 'Mleko', 'quantity' => '3.00',
        'unit' => 'opak.', 'purchased' => true, 'purchased_quantity' => '2.00',
    ]);

    $this->post(route('purchases.store'), [
        'householdId' => $this->household->id,
        'purchasedAt' => now('Europe/Warsaw')->toDateString(),
        'store' => 'Sklep',
        'quantities' => [$shopping->id => 2],
    ])->assertSessionHasNoErrors();

    $purchase = Purchase::query()->sole();
    expect($product->fresh()->quantity)->toBe('3.00')
        ->and($product->fresh()->stock_version)->toBe(1)
        ->and($shopping->fresh()->quantity)->toBe('1.00')
        ->and($shopping->fresh()->purchased)->toBeFalse()
        ->and($purchase->confirmed_by_name)->toBe($this->user->name)
        ->and($purchase->items()->sole()->name)->toBe('Mleko');
});

test('undo is blocked after a later stock change', function () {
    $product = testSupply($this->household);
    $shopping = $this->household->shoppingItems()->create([
        'supply_id' => $product->id, 'name' => 'Mleko', 'quantity' => '2.00',
        'unit' => 'opak.', 'purchased' => true,
    ]);
    $this->post(route('purchases.store'), [
        'householdId' => $this->household->id,
        'purchasedAt' => now('Europe/Warsaw')->toDateString(),
        'quantities' => [$shopping->id => 2],
    ])->assertSessionHasNoErrors();
    $purchase = Purchase::query()->sole();

    $this->patch(route('supplies.quantity.update', $product), ['quantity' => 2.5])->assertSessionHasNoErrors();
    $this->patch(route('purchases.undo', $purchase))->assertSessionHasErrors('purchase');
    expect($purchase->fresh()->cancelled_at)->toBeNull();
});

test('quantity can be set precisely without changing other product fields', function () {
    $product = testSupply($this->household);

    $this->patch(route('supplies.quantity.update', $product), ['quantity' => 0.25])
        ->assertSessionHasNoErrors();

    expect($product->fresh()->quantity)->toBe('0.25')
        ->and($product->fresh()->stock_version)->toBe(1)
        ->and($product->fresh()->name)->toBe('Mleko');

    $this->patch(route('supplies.quantity.update', $product), ['quantity' => -1])
        ->assertSessionHasErrors('quantity');
    expect($product->fresh()->quantity)->toBe('0.25');
});

test('adding shortages includes only the amount not already planned', function () {
    $product = testSupply($this->household);
    $product->update(['quantity' => '0.30', 'minimum_quantity' => '0.50', 'unit' => 'kg']);
    $shopping = $this->household->shoppingItems()->create([
        'name' => ' MLEKO ', 'quantity' => '0.10', 'unit' => 'kg',
    ]);

    $this->post(route('shopping-items.missing.store'), ['householdId' => $this->household->id])
        ->assertSessionHasNoErrors();

    expect($shopping->fresh()->quantity)->toBe('0.20')
        ->and($shopping->fresh()->supply_id)->toBe($product->id);

    $this->post(route('shopping-items.missing.store'), ['householdId' => $this->household->id])
        ->assertSessionHasNoErrors();

    expect($this->household->shoppingItems()->count())->toBe(1)
        ->and($shopping->fresh()->quantity)->toBe('0.20');
});

test('adding shortages skips products without a positive minimum', function () {
    $product = testSupply($this->household);
    $product->update(['quantity' => '0.00', 'minimum_quantity' => '0.00']);

    $this->post(route('shopping-items.missing.store'), ['householdId' => $this->household->id])
        ->assertSessionHasNoErrors();

    expect($this->household->shoppingItems()->count())->toBe(0);
});

test('deleting a product keeps shopping rows and purchase history snapshots', function () {
    $product = testSupply($this->household);
    $shopping = $this->household->shoppingItems()->create([
        'supply_id' => $product->id, 'name' => 'Mleko', 'quantity' => '2.00', 'unit' => 'opak.',
    ]);
    $purchase = $this->household->purchases()->create([
        'purchased_at' => now('Europe/Warsaw')->toDateString(),
    ]);
    $line = $purchase->items()->create([
        'supply_id' => $product->id, 'name' => 'Mleko', 'quantity' => '1.00',
        'planned_quantity' => '1.00', 'unit' => 'opak.', 'stock_version_after' => 0,
    ]);

    $this->delete(route('supplies.destroy', $product))->assertRedirect();

    expect(Supply::query()->count())->toBe(0)
        ->and($shopping->fresh()->supply_id)->toBeNull()
        ->and($line->fresh()->supply_id)->toBeNull()
        ->and($line->fresh()->name)->toBe('Mleko');
});
