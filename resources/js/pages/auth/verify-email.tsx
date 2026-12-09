import { Head, router, useForm } from '@inertiajs/react';
import { Alert } from 'antd';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Button from '@/components/Button';
import TextLink from '@/components/text-link';
import AuthLayout from '@/layouts/auth/auth-layout';
import { login, logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({
    status,
    email,
    resendAfter,
    verified = false,
    canLogin = false,
}: {
    status?: string;
    email: string;
    resendAfter: number;
    verified?: boolean;
    canLogin?: boolean;
}) {
    const form = useForm({});
    const [nextSendAt, setNextSendAt] = useState(
        () => Date.now() + resendAfter * 1000,
    );
    const [remaining, setRemaining] = useState(resendAfter);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setRemaining(
                Math.max(0, Math.ceil((nextSendAt - Date.now()) / 1000)),
            );
        }, 1000);

        return () => window.clearInterval(timer);
    }, [nextSendAt]);

    const resend = () => {
        form.post(send().url, {
            onSuccess: () => {
                setNextSendAt(Date.now() + 120_000);
                setRemaining(120);
            },
        });
    };

    if (verified) {
        return (
            <>
                <Head title="Adres e-mail potwierdzony" />
                <h1 className="heading-3 mb-6">Adres potwierdzony</h1>
                <p className="body-medium mb-10">
                    Adres <strong>{email}</strong> został potwierdzony. Wróć do
                    okna, w którym zakładałaś konto, aby kontynuować.
                </p>
                {canLogin && (
                    <Button
                        type="primary"
                        size="small"
                        onClick={() => router.visit(login().url)}
                    >
                        Zaloguj się
                    </Button>
                )}
            </>
        );
    }

    return (
        <>
            <Head title="Potwierdź adres e-mail" />

            <h1 className="heading-3 mb-6">Sprawdź pocztę</h1>
            <p className="body-medium mb-10">
                Wysłaliśmy link potwierdzający na <strong>{email}</strong>.
                Kliknij go, aby dokończyć rejestrację. Jeśli otworzysz mail w
                innym oknie, wróć tutaj i odśwież stronę.
            </p>

            <div className="flex flex-col items-start gap-8">
                {status === 'verification-link-sent' && (
                    <Alert
                        type="success"
                        showIcon
                        title="Wysłaliśmy nowy link weryfikacyjny."
                        className="w-full"
                    />
                )}

                <Button
                    type="primary"
                    size="small"
                    disabled={remaining > 0}
                    loading={form.processing}
                    onClick={resend}
                >
                    {remaining > 0
                        ? `Wyślij ponownie za ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
                        : 'Wyślij link ponownie'}
                </Button>
            </div>

            <p className="mt-10 text-sm text-(--button-text)">
                To nie Twój adres? <TextLink href={logout()}>Wyloguj się</TextLink>
            </p>
        </>
    );
}

VerifyEmail.layout = (page: ReactNode) => <AuthLayout wide>{page}</AuthLayout>;
