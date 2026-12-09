<?php

use App\Http\Controllers\HouseholdController;
use App\Http\Controllers\HouseholdInvitationController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::redirect('settings', '/settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('settings/profile', [ProfileController::class, 'update'])->name('profile.update');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('settings/security', [SecurityController::class, 'edit'])
        ->middleware(RequirePassword::class)
        ->name('security.edit');

    Route::put('settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');

    Route::inertia('settings/appearance', 'settings/appearance')->name('appearance.edit');

    Route::get('settings/households', [HouseholdController::class, 'index'])->name('households.index');
    Route::post('settings/households/invitations/{invitation}/accept', [HouseholdInvitationController::class, 'acceptFromList'])
        ->name('households.received-invitations.accept');
    Route::post('settings/households/invitations/{invitation}/decline', [HouseholdInvitationController::class, 'declineFromList'])
        ->name('households.received-invitations.decline');
    Route::post('settings/households/{household}/activate', [HouseholdController::class, 'activate'])->name('households.activate');
    Route::delete('settings/households/{household}', [HouseholdController::class, 'destroy'])->name('households.destroy');

    Route::get('settings/households/{household}', [HouseholdController::class, 'editSettings'])
        ->name('households.settings');
    Route::patch('settings/households/{household}', [HouseholdController::class, 'update'])
        ->name('households.update');
    Route::post('settings/households/{household}/invitations', [HouseholdInvitationController::class, 'store'])
        ->middleware('throttle:5,1')->name('households.invitations.store');
    Route::delete('settings/households/{household}/invitations/{invitation}', [HouseholdInvitationController::class, 'destroy'])
        ->name('households.invitations.destroy');
    Route::post('settings/households/{household}/transfer-ownership', [HouseholdController::class, 'transferOwnership'])
        ->name('households.transfer-ownership');
    Route::delete('settings/households/{household}/members/{member}', [HouseholdController::class, 'removeMember'])
        ->name('households.members.destroy');
    Route::post('settings/households/{household}/leave', [HouseholdController::class, 'leave'])
        ->name('households.leave');
});

Route::get('invitations/{token}', [HouseholdInvitationController::class, 'show'])->name('invitations.show');
Route::middleware('auth')->group(function () {
    Route::post('invitations/{token}/accept', [HouseholdInvitationController::class, 'accept'])
        ->middleware('verified')->name('invitations.accept');
    Route::post('invitations/{token}/decline', [HouseholdInvitationController::class, 'decline'])->name('invitations.decline');
});
