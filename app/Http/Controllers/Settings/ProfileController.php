<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Models\Household;
use App\Support\HouseholdDeletion;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            'ownedHouseholds' => $request->user()->households()->wherePivot('role', 'owner')
                ->withCount('users')->orderBy('households.name')->get(['households.id', 'households.name'])
                ->map(fn (Household $household) => [
                    'id' => $household->id,
                    'name' => $household->name,
                    'usersCount' => $household->users_count,
                ]),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Profil został zaktualizowany.']);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();

        $paths = DB::transaction(function () use ($user): array {
            $ownedHouseholds = $user->households()->wherePivot('role', 'owner')->withCount('users')->get();
            if ($ownedHouseholds->contains(fn (Household $household) => $household->users_count > 1)) {
                throw ValidationException::withMessages([
                    'ownership' => 'Przed usunięciem konta przekaż własność domów, w których są inni domownicy.',
                ]);
            }

            $paths = [];
            foreach ($ownedHouseholds as $household) {
                array_push($paths, ...HouseholdDeletion::delete($household));
            }

            $user->delete();

            return $paths;
        });

        Storage::disk('local')->delete($paths);
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
