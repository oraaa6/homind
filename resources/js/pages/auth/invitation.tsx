import { HomeOutlined } from '@ant-design/icons';
import { Head, router, usePage } from '@inertiajs/react';
import { Alert } from 'antd';
import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import AppModal from '@/components/app-modal';
import Button from '@/components/Button';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth/auth-layout';
import { login, logout, register } from '@/routes';
import { accept, decline, show } from '@/routes/invitations';

type Props = {
    householdName: string;
    inviterName: string | null;
    email: string;
    token: string;
    expiresAt: string;
    emailMatches: boolean;
    authenticated: boolean;
};

export default function Invitation({
    householdName,
    inviterName,
    email,
    token,
    expiresAt,
    emailMatches,
    authenticated,
}: Props) {
    const { errors } = usePage().props;

    if (!authenticated) {
        return (
            <>
                <Head title="Zaproszenie do domu" />
                <h1 className="heading-3 mb-3">Masz zaproszenie do domu</h1>
                <p className="body-medium mb-6">
                    {inviterName
                        ? `${inviterName} zaprasza Cię`
                        : 'Zaproszono Cię'}{' '}
                    do domu „{householdName}”. Zaproszenie jest ważne do{' '}
                    {expiresAt}.
                </p>
                <p className="mb-6 text-sm text-(--button-text)">
                    Zaloguj się lub utwórz konto na adres {email}, aby
                    odpowiedzieć na zaproszenie.
                </p>
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="primary"
                        size="small"
                        onClick={() => router.visit(login().url)}
                    >
                        Zaloguj się
                    </Button>
                    <Button
                        type="secondary"
                        size="small"
                        onClick={() => router.visit(register().url)}
                    >
                        Utwórz konto
                    </Button>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Zaproszenie do domu" />
            <AppModal
                title="Zaproszenie do domu"
                open
                closable={false}
                mask={{ closable: false }}
                keyboard={false}
                footer={null}
                width={560}
            >
                <div className="flex flex-col gap-5">
                    <span className="flex size-12 items-center justify-center rounded-xl bg-surface-muted text-primary">
                        <HomeOutlined className="text-xl" aria-hidden="true" />
                    </span>
                    <p className="text-sm text-(--button-text) sm:text-base">
                        {inviterName
                            ? `${inviterName} zaprasza Cię`
                            : 'Zaproszono Cię'}{' '}
                        do domu „{householdName}”. Zaproszenie jest ważne do{' '}
                        {expiresAt}.
                    </p>
                    {!emailMatches && (
                        <Alert
                            type="warning"
                            showIcon
                            title={`Zaloguj się na konto ${email}, aby przyjąć zaproszenie.`}
                        />
                    )}
                    {errors.email && (
                        <Alert type="error" showIcon title={errors.email} />
                    )}
                    <div className="flex flex-wrap gap-2">
                        {emailMatches ? (
                            <>
                                <Button
                                    type="primary"
                                    size="small"
                                    onClick={() =>
                                        router.post(accept(token).url)
                                    }
                                >
                                    Dołącz do domu
                                </Button>
                                <Button
                                    type="secondary"
                                    size="small"
                                    onClick={() =>
                                        router.post(decline(token).url)
                                    }
                                >
                                    Odrzuć zaproszenie
                                </Button>
                            </>
                        ) : (
                            <Button
                                type="secondary"
                                size="small"
                                onClick={() =>
                                    router.post(
                                        logout().url,
                                        {},
                                        {
                                            onSuccess: () =>
                                                router.visit(show(token).url),
                                        },
                                    )
                                }
                            >
                                Wyloguj się
                            </Button>
                        )}
                    </div>
                </div>
            </AppModal>
        </>
    );
}

Invitation.layout = (page: ReactNode) =>
    isValidElement<Props>(page) && !page.props.authenticated ? (
        <AuthLayout>{page}</AuthLayout>
    ) : (
        <AppLayout>{page}</AppLayout>
    );
