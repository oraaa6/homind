import { Link, useForm } from '@inertiajs/react';
import type { InputRef } from 'antd';
import { Alert, Form, Input } from 'antd';
import { useRef, useState } from 'react';
import AppModal from '@/components/app-modal';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import { settings as householdSettings } from '@/routes/households';
import { destroy } from '@/routes/profile';

export default function DeleteUser({
    ownedHouseholds,
}: {
    ownedHouseholds: { id: number; name: string; usersCount: number }[];
}) {
    const sharedHouseholds = ownedHouseholds.filter(
        (household) => household.usersCount > 1,
    );
    const soleHouseholds = ownedHouseholds.filter(
        (household) => household.usersCount === 1,
    );
    const [open, setOpen] = useState(false);
    const passwordInput = useRef<InputRef>(null);
    const form = useForm<{ password: string; ownership?: string }>({
        password: '',
    });

    const close = () => {
        form.resetAndClearErrors();
        setOpen(false);
    };

    return (
        <>
            <SectionCard
                title="Usuń konto"
                description={
                    soleHouseholds.length > 0
                        ? 'Usunięcie konta jest nieodwracalne i usunie też domy, w których jesteś jedyną osobą.'
                        : 'Usunięcie konta jest nieodwracalne.'
                }
            >
                {sharedHouseholds.length > 0 ? (
                    <Alert
                        type="warning"
                        showIcon
                        title="Najpierw przekaż własność swoich domów"
                        description={
                            <div className="space-y-2">
                                <p>Przejdź do ustawień każdego domu i wybierz nowego właściciela:</p>
                                <ul className="list-inside list-disc">
                                    {sharedHouseholds.map((household) => (
                                        <li key={household.id}>
                                            <Link
                                                href={householdSettings(household.id)}
                                                className="font-medium text-primary"
                                            >
                                                {household.name}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        }
                    />
                ) : (
                    <Button
                        type="secondary"
                        size="small"
                        data-test="delete-user-button"
                        onClick={() => setOpen(true)}
                    >
                        Usuń konto
                    </Button>
                )}
            </SectionCard>
            <AppModal
                title="Czy na pewno chcesz usunąć konto?"
                subtitle={
                    soleHouseholds.length > 0
                        ? `Usuniemy też domy: ${soleHouseholds.map((household) => household.name).join(', ')}. Potwierdź tę czynność hasłem.`
                        : 'Ta czynność jest nieodwracalna. Potwierdź ją swoim hasłem.'
                }
                open={open}
                footer={null}
                onCancel={close}
            >
                {form.errors.ownership && (
                    <Alert
                        type="warning"
                        showIcon
                        title={form.errors.ownership}
                        className="mb-6"
                    />
                )}
                <Form
                    layout="vertical"
                    onFinish={() =>
                        form.delete(destroy().url, {
                            preserveScroll: true,
                            onError: (errors) => {
                                if (errors.password) {
                                    passwordInput.current?.focus();
                                }
                            },
                        })
                    }
                >
                    <Form.Item
                        label="Hasło"
                        required
                        validateStatus={form.errors.password ? 'error' : ''}
                        help={form.errors.password}
                    >
                        <Input.Password
                            id="password"
                            name="password"
                            ref={passwordInput}
                            value={form.data.password}
                            onChange={(event) =>
                                form.setData('password', event.target.value)
                            }
                            autoComplete="current-password"
                            size="large"
                        />
                    </Form.Item>
                    <div className="flex justify-end gap-2">
                        <Button
                            type="secondary"
                            size="small"
                            onClick={close}
                            disabled={form.processing}
                        >
                            Anuluj
                        </Button>
                        <Button
                            type="secondary"
                            size="small"
                            htmlType="submit"
                            loading={form.processing}
                            data-test="confirm-delete-user-button"
                        >
                            Usuń konto
                        </Button>
                    </div>
                </Form>
            </AppModal>
        </>
    );
}
