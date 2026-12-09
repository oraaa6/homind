import {
    CheckOutlined,
    HomeOutlined,
    SettingOutlined,
} from '@ant-design/icons';
import { Head, router, useForm } from '@inertiajs/react';
import { Alert, Form, Input, List, message, Tag } from 'antd';
import clsx from 'clsx';
import { useState } from 'react';
import AppModal from '@/components/app-modal';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import {
    activate,
    settings as householdSettings,
    store as storeHousehold,
} from '@/routes/households';
import {
    accept as acceptInvitation,
    decline as declineInvitation,
} from '@/routes/households/received-invitations';

type Home = {
    id: number;
    name: string;
    role: 'owner' | 'member';
    placesCount: number;
    thingsCount: number;
    usersCount: number;
    active: boolean;
};

type Invitation = {
    id: number;
    householdName: string;
    expiresAt: string;
};

export default function Households({
    homes,
    invitations,
}: {
    homes: Home[];
    invitations: Invitation[];
}) {
    const [adding, setAdding] = useState(false);
    const form = useForm({ name: '' });

    return (
        <>
            <Head title="Twoje domy" />
            {invitations.length > 0 && (
                <SectionCard title="Zaproszenia do domów">
                    <List
                        dataSource={invitations}
                        rowKey="id"
                        renderItem={(invitation) => (
                            <List.Item
                                actions={[
                                    <Button
                                        key="accept"
                                        type="primary"
                                        size="small"
                                        onClick={() =>
                                            router.post(
                                                acceptInvitation(invitation.id)
                                                    .url,
                                            )
                                        }
                                    >
                                        Dołącz
                                    </Button>,
                                    <Button
                                        key="decline"
                                        type="secondary"
                                        size="small"
                                        onClick={() =>
                                            router.post(
                                                declineInvitation(invitation.id)
                                                    .url,
                                            )
                                        }
                                    >
                                        Odrzuć
                                    </Button>,
                                ]}
                            >
                                <List.Item.Meta
                                    title={invitation.householdName}
                                    description={`Ważne do ${invitation.expiresAt}`}
                                />
                            </List.Item>
                        )}
                    />
                </SectionCard>
            )}
            <h2 className="text-xl font-medium text-foreground sm:text-2xl">
                Wybierz dom
            </h2>
            {homes.length === 0 && (
                <Alert
                    type="info"
                    showIcon
                    title="Nie masz jeszcze domu"
                    description={
                        invitations.length > 0
                            ? 'Dodaj własny dom albo przyjmij zaproszenie widoczne powyżej.'
                            : 'Dodaj własny dom, aby zacząć korzystać z aplikacji.'
                    }
                />
            )}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {homes.map((home) => (
                    <SectionCard
                        key={home.id}
                        className={clsx(
                            'flex h-full flex-col',
                            home.active && 'ring-2 ring-primary',
                        )}
                        title={
                            <>
                                <HomeOutlined className="text-primary" />
                                {home.name}
                            </>
                        }
                        extra={
                            <div className="flex flex-wrap items-center gap-2">
                                <Tag className="m-0!">
                                    {home.role === 'owner'
                                        ? 'Właściciel'
                                        : 'Domownik'}
                                </Tag>
                                {home.active && (
                                    <span className="rounded-full bg-surface-muted px-3 py-1 text-sm font-medium text-primary">
                                        Aktywny
                                    </span>
                                )}
                            </div>
                        }
                    >
                        <div className="flex flex-1 flex-col justify-between gap-6">
                            <p className="text-sm text-(--button-text) sm:text-base">
                                {home.thingsCount} przedmiotów ·{' '}
                                {home.placesCount} lokalizacji ·{' '}
                                {home.usersCount} domowników
                            </p>
                            <div className="flex items-center gap-2">
                                {home.active ? (
                                    <Button
                                        type="secondary"
                                        size="small"
                                        className="flex-1"
                                        disabled
                                        icon={<CheckOutlined />}
                                    >
                                        Aktualnie wybrany
                                    </Button>
                                ) : (
                                    <Button
                                        type="primary"
                                        size="small"
                                        className="flex-1"
                                        onClick={() =>
                                            router.post(activate(home.id).url)
                                        }
                                    >
                                        Wybierz ten dom
                                    </Button>
                                )}
                                <Button
                                    type="secondary"
                                    size="small"
                                    shape="circle"
                                    icon={<SettingOutlined />}
                                    aria-label={`Ustawienia domu ${home.name}`}
                                    onClick={() =>
                                        router.visit(
                                            householdSettings(home.id).url,
                                        )
                                    }
                                />
                            </div>
                        </div>
                    </SectionCard>
                ))}
            </div>
            <Button
                type="primary"
                size="small"
                icon={<HomeOutlined />}
                onClick={() => setAdding(true)}
            >
                Dodaj nowy dom
            </Button>
            <AppModal
                title="Dodaj nowy dom"
                open={adding}
                onCancel={() => setAdding(false)}
                footer={null}
                destroyOnHidden
                width={560}
            >
                <Form
                    layout="vertical"
                    onFinish={() =>
                        form.post(storeHousehold().url, {
                            onSuccess: () => {
                                form.reset();
                                setAdding(false);
                                message.success('Dom został dodany.');
                            },
                        })
                    }
                >
                    <Form.Item
                        label="Nazwa domu"
                        required
                        validateStatus={form.errors.name ? 'error' : ''}
                        help={form.errors.name}
                    >
                        <Input
                            prefix={<HomeOutlined />}
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            maxLength={255}
                            size="large"
                        />
                    </Form.Item>
                    <Button
                        type="primary"
                        size="small"
                        htmlType="submit"
                        loading={form.processing}
                    >
                        Dodaj dom
                    </Button>
                </Form>
            </AppModal>
        </>
    );
}
