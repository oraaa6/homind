import {
    AppstoreOutlined,
    BarChartOutlined,
    CarOutlined,
    CheckSquareOutlined,
    DatabaseOutlined,
    FileTextOutlined,
    HomeOutlined,
    LogoutOutlined,
    RetweetOutlined,
    ShoppingCartOutlined,
    ToolOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Link, router } from '@inertiajs/react';
import type { MenuProps } from 'antd';
import {
    cars,
    dashboard,
    documents,
    expenses,
    logout,
    maintenance,
    places,
    routines,
    statistics,
    supplies,
    things,
    toDo,
} from '@/routes';
import { index as householdIndex } from '@/routes/households';
import { edit as editProfile } from '@/routes/profile';

export type NavItems = NonNullable<MenuProps['items']>;

export function getNavItems(): NavItems {
    return [
        {
            key: 'home',
            label: 'HOME',
            type: 'group',
            children: [
                {
                    key: dashboard.url(),
                    icon: <AppstoreOutlined />,
                    label: <Link href={dashboard()}>Dashboard</Link>,
                },
                {
                    key: toDo.url(),
                    icon: <CheckSquareOutlined />,
                    label: <Link href={toDo()}>Do ogarnięcia</Link>,
                },
            ],
        },
        {
            key: 'dom',
            label: 'DOM',
            type: 'group',
            children: [
                {
                    key: things.url(),
                    icon: <DatabaseOutlined />,
                    label: <Link href={things()}>Przedmioty</Link>,
                },
                {
                    key: places.url(),
                    icon: <HomeOutlined />,
                    label: <Link href={places()}>Lokalizacje</Link>,
                },
                {
                    key: maintenance.url(),
                    icon: <ToolOutlined />,
                    label: <Link href={maintenance()}>Utrzymanie</Link>,
                },
                {
                    key: routines.url(),
                    icon: <RetweetOutlined />,
                    label: <Link href={routines()}>Rutyny</Link>,
                },
            ],
        },
        {
            key: 'resources',
            label: 'ZASOBY',
            type: 'group',
            children: [
                {
                    key: supplies.url(),
                    icon: <ShoppingCartOutlined />,
                    label: <Link href={supplies()}>Zapasy</Link>,
                },
                {
                    key: documents.url(),
                    icon: <FileTextOutlined />,
                    label: <Link href={documents()}>Dokumenty</Link>,
                },
                {
                    key: cars.url(),
                    icon: <CarOutlined />,
                    label: <Link href={cars()}>Samochody</Link>,
                },
            ],
        },
        {
            key: 'analysis',
            label: 'ANALIZA',
            type: 'group',
            children: [
                {
                    key: expenses.url(),
                    icon: <DatabaseOutlined />,
                    label: <Link href={expenses()}>Wydatki</Link>,
                },
                {
                    key: statistics.url(),
                    icon: <BarChartOutlined />,
                    label: <Link href={statistics()}>Statystyki</Link>,
                },
            ],
        },
    ];
}

export function getBottomNavItems(): NavItems {
    return [
        {
            key: householdIndex.url(),
            icon: <HomeOutlined />,
            label: <Link href={householdIndex()}>Dom</Link>,
        },
        {
            key: editProfile.url(),
            icon: <UserOutlined />,
            label: <Link href={editProfile()}>Profil</Link>,
        },
        {
            key: logout.url(),
            icon: <LogoutOutlined />,
            label: 'Wyloguj',
            onClick: () => router.post(logout.url()),
        },
    ];
}

export const getDropdownItems: MenuProps['items'] = [
    {
        label: (
            <Link href={editProfile()} className="text-primary">
                Mój profil
            </Link>
        ),
        key: 'profile',
    },
];
