import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { Head, router, usePage } from '@inertiajs/react';
import { Alert, Tag } from 'antd';
import Button from '@/components/Button';
import Heading from '@/components/heading';
import ItemsTable from '@/components/items-table';
import { formatDate } from '@/lib/utils';
import { cars } from '@/routes';
import { add, edit, show } from '@/routes/cars';
import type { Car } from './types';
import { formatMileage, getCarDeadlineNotices, getNextDeadline } from './utils';

type Props = {
    cars: Car[];
};
export default function Cars({ cars: items }: Props) {
    const { activeHouseholdId } = usePage<{
        activeHouseholdId: number | null;
    }>().props;
    const notices = items
        .flatMap(getCarDeadlineNotices)
        .sort((a, b) => Number(b.overdue) - Number(a.overdue));
    const hasOverdue = notices.some((notice) => notice.overdue);

    const itemsData = items.map((car) => {
        const next = getNextDeadline(car);
        const carNotices = getCarDeadlineNotices(car);
        const carOverdue = carNotices.some((notice) => notice.overdue);

        return {
            id: car.id,
            title: car.name,
            description: [car.registration, car.year]
                .filter(Boolean)
                .join(' · '),
            secondaryValue: next
                ? `${next.name}: ${[
                      formatDate(next.dueDate),
                      next.dueMileage !== null
                          ? formatMileage(next.dueMileage)
                          : null,
                  ]
                      .filter(Boolean)
                      .join(' · ')}`
                : 'Brak nadchodzących terminów',
            status:
                carNotices.length > 0 ? (
                    <Tag
                        color={carOverdue ? 'red' : 'orange'}
                        className="m-0! rounded-full! px-3! py-1! font-semibold!"
                    >
                        {carOverdue ? 'Po terminie' : 'Wkrótce'}
                    </Tag>
                ) : undefined,
            actions: (
                <div className="flex w-max flex-nowrap items-center justify-end gap-2">
                    <Button
                        type="secondary"
                        size="small"
                        onClick={() => router.visit(show(Number(car.id)).url)}
                    >
                        Szczegóły
                    </Button>
                    <Button
                        type="primary"
                        size="small"
                        shape="circle"
                        icon={<EditOutlined />}
                        aria-label={`Edytuj samochód ${car.name}`}
                        title={`Edytuj samochód ${car.name}`}
                        onClick={() => router.visit(edit(Number(car.id)).url)}
                    />
                </div>
            ),
        };
    });

    return (
        <>
            <Head title="Samochody" />
            <div className="flex flex-col gap-5 sm:gap-8">
                <Heading
                    title="Samochody"
                    description="Przebieg, terminy i historia każdego samochodu w jednym miejscu."
                    primaryButtonProps={{
                        children: 'Dodaj samochód',
                        icon: <PlusOutlined />,
                        onClick: () => router.visit(add().url),
                        disabled: !activeHouseholdId,
                    }}
                />
                {notices.length > 0 && (
                    <Alert
                        type={hasOverdue ? 'error' : 'warning'}
                        showIcon
                        title={
                            hasOverdue
                                ? 'Terminy wymagające uwagi'
                                : 'Zbliżające się terminy'
                        }
                        description={
                            <ul className="m-0 list-disc pl-5">
                                {notices.slice(0, 5).map((notice) => (
                                    <li
                                        key={`${notice.carId}-${notice.deadlineId}`}
                                    >
                                        {notice.carName}: {notice.deadlineName}{' '}
                                        — {notice.detail}
                                    </li>
                                ))}
                                {notices.length > 5 && (
                                    <li>
                                        Oraz {notices.length - 5} kolejnych
                                        terminów.
                                    </li>
                                )}
                            </ul>
                        }
                    />
                )}
                <ItemsTable
                    valueColumnWidth={260}
                    actionsColumnWidth={176}
                    items={itemsData}
                    pagination={false}
                    locale={{
                        emptyText:
                            'Nie masz jeszcze samochodów. Dodaj pierwszy.',
                    }}
                />
            </div>
        </>
    );
}

Cars.layout = { breadcrumbs: [{ title: 'Samochody', href: cars() }] };
