<?php

namespace App\Http\Controllers;

use App\Models\Household;
use App\Models\HouseholdInvitation;
use App\Models\User;
use App\Support\ActiveHousehold;
use App\Support\HouseholdDeletion;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class HouseholdController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $household = DB::transaction(function () use ($request, $validated): Household {
            $household = Household::create($validated);
            $household->users()->attach($request->user(), ['role' => 'owner']);

            return $household;
        });

        $request->session()->put('active_household_id', $household->id);

        return to_route('households.index');
    }

    public function index(Request $request): Response
    {
        $activeId = ActiveHousehold::id($request);
        $households = $request->user()->households()->withCount(['places', 'users'])
            ->orderBy('households.name')->get();

        return Inertia::render('settings/households', [
            'homes' => $households->map(fn (Household $home) => [
                'id' => $home->id,
                'name' => $home->name,
                'role' => $home->getRelationValue('pivot')->getAttribute('role'),
                'placesCount' => $home->places_count,
                'usersCount' => $home->users_count,
                'thingsCount' => $home->places()->withCount('things')->get()->sum('things_count'),
                'active' => $home->id === $activeId,
            ]),
            'invitations' => HouseholdInvitation::query()
                ->where('email', strtolower($request->user()->email))
                ->where('status', 'pending')
                ->where('expires_at', '>', now())
                ->with('household:id,name')
                ->latest()
                ->get()
                ->map(fn (HouseholdInvitation $invitation) => [
                    'id' => $invitation->id,
                    'householdName' => $invitation->household->name,
                    'expiresAt' => $invitation->expires_at->toDateString(),
                ]),
        ]);
    }

    public function activate(Request $request, Household $household): RedirectResponse
    {
        Gate::authorize('view', $household);
        $request->session()->put('active_household_id', $household->id);

        return to_route('households.index');
    }

    public function destroy(Request $request, Household $household): RedirectResponse
    {
        Gate::authorize('delete', $household);
        abort_if($request->user()->households()->count() <= 1, 422, 'Nie można usunąć ostatniego domu.');

        $paths = DB::transaction(fn () => HouseholdDeletion::delete($household));
        Storage::disk('local')->delete($paths);
        if ((int) $request->session()->get('active_household_id') === $household->id) {
            $request->session()->forget('active_household_id');
        }

        return to_route('households.index');
    }

    public function editSettings(Request $request, Household $household): Response
    {
        Gate::authorize('view', $household);

        $household->load('users:id,name,email');
        $isOwner = $request->user()->can('manageMembers', $household);

        return Inertia::render('settings/household', [
            'household' => [
                'id' => $household->id,
                'name' => $household->name,
                'role' => $isOwner ? 'owner' : 'member',
                'canDelete' => $isOwner && $request->user()->households()->count() > 1,
                'users' => $household->users->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->getRelationValue('pivot')->getAttribute('role'),
                ]),
                'invitations' => $isOwner ? $household->invitations()->where('status', 'pending')
                    ->where('expires_at', '>', now())->orderBy('created_at', 'desc')
                    ->get(['id', 'email', 'expires_at'])->map(fn ($invitation) => [
                        'id' => $invitation->id,
                        'email' => $invitation->email,
                        'expiresAt' => $invitation->expires_at->toDateString(),
                    ]) : [],
            ],
        ]);
    }

    public function update(Request $request, Household $household): RedirectResponse
    {
        Gate::authorize('update', $household);

        $household->update($request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]));

        return to_route('households.settings', $household);
    }

    public function transferOwnership(Request $request, Household $household): RedirectResponse
    {
        Gate::authorize('manageMembers', $household);
        $data = $request->validate([
            'user_id' => ['required', 'integer'],
        ]);
        abort_if((int) $data['user_id'] === $request->user()->id, 422);

        DB::transaction(function () use ($request, $household, $data): void {
            Household::query()->whereKey($household->id)->lockForUpdate()->firstOrFail();
            Gate::authorize('manageMembers', $household);
            $household->users()->whereKey($data['user_id'])->wherePivot('role', 'member')->firstOrFail();
            $household->users()->updateExistingPivot($request->user()->id, ['role' => 'member']);
            $household->users()->updateExistingPivot($data['user_id'], ['role' => 'owner']);
        });

        return to_route('households.settings', $household);
    }

    public function removeMember(Request $request, Household $household, User $member): RedirectResponse
    {
        Gate::authorize('manageMembers', $household);
        abort_if($member->id === $request->user()->id, 422);
        DB::transaction(function () use ($household, $member): void {
            Household::query()->whereKey($household->id)->lockForUpdate()->firstOrFail();
            Gate::authorize('manageMembers', $household);
            $household->users()->whereKey($member->id)->wherePivot('role', 'member')->firstOrFail();
            $household->users()->detach($member);
        });

        return to_route('households.settings', $household);
    }

    public function leave(Request $request, Household $household): RedirectResponse
    {
        Gate::authorize('leave', $household);
        $household->users()->detach($request->user());
        if ((int) $request->session()->get('active_household_id') === $household->id) {
            $request->session()->forget('active_household_id');
        }

        return to_route('households.index');
    }
}
