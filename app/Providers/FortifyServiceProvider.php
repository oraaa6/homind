<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Notifications\Events\NotificationSent;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();

        VerifyEmail::toMailUsing(fn (User $user, string $url) => (new MailMessage)
            ->subject('Potwierdź adres e-mail w Homind')
            ->view(['html' => 'emails.action', 'text' => 'emails.action-text'], [
                'eyebrow' => 'WITAJ W HOMIND',
                'title' => 'Potwierdź adres e-mail',
                'intro' => 'Cześć '.$user->name.'! Potwierdź swój adres e-mail, aby dokończyć zakładanie konta i zacząć porządkować swój dom.',
                'actionLabel' => 'Potwierdź adres e-mail',
                'actionUrl' => $url,
                'note' => 'Jeśli nie zakładałaś konta w Homind, możesz zignorować tę wiadomość.',
            ]));

        Event::listen(NotificationSent::class, function (NotificationSent $event): void {
            if ($event->notification instanceof VerifyEmail && $event->notifiable instanceof User && $event->channel === 'mail') {
                RateLimiter::hit('verification-email:'.$event->notifiable->id, 120);
            }
        });
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::createUsersUsing(CreateNewUser::class);
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'csrfToken' => $request->session()->token(),
            'email' => $request->old('email'),
            'status' => $request->session()->get('status'),
            'sessionExpired' => $request->boolean('session_expired'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth/verify-email', [
            'status' => $request->session()->get('status'),
            'email' => $request->user()->email,
            'resendAfter' => RateLimiter::availableIn('verification-email:'.$request->user()->id),
        ]));

        Fortify::registerView(fn () => Inertia::render('auth/register', [
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::confirmPasswordView(fn () => Inertia::render('auth/confirm-password'));
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {

        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input(Fortify::username())).'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });

        RateLimiter::for('verification', function (Request $request) {
            if ($request->routeIs('verification.verify')) {
                return Limit::perMinute(6)->by($request->ip());
            }

            $key = 'verification-email:'.$request->user()->id;

            if ($request->routeIs('verification.send') && RateLimiter::tooManyAttempts($key, 1)) {
                $remaining = RateLimiter::availableIn($key);

                return response('Poczekaj przed ponownym wysłaniem linku.', 429)
                    ->header('Retry-After', $remaining);
            }

            return Limit::perMinute(6)->by($request->user()->id);
        });

    }
}
