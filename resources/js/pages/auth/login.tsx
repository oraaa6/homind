import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Head, Link } from '@inertiajs/react';
import { Alert, Checkbox, Flex, Form, Input } from 'antd';
import type { ReactNode } from 'react';
import Button from '@/components/Button';
import AuthLayout from '@/layouts/auth/auth-layout';
import { store as loginStore } from '@/routes/login';
import { request as passwordRequest } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
    csrfToken: string;
    sessionExpired?: boolean;
    email?: string;
    errors?: { email?: string; password?: string };
};

export default function Login({
    status,
    canResetPassword,
    csrfToken,
    sessionExpired,
    email,
    errors = {},
}: Props) {
    return (
        <>
            <Head title="Log in" />

            <div className="mb-6">
                <h1 className="heading-3 mb-3">Zaloguj się</h1>
                <p className="body-medium">
                    Zarządzaj swoim domem w jednym miejscu.
                </p>
            </div>

            <form
                action={loginStore.url()}
                method="post"
                className="[&_.ant-form-item]:mb-4!"
            >
                <input type="hidden" name="_token" value={csrfToken} />
                <Form component={false} layout="vertical">
                    <Form.Item
                        label="Adres e-mail"
                        validateStatus={errors.email ? 'error' : ''}
                    >
                        <Input
                            prefix={
                                <MailOutlined className="mr-1 text-gray-400!" />
                            }
                            placeholder="email@example.com"
                            defaultValue={email}
                            name="email"
                            type="email"
                            autoComplete="username"
                            required
                            autoFocus
                            size="large"
                        />
                    </Form.Item>

                    <Form.Item
                        label="Hasło"
                        validateStatus={errors.password ? 'error' : ''}
                    >
                        <Input.Password
                            prefix={
                                <LockOutlined className="mr-1 text-gray-400!" />
                            }
                            placeholder="Hasło"
                            name="password"
                            autoComplete="current-password"
                            required
                            size="large"
                        />
                    </Form.Item>

                    <Button
                        className="mt-6 w-full"
                        htmlType="submit"
                        data-test="login-user-button"
                        type="primary"
                    >
                        Zaloguj się
                    </Button>

                    <Form.Item className="mt-2! mb-6!">
                        <Flex justify="space-between" align="center">
                            <Checkbox name="remember" value="1">
                                Zapamiętaj mnie
                            </Checkbox>

                            {canResetPassword && (
                                <Link
                                    href={passwordRequest()}
                                    className="text-primary"
                                >
                                    Nie pamiętasz hasła?
                                </Link>
                            )}
                        </Flex>
                    </Form.Item>

                    {status && (
                        <Alert
                            title={status}
                            type="success"
                            showIcon
                            className="mb-6 rounded-lg"
                        />
                    )}

                    {sessionExpired && (
                        <Alert
                            title="Nie udało się potwierdzić sesji logowania (419)."
                            type="warning"
                            showIcon
                            className="mb-6 rounded-lg"
                        />
                    )}

                    {errors.email || errors.password ? (
                        <Alert
                            title="Nieprawidłowy e-mail lub hasło"
                            type="error"
                            showIcon
                            className="mb-6!"
                        />
                    ) : null}
                </Form>
            </form>
        </>
    );
}

Login.layout = (page: ReactNode) => <AuthLayout children={page} />;
