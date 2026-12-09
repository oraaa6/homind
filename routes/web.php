<?php

use App\Http\Controllers\CarController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\DocumentTargetController;
use App\Http\Controllers\EmailVerificationController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\HouseholdController;
use App\Http\Controllers\MaintenanceController;
use App\Http\Controllers\PlaceController;
use App\Http\Controllers\RoutineController;
use App\Http\Controllers\StatisticsController;
use App\Http\Controllers\SupplyController;
use App\Http\Controllers\ThingController;
use App\Http\Controllers\ToDoController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::get('email/verify/{id}/{hash}', EmailVerificationController::class)
    ->middleware(['signed', 'throttle:verification'])
    ->whereNumber('id')
    ->name('verification.verify');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
    Route::get('statistics', [StatisticsController::class, 'index'])->name('statistics');

    Route::post('households', [HouseholdController::class, 'store'])->name('households.store');
    Route::post('categories', [CategoryController::class, 'store'])->name('categories.store');

    Route::get('to-do', [ToDoController::class, 'index'])->name('to-do');
    Route::get('expenses', [ExpenseController::class, 'index'])->name('expenses');
    Route::get('expenses/categories', [ExpenseController::class, 'categoriesPage'])->name('expenses.categories');
    Route::get('expenses/add', [ExpenseController::class, 'create'])->name('expenses.add');
    Route::post('expenses', [ExpenseController::class, 'store'])->name('expenses.store');
    Route::get('expenses/{expense}/edit', [ExpenseController::class, 'edit'])->whereNumber('expense')->name('expenses.edit');
    Route::put('expenses/{expense}', [ExpenseController::class, 'update'])->whereNumber('expense')->name('expenses.update');
    Route::delete('expenses/{expense}', [ExpenseController::class, 'destroy'])->whereNumber('expense')->name('expenses.destroy');
    Route::get('cars', [CarController::class, 'index'])->name('cars');
    Route::get('cars/add', [CarController::class, 'create'])->name('cars.add');
    Route::post('cars', [CarController::class, 'store'])->name('cars.store');
    Route::get('cars/{car}/edit', [CarController::class, 'edit'])->whereNumber('car')->name('cars.edit');
    Route::get('cars/{car}', [CarController::class, 'show'])->whereNumber('car')->name('cars.show');
    Route::put('cars/{car}', [CarController::class, 'update'])->whereNumber('car')->name('cars.update');
    Route::delete('cars/{car}', [CarController::class, 'destroy'])->whereNumber('car')->name('cars.destroy');
    Route::patch('cars/{car}/mileage', [CarController::class, 'updateMileage'])->whereNumber('car')->name('cars.mileage.update');
    Route::post('cars/{car}/deadlines', [CarController::class, 'storeDeadline'])->whereNumber('car')->name('cars.deadlines.store');
    Route::put('cars/{car}/deadlines/{deadline}', [CarController::class, 'updateDeadline'])->whereNumber(['car', 'deadline'])->name('cars.deadlines.update');
    Route::delete('cars/{car}/deadlines/{deadline}', [CarController::class, 'destroyDeadline'])->whereNumber(['car', 'deadline'])->name('cars.deadlines.destroy');
    Route::post('cars/{car}/deadlines/{deadline}/complete', [CarController::class, 'completeDeadline'])->whereNumber(['car', 'deadline'])->name('cars.deadlines.complete');
    Route::post('cars/{car}/history', [CarController::class, 'storeHistory'])->whereNumber('car')->name('cars.history.store');
    Route::put('cars/{car}/history/{entry}', [CarController::class, 'updateHistory'])->whereNumber(['car', 'entry'])->name('cars.history.update');
    Route::delete('cars/{car}/history/{entry}', [CarController::class, 'destroyHistory'])->whereNumber(['car', 'entry'])->name('cars.history.destroy');
    Route::get('documents', [DocumentController::class, 'index'])->name('documents');
    Route::get('documents/add', [DocumentController::class, 'create'])->name('documents.add');
    Route::post('documents', [DocumentController::class, 'store'])->name('documents.store');
    Route::put('documents/targets/{kind}/{target}', [DocumentTargetController::class, 'update'])->whereIn('kind', ['car', 'thing'])->whereNumber('target')->name('documents.targets.update');
    Route::get('documents/{document}/edit', [DocumentController::class, 'edit'])->whereNumber('document')->name('documents.edit');
    Route::get('documents/{document}', [DocumentController::class, 'show'])->whereNumber('document')->name('documents.show');
    Route::put('documents/{document}', [DocumentController::class, 'update'])->whereNumber('document')->name('documents.update');
    Route::delete('documents/{document}', [DocumentController::class, 'destroy'])->whereNumber('document')->name('documents.destroy');
    Route::get('documents/{document}/attachments/{attachment}/open', [DocumentController::class, 'open'])->whereNumber(['document', 'attachment'])->name('documents.attachments.open');
    Route::get('documents/{document}/attachments/{attachment}/download', [DocumentController::class, 'download'])->whereNumber(['document', 'attachment'])->name('documents.attachments.download');
    Route::get('supplies', [SupplyController::class, 'index'])->name('supplies');
    Route::get('supplies/add', [SupplyController::class, 'create'])->name('supplies.add');
    Route::post('supplies', [SupplyController::class, 'store'])->name('supplies.store');
    Route::get('supplies/{supply}/edit', [SupplyController::class, 'edit'])->whereNumber('supply')->name('supplies.edit');
    Route::get('supplies/{supply}', [SupplyController::class, 'show'])->whereNumber('supply')->name('supplies.show');
    Route::put('supplies/{supply}', [SupplyController::class, 'update'])->whereNumber('supply')->name('supplies.update');
    Route::delete('supplies/{supply}', [SupplyController::class, 'destroy'])->whereNumber('supply')->name('supplies.destroy');
    Route::patch('supplies/{supply}/quantity', [SupplyController::class, 'adjustQuantity'])->whereNumber('supply')->name('supplies.quantity.update');
    Route::post('shopping-items', [SupplyController::class, 'storeShoppingItem'])->name('shopping-items.store');
    Route::post('shopping-items/missing', [SupplyController::class, 'storeMissingShoppingItems'])->name('shopping-items.missing.store');
    Route::put('shopping-items/{item}', [SupplyController::class, 'updateShoppingItem'])->whereNumber('item')->name('shopping-items.update');
    Route::patch('shopping-items/{item}/purchased', [SupplyController::class, 'toggleShoppingItem'])->whereNumber('item')->name('shopping-items.purchased.update');
    Route::delete('shopping-items/{item}', [SupplyController::class, 'destroyShoppingItem'])->whereNumber('item')->name('shopping-items.destroy');
    Route::post('purchases', [SupplyController::class, 'storePurchase'])->name('purchases.store');
    Route::patch('purchases/{purchase}/undo', [SupplyController::class, 'undoPurchase'])->whereNumber('purchase')->name('purchases.undo');
    Route::get('routines', [RoutineController::class, 'index'])->name('routines');
    Route::get('routines/add', [RoutineController::class, 'create'])->name('routines.add');
    Route::post('routines', [RoutineController::class, 'store'])->name('routines.store');
    Route::get('routines/{routine}/edit', [RoutineController::class, 'edit'])->whereNumber('routine')->name('routines.edit')
        ->missing(fn (Request $request) => app(RoutineController::class)->missing($request));
    Route::get('routines/{routine}', [RoutineController::class, 'show'])->whereNumber('routine')->name('routines.show')
        ->missing(fn (Request $request) => app(RoutineController::class)->missing($request));
    Route::put('routines/{routine}', [RoutineController::class, 'update'])->whereNumber('routine')->name('routines.update');
    Route::delete('routines/{routine}', [RoutineController::class, 'destroy'])->whereNumber('routine')->name('routines.destroy');
    Route::patch('routines/{routine}/state', [RoutineController::class, 'updateState'])->whereNumber('routine')->name('routines.state.update');
    Route::post('routines/{routine}/actions', [RoutineController::class, 'storeAction'])->whereNumber('routine')->name('routines.actions.store');
    Route::patch('routines/{routine}/actions/{entry}/undo', [RoutineController::class, 'undoAction'])->whereNumber(['routine', 'entry'])->name('routines.actions.undo');

    Route::get('maintenance', [MaintenanceController::class, 'index'])->name('maintenance');
    Route::get('maintenance/add', [MaintenanceController::class, 'create'])->name('maintenance.add');
    Route::get('maintenance/{thing}', [MaintenanceController::class, 'show'])->whereNumber('thing')->name('maintenance.show');
    Route::post('maintenance/services', [MaintenanceController::class, 'store'])->name('maintenance.services.store');
    Route::put('maintenance/services/{service}', [MaintenanceController::class, 'update'])->whereNumber('service')->name('maintenance.services.update');
    Route::delete('maintenance/services/{service}', [MaintenanceController::class, 'destroy'])->whereNumber('service')->name('maintenance.services.destroy');
    Route::post('maintenance/services/{service}/visits', [MaintenanceController::class, 'storeVisit'])->whereNumber('service')->name('maintenance.services.visits.store');

    Route::get('things', [ThingController::class, 'index'])->name('things');
    Route::get('things/add', [ThingController::class, 'create'])->name('things.add');
    Route::post('things', [ThingController::class, 'store'])->name('things.store');
    Route::patch('things/{element}/location', [ThingController::class, 'updateLocation'])->name('things.location.update');
    Route::patch('things/{element}/quantity', [ThingController::class, 'updateQuantity'])->name('things.quantity.update');
    Route::delete('things/{element}', [ThingController::class, 'destroy'])->name('things.destroy');
    Route::get('things/{element}', [ThingController::class, 'show'])->name('things.show');

    Route::get('places', [PlaceController::class, 'index'])->name('places');
    Route::get('places/add', [PlaceController::class, 'create'])->name('places.add');
    Route::post('places', [PlaceController::class, 'store'])->name('places.store');
    Route::patch('places/{element}/identifier', [PlaceController::class, 'regenerateIdentifier'])->name('places.identifier.regenerate');
    Route::put('places/{element}', [PlaceController::class, 'update'])->name('places.update');
    Route::get('places/{element}/qr/{identifier}', [PlaceController::class, 'openQr'])->name('places.qr');
    Route::get('places/{element}', [PlaceController::class, 'show'])->name('places.show');
    Route::delete('places/{element}', [PlaceController::class, 'destroy'])->name('places.destroy');
});

require __DIR__.'/settings.php';
