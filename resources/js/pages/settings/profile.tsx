import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Alert, Form, Input } from 'antd';
import Button from '@/components/Button';
import DeleteUser from '@/components/delete-user';
import SectionCard from '@/components/section-card';
import { edit, update } from '@/routes/profile';
import { send } from '@/routes/verification';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile({
    mustVerifyEmail,
    status,
    ownedHouseholds,
}: {
    mustVerifyEmail: boolean;
    status?: string;
    ownedHouseholds: { id: number; name: string; usersCount: number }[];
}) {
    const { auth } = usePage<PageProps>().props;
    const form = useForm({
        name: auth.user.name,
        email: auth.user.email,
    });

    return (
        <>
            <Head title="Profil" />
            <div className="space-y-6">
                <SectionCard
                    title="Dane profilu"
                    description="Zmień imię i nazwisko oraz adres e-mail przypisany do konta."
                >
                    <Form
                        layout="vertical"
                        onFinish={() =>
                            form.patch(update().url, { preserveScroll: true })
                        }
                    >
                        <Form.Item
                            label="Imię i nazwisko"
                            required
                            validateStatus={form.errors.name ? 'error' : ''}
                            help={form.errors.name}
                        >
                            <Input
                                id="name"
                                name="name"
                                required
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                autoComplete="name"
                                size="large"
                            />
                        </Form.Item>
                        <Form.Item
                            label="Adres e-mail"
                            required
                            validateStatus={form.errors.email ? 'error' : ''}
                            help={form.errors.email}
                        >
                            <Input
                                id="email"
                                name="email"
                                required
                                type="email"
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData('email', event.target.value)
                                }
                                autoComplete="email"
                                size="large"
                            />
                        </Form.Item>
                        {mustVerifyEmail &&
                            auth.user.email_verified_at === null && (
                                <Alert
                                    className="mb-6"
                                    type="warning"
                                    showIcon
                                    title="Adres e-mail nie został potwierdzony"
                                    description={
                                        <>
                                            Sprawdź swoją skrzynkę lub{' '}
                                            <Link
                                                href={send()}
                                                as="button"
                                                className="font-medium text-primary underline"
                                            >
                                                wyślij ponownie link
                                                potwierdzający
                                            </Link>
                                            .
                                            {status ===
                                                'verification-link-sent' && (
                                                <p className="mt-2">
                                                    Nowy link został wysłany na
                                                    Twój adres e-mail.
                                                </p>
                                            )}
                                        </>
                                    }
                                />
                            )}
                        <Button
                            type="primary"
                            size="small"
                            htmlType="submit"
                            loading={form.processing}
                            data-test="update-profile-button"
                        >
                            Zapisz zmiany
                        </Button>
                    </Form>
                </SectionCard>
                <DeleteUser ownedHouseholds={ownedHouseholds} />
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profil',
            href: edit(),
        },
    ],
};
