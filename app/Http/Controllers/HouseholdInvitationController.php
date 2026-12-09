<?php

namespace App\Http\Controllers;

use App\Models\Household;
use App\Models\HouseholdInvitation;
use App\Notifications\HouseholdInvitationNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class HouseholdInvitationController extends Controller
{
    public function store(Request $request, Household $household): RedirectResponse
    {
        Gate::authorize('manageMembers', $household);
        $data = $request->validate(['email' => ['required', 'email', 'max:255']]);
        $email = Str::lower(trim($data['email']));

        if ($household->users()->where('users.email', $email)->exists()) {
            throw ValidationException::withMessages(['email' => 'Ta osoba już należy do domu.']);
        }

        $token = Str::random(64);
        DB::transaction(function () use ($request, $household, $email, $token): void {
            $household->invitations()->updateOrCreate(
                ['email' => $email],
                [
                    'token_hash' => hash('sha256', $token),
                    'invited_by' => $request->user()->id,
                    'status' => 'pending',
                    'expires_at' => now()->addDays(7),
                    'accepted_at' => null,
                ],
            );

            Notification::route('mail', $email)->notify(new HouseholdInvitationNotification(
                $household->name,
                $request->user()->name,
                route('invitations.show', $token),
            ));
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Zaproszenie zostało wysłane.']);

        return to_route('households.settings', $household);
    }

    public function show(Request $request, string $token): Response|RedirectResponse
    {
        $invitation = $this->find($token);
        $emailMatches = $request->user() && Str::lower($request->user()->email) === $invitation->email;
        if (! $request->user() || ($emailMatches && ! $request->user()->hasVerifiedEmail())) {
            $request->session()->put('url.intended', route('invitations.show', $token));
        }

        if ($emailMatches && ! $request->user()->hasVerifiedEmail()) {
            return to_route('verification.notice');
        }

        return Inertia::render('auth/invitation', [
            'householdName' => $invitation->household->name,
            'inviterName' => $invitation->inviter?->name,
            'email' => $invitation->email,
            'token' => $token,
            'expiresAt' => $invitation->expires_at->toDateString(),
            'emailMatches' => (bool) $emailMatches,
            'authenticated' => $request->user() !== null,
        ]);
    }

    public function accept(Request $request, string $token): RedirectResponse
    {
        return $this->acceptInvitation($request, fn () => HouseholdInvitation::query()
            ->where('token_hash', hash('sha256', $token))->lockForUpdate()->firstOrFail());
    }

    public function acceptFromList(Request $request, HouseholdInvitation $invitation): RedirectResponse
    {
        return $this->acceptInvitation($request, fn () => HouseholdInvitation::query()
            ->lockForUpdate()->findOrFail($invitation->id));
    }

    private function acceptInvitation(Request $request, callable $findInvitation): RedirectResponse
    {
        abort_unless($request->user()->hasVerifiedEmail(), 403);

        $invitation = DB::transaction(function () use ($request, $findInvitation): HouseholdInvitation {
            $invitation = $findInvitation();
            $this->ensurePending($invitation);

            if (Str::lower($request->user()->email) !== $invitation->email) {
                throw ValidationException::withMessages(['email' => 'Zaloguj się na konto z adresu, na który wysłano zaproszenie.']);
            }
            if ($invitation->household->users()->whereKey($request->user()->id)->exists()) {
                throw ValidationException::withMessages(['email' => 'Należysz już do tego domu.']);
            }

            $invitation->household->users()->attach($request->user(), ['role' => 'member']);
            $invitation->update(['status' => 'accepted', 'accepted_at' => now()]);

            return $invitation;
        });

        $request->session()->put('active_household_id', $invitation->household_id);
        $request->session()->forget('url.intended');

        return to_route('households.index');
    }

    public function decline(Request $request, string $token): RedirectResponse
    {
        return $this->declineInvitation($request, fn () => HouseholdInvitation::query()
            ->where('token_hash', hash('sha256', $token))->lockForUpdate()->firstOrFail());
    }

    public function declineFromList(Request $request, HouseholdInvitation $invitation): RedirectResponse
    {
        return $this->declineInvitation($request, fn () => HouseholdInvitation::query()
            ->lockForUpdate()->findOrFail($invitation->id));
    }

    private function declineInvitation(Request $request, callable $findInvitation): RedirectResponse
    {
        DB::transaction(function () use ($request, $findInvitation): void {
            $invitation = $findInvitation();
            $this->ensurePending($invitation);
            abort_unless(Str::lower($request->user()->email) === $invitation->email, 403);
            $invitation->update(['status' => 'declined']);
        });

        return to_route('households.index');
    }

    public function destroy(Household $household, HouseholdInvitation $invitation): RedirectResponse
    {
        Gate::authorize('manageMembers', $household);
        DB::transaction(function () use ($household, $invitation): void {
            $invitation = HouseholdInvitation::query()->lockForUpdate()->findOrFail($invitation->id);
            abort_unless($invitation->household_id === $household->id && $invitation->status === 'pending', 404);
            $invitation->update(['status' => 'cancelled']);
        });

        return to_route('households.settings', $household);
    }

    private function find(string $token): HouseholdInvitation
    {
        $invitation = HouseholdInvitation::query()->where('token_hash', hash('sha256', $token))
            ->with(['household', 'inviter'])->firstOrFail();
        $this->ensurePending($invitation);

        return $invitation;
    }

    private function ensurePending(HouseholdInvitation $invitation): void
    {
        abort_unless($invitation->status === 'pending' && $invitation->expires_at->isFuture(), 404);
    }
}
