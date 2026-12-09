import {
    DeleteOutlined,
    HomeOutlined,
    UserAddOutlined,
} from '@ant-design/icons';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Avatar, Form, Input, List, Modal, message } from 'antd';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import {
    destroy as destroyHousehold,
    index as householdIndex,
    leave,
    transferOwnership,
    update as updateHousehold,
} from '@/routes/households';
import {
    destroy as cancelInvitation,
    store as inviteMember,
} from '@/routes/households/invitations';
import { destroy as removeMember } from '@/routes/households/members';
import type { User } from '@/types/auth';
import type { Household } from '@/types/household';

type HouseholdSettings = Household & {
    role: 'owner' | 'member';
    users: (Pick<User, 'id' | 'name' | 'email'> & {
        role: 'owner' | 'member';
    })[];
    invitations: { id: number; email: string; expiresAt: string }[];
    canDelete: boolean;
};

export default function HouseholdSettingsPage({
    household,
}: {
    household: HouseholdSettings;
}) {
    const nameForm = useForm({ name: household.name });
    const inviteForm = useForm({ email: '' });
    const isOwner = household.role === 'owner';

    return (
        <>
            <Head title={`Ustawienia: ${household.name}`} />
            <div className="space-y-6">
                <Link href={householdIndex()} className="text-primary">
                    ← Wszystkie domy
                </Link>
                <SectionCard
                    title="Nazwa domu"
                    description="Nazwa jest widoczna dla wszystkich domowników."
                    className="mt-3!"
                >
                    {isOwner ? (
                        <Form
                            layout="vertical"
                            onFinish={() =>
                                nameForm.patch(
                                    updateHousehold(household.id).url,
                                    {
                                        onSuccess: () =>
                                            message.success(
                                                'Nazwa domu została zmieniona.',
                                            ),
                                    },
                                )
                            }
                        >
                            <Form.Item
                                label="Nazwa"
                                required
                                validateStatus={
                                    nameForm.errors.name ? 'error' : ''
                                }
                                help={nameForm.errors.name}
                            >
                                <Input
                                    prefix={<HomeOutlined />}
                                    value={nameForm.data.name}
                                    onChange={(event) =>
                                        nameForm.setData(
                                            'name',
                                            event.target.value,
                                        )
                                    }
                                    maxLength={255}
                                    size="large"
                                />
                            </Form.Item>
                            <Button
                                type="primary"
                                htmlType="submit"
                                size="small"
                                loading={nameForm.processing}
                            >
                                Zapisz nazwę
                            </Button>
                        </Form>
                    ) : (
                        <p className="text-(--button-text)">{household.name}</p>
                    )}
                </SectionCard>

                <SectionCard
                    title="Domownicy"
                    description="Osoby, które mają dostęp do danych tego domu."
                >
                    {isOwner && (
                        <Form
                            layout="vertical"
                            onFinish={() =>
                                inviteForm.post(
                                    inviteMember(household.id).url,
                                    {
                                        onSuccess: () => inviteForm.reset('email'),
                                    },
                                )
                            }
                        >
                            <Form.Item
                                label="Adres e-mail"
                                required
                                validateStatus={
                                    inviteForm.errors.email ? 'error' : ''
                                }
                                help={inviteForm.errors.email}
                            >
                                <Input
                                    type="email"
                                    placeholder="np. osoba@example.com"
                                    value={inviteForm.data.email}
                                    onChange={(event) =>
                                        inviteForm.setData(
                                            'email',
                                            event.target.value,
                                        )
                                    }
                                    size="large"
                                />
                            </Form.Item>
                            <Button
                                type="primary"
                                htmlType="submit"
                                size="small"
                                icon={<UserAddOutlined />}
                                loading={inviteForm.processing}
                            >
                                Wyślij zaproszenie
                            </Button>
                        </Form>
                    )}
                    <List
                        className={isOwner ? 'mt-8!' : undefined}
                        dataSource={household.users}
                        rowKey="id"
                        renderItem={(user) => (
                            <List.Item
                                actions={
                                    isOwner && user.role === 'member'
                                        ? [
                                              <Button
                                                  key="transfer"
                                                  type="secondary"
                                                  size="small"
                                                  onClick={() =>
                                                      Modal.confirm({
                                                          title: `Przekazać własność domu osobie ${user.name}?`,
                                                          content:
                                                              'Po przekazaniu własności będziesz domownikiem.',
                                                          okText: 'Przekaż własność',
                                                          cancelText: 'Anuluj',
                                                          onOk: () =>
                                                              router.post(
                                                                  transferOwnership(
                                                                      household.id,
                                                                  ).url,
                                                                  {
                                                                      user_id:
                                                                          user.id,
                                                                  },
                                                              ),
                                                      })
                                                  }
                                              >
                                                  Przekaż własność
                                              </Button>,
                                              <Button
                                                  key="remove"
                                                  type="secondary"
                                                  size="small"
                                                  onClick={() =>
                                                      Modal.confirm({
                                                          title: `Usunąć ${user.name} z domu?`,
                                                          okText: 'Usuń domownika',
                                                          okType: 'danger',
                                                          cancelText: 'Anuluj',
                                                          onOk: () =>
                                                              router.delete(
                                                                  removeMember([
                                                                      household.id,
                                                                      user.id,
                                                                  ]).url,
                                                              ),
                                                      })
                                                  }
                                              >
                                                  Usuń
                                              </Button>,
                                          ]
                                        : undefined
                                }
                            >
                                <List.Item.Meta
                                    avatar={
                                        <Avatar>
                                            {user.name
                                                .slice(0, 1)
                                                .toUpperCase()}
                                        </Avatar>
                                    }
                                    title={user.name}
                                    description={`${user.email} · ${user.role === 'owner' ? 'Właściciel' : 'Domownik'}`}
                                />
                            </List.Item>
                        )}
                    />
                </SectionCard>

                {isOwner && household.invitations.length > 0 && (
                    <SectionCard title="Oczekujące zaproszenia">
                        <List
                            dataSource={household.invitations}
                            rowKey="id"
                            renderItem={(invitation) => (
                                <List.Item
                                    actions={[
                                        <Button
                                            key="cancel"
                                            type="secondary"
                                            size="small"
                                            onClick={() =>
                                                router.delete(
                                                    cancelInvitation([
                                                        household.id,
                                                        invitation.id,
                                                    ]).url,
                                                )
                                            }
                                        >
                                            Anuluj
                                        </Button>,
                                    ]}
                                >
                                    <List.Item.Meta
                                        title={invitation.email}
                                        description={`Ważne do ${invitation.expiresAt}`}
                                    />
                                </List.Item>
                            )}
                        />
                    </SectionCard>
                )}

                {isOwner ? (
                    household.canDelete && (
                        <SectionCard
                            title="Usuń dom"
                            description="Usunięcie domu usuwa również przypisane do niego dane wszystkim domownikom."
                        >
                            <Button
                                type="secondary"
                                size="small"
                                icon={<DeleteOutlined />}
                                onClick={() =>
                                    Modal.confirm({
                                        title: `Usunąć dom „${household.name}”?`,
                                        content:
                                            'Wszystkie dane tego domu zostaną trwale usunięte. Tej czynności nie można cofnąć.',
                                        okText: 'Usuń dom',
                                        okType: 'danger',
                                        cancelText: 'Anuluj',
                                        onOk: () =>
                                            router.delete(
                                                destroyHousehold(household.id)
                                                    .url,
                                            ),
                                    })
                                }
                            >
                                Usuń dom
                            </Button>
                        </SectionCard>
                    )
                ) : (
                    <SectionCard
                        title="Opuść dom"
                        description="Po opuszczeniu domu utracisz dostęp do jego danych."
                    >
                        <Button
                            type="secondary"
                            size="small"
                            onClick={() =>
                                Modal.confirm({
                                    title: `Opuścić dom „${household.name}”?`,
                                    okText: 'Opuść dom',
                                    cancelText: 'Anuluj',
                                    onOk: () =>
                                        router.post(leave(household.id).url),
                                })
                            }
                        >
                            Opuść dom
                        </Button>
                    </SectionCard>
                )}
            </div>
        </>
    );
}
