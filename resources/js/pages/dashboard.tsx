import {
    CarOutlined,
    DatabaseOutlined,
    EnvironmentOutlined,
    RetweetOutlined,
} from '@ant-design/icons';
import { Head } from '@inertiajs/react';
import { Empty, Tag } from 'antd';
import { useState } from 'react';
import Button from '@/components/Button';
import Heading from '@/components/heading';
import SectionCard from '@/components/section-card';
import { cars, dashboard, places, routines, things } from '@/routes';
import { index as householdIndex } from '@/routes/households';

type Deadline = {
    id: string;
    title: string;
    category: string;
    dueLabel: string;
    date: string;
    status: 'overdue' | 'today' | 'thisWeek' | 'later';
    url: string;
};

type Props = {
    householdName: string | null;
    summary: {
        things: number;
        places: number;
        routines: number;
        cars: number;
    };
    deadlineCounts: {
        overdue: number;
        today: number;
        upcoming: number;
    };
    deadlines: Deadline[];
};

const statusLabels: Record<Deadline['status'], string> = {
    overdue: 'Po terminie',
    today: 'Dzisiaj',
    thisWeek: 'W tym tygodniu',
    later: 'Później',
};

const statusColors: Record<Deadline['status'], string | undefined> = {
    overdue: 'red',
    today: 'orange',
    thisWeek: 'blue',
    later: undefined,
};

function DeadlineGroup({ items }: { items: Deadline[] }) {
    const [visibleCount, setVisibleCount] = useState(3);

    if (items.length === 0) {
        return null;
    }

    return (
        <div>
            <ul>
                {items.slice(0, visibleCount).map((deadline) => (
                    <li
                        key={deadline.id}
                        className="flex flex-col gap-3 border-b border-border py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0">
                            <p className="font-semibold text-foreground">
                                {deadline.title}
                            </p>
                            <p className="mt-1 text-sm text-(--button-text)">
                                {deadline.category} · {deadline.dueLabel}
                            </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <Tag
                                color={statusColors[deadline.status]}
                                className="m-0!"
                            >
                                {statusLabels[deadline.status]}
                            </Tag>
                            <Button
                                type="secondary"
                                size="small"
                                href={deadline.url}
                            >
                                Szczegóły
                            </Button>
                        </div>
                    </li>
                ))}
            </ul>
            {visibleCount < items.length && (
                <Button
                    type="secondary"
                    size="small"
                    onClick={() => setVisibleCount((count) => count + 5)}
                >
                    Pokaż kolejne ({items.length - visibleCount})
                </Button>
            )}
        </div>
    );
}

export default function Dashboard({
    householdName,
    summary,
    deadlineCounts,
    deadlines,
}: Props) {
    const overdue = deadlines.filter((deadline) => deadline.status === 'overdue');
    const upcoming = deadlines.filter((deadline) => deadline.status !== 'overdue');
    const cards = [
        {
            label: 'Przedmioty',
            value: summary.things,
            icon: <DatabaseOutlined />,
            href: things().url,
        },
        {
            label: 'Lokalizacje',
            value: summary.places,
            icon: <EnvironmentOutlined />,
            href: places().url,
        },
        {
            label: 'Aktywne rutyny',
            value: summary.routines,
            icon: <RetweetOutlined />,
            href: routines().url,
        },
        {
            label: 'Samochody',
            value: summary.cars,
            icon: <CarOutlined />,
            href: cars().url,
        },
    ];

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex w-full flex-col gap-5 sm:gap-6">
                <Heading
                    title="Dashboard"
                    description={
                        householdName
                            ? `Podsumowanie domu „${householdName}”.`
                            : 'Po utworzeniu domu zobaczysz tu jego podsumowanie.'
                    }
                    secondaryButtonProps={{
                        children: 'Zmień dom',
                        href: householdIndex().url,
                    }}
                />

                {householdName && (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            {cards.map((card) => (
                                <SectionCard
                                    key={card.label}
                                    title={card.label}
                                    extra={
                                        <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                                            {card.icon}
                                        </span>
                                    }
                                    className="flex flex-col justify-between"
                                >
                                    <div className="flex items-end justify-between gap-3">
                                        <strong className="text-4xl leading-none font-semibold text-foreground">
                                            {card.value}
                                        </strong>
                                        <Button
                                            type="secondary"
                                            size="small"
                                            href={card.href}
                                        >
                                            Zobacz
                                        </Button>
                                    </div>
                                </SectionCard>
                            ))}
                        </div>

                        <SectionCard
                            title="Najbliższe terminy"
                            description="Rutyny, przeglądy, dokumenty i samochody w wybranym domu."
                        >
                            <div className="mb-4 flex flex-wrap gap-2 text-sm">
                                <Tag color="red" className="m-0!">
                                    {deadlineCounts.overdue} po terminie
                                </Tag>
                                <Tag color="orange" className="m-0!">
                                    {deadlineCounts.today} dzisiaj
                                </Tag>
                                <Tag className="m-0!">
                                    {deadlineCounts.upcoming} nadchodzących
                                </Tag>
                            </div>

                            {deadlines.length > 0 ? (
                                <div>
                                    <DeadlineGroup items={overdue} />
                                    <DeadlineGroup items={upcoming} />
                                </div>
                            ) : (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description="Brak zapisanych terminów."
                                />
                            )}
                        </SectionCard>
                    </>
                )}
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
