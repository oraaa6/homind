/* eslint-disable import/order */
import ActivityList from '@/components/activity-list';
import Button from '@/components/Button';
import { CarDeadlineModal } from '@/components/cars/car-deadline-modal';
import { CarHistoryModal } from '@/components/cars/car-history-modal';
import { CarMileageModal } from '@/components/cars/car-mileage-modal';
import LinkedDocumentsSection from '@/components/documents/linked-documents-section';
import Heading from '@/components/heading';
import InfoTile from '@/components/info-tile';
import SectionCard from '@/components/section-card';
import SurfaceBox from '@/components/surface-box';
import { formatDate, formatNumber } from '@/lib/utils';
import { DocumentTargetType  } from '@/pages/documents/types';
import type {DocumentOption} from '@/pages/documents/types';
import { cars } from '@/routes';
import { destroy, edit } from '@/routes/cars';
import {
    complete as completeDeadline,
    destroy as destroyDeadline,
    store as storeDeadline,
    update as updateDeadline,
} from '@/routes/cars/deadlines';
import {
    destroy as destroyHistory,
    store as storeHistory,
    update as updateHistory,
} from '@/routes/cars/history';
import { update as updateMileage } from '@/routes/cars/mileage';
import type { ActivityEntry } from '@/types/activity';
import { ActivityType } from '@/types/activity';
import {
    CheckOutlined,
    DeleteOutlined,
    EditOutlined,
    PlusOutlined,
} from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { Empty, Popconfirm, Tag, message } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import type { Car } from './types';
import { CarModal } from './types';
import { formatMileage } from './utils';

type OpenModal =
    | { type: CarModal.Mileage }
    | { type: CarModal.Deadline; id?: string }
    | { type: CarModal.History; id?: string }
    | null;

type Props = {
    car: Car;
    documents: DocumentOption[];
};

export default function CarShow({ car, documents }: Props) {
    const [openModal, setOpenModal] = useState<OpenModal>(null);

    const details = [
        {
            label: 'Przebieg',
            value: car.mileage === null ? null : formatMileage(car.mileage),
        },
        {
            label: 'Odczyt z dnia',
            value: car.mileageUpdatedAt
                ? formatDate(car.mileageUpdatedAt)
                : null,
        },
        { label: 'Numer rejestracyjny', value: car.registration || null },
        {
            label: 'Marka i model',
            value: [car.brand, car.model].filter(Boolean).join(' ') || null,
        },
        { label: 'Rocznik', value: car.year ? String(car.year) : null },
        { label: 'VIN', value: car.vin || null },
    ].filter((detail) => detail.value);

    const updateCar = (
        next: Car,
        showErrors: (errors: Record<string, string>) => void,
    ) => {
        if (!openModal) {
            return;
        }

        const options = {
            onSuccess: () => {
                setOpenModal(null);
                message.success('Zmiany zapisane.');
            },
            onError: (errors: Record<string, string>) => {
                showErrors(errors);
                message.error(
                    Object.values(errors)[0] ?? 'Nie udało się zapisać zmian.',
                );
            },
        };
        const carId = Number(car.id);

        if (openModal.type === CarModal.Mileage) {
            router.patch(
                updateMileage(carId).url,
                { mileage: next.mileage },
                options,
            );
        } else if (openModal.type === CarModal.Deadline) {
            const deadline = openModal.id
                ? next.deadlines.find((item) => item.id === openModal.id)
                : next.deadlines.at(-1);

            if (!deadline) {
                return;
            }

            const data = {
                name: deadline.name,
                dueDate: deadline.dueDate,
                dueMileage: deadline.dueMileage,
            };

            if (openModal.id) {
                router.put(
                    updateDeadline({
                        car: carId,
                        deadline: Number(openModal.id),
                    }).url,
                    data,
                    options,
                );
            } else {
                router.post(storeDeadline(carId).url, data, options);
            }
        } else {
            const entry = openModal.id
                ? next.history.find((item) => item.id === openModal.id)
                : next.history.at(-1);

            if (!entry) {
                return;
            }

            const data = {
                name: entry.name,
                date: entry.date,
                mileage: entry.mileage,
                cost: entry.cost,
                notes: entry.notes,
            };

            if (openModal.id) {
                router.put(
                    updateHistory({ car: carId, entry: Number(openModal.id) })
                        .url,
                    data,
                    options,
                );
            } else {
                router.post(storeHistory(carId).url, data, options);
            }
        }
    };

    const removeCar = () => {
        router.delete(destroy(Number(car.id)).url, {
            onSuccess: () => message.success('Samochód usunięty.'),
        });
    };

    const historyEntries: ActivityEntry[] = [...car.history]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((entry) => ({
            id: entry.id,
            title: entry.name,
            type: ActivityType.Completed,
            date: entry.date,
            dateLabel: 'Wykonano',
            description:
                [
                    entry.sourceDeadlineId ? 'Z zaplanowanego terminu' : '',
                    entry.mileage !== null ? formatMileage(entry.mileage) : '',
                    entry.cost !== null ? `${formatNumber(entry.cost)} zł` : '',
                    entry.notes,
                ]
                    .filter(Boolean)
                    .join(' · ') || null,
        }));

    return (
        <>
            <Head title={car.name} />
            <div className="flex flex-col gap-5 sm:gap-8">
                <Heading
                    title={car.name}
                    description={[car.registration, car.year]
                        .filter(Boolean)
                        .join(' · ')}
                    backLink={{ href: cars().url }}
                    secondaryButtonProps={{
                        children: 'Edytuj samochód',
                        icon: <EditOutlined />,
                        onClick: () => router.visit(edit(Number(car.id)).url),
                    }}
                    primaryButtonProps={{
                        children: 'Aktualizuj przebieg',
                        onClick: () => setOpenModal({ type: CarModal.Mileage }),
                    }}
                />
                <SectionCard
                    title="Informacje o samochodzie"
                    extra={
                        <Popconfirm
                            title="Usunąć samochód?"
                            description="Usunie to również jego terminy i historię."
                            okText="Usuń"
                            cancelText="Anuluj"
                            onConfirm={removeCar}
                        >
                            <Button
                                type="secondary"
                                size="small"
                                danger
                                icon={<DeleteOutlined />}
                            >
                                Usuń samochód
                            </Button>
                        </Popconfirm>
                    }
                >
                    {details.length ? (
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {details.map((detail) => (
                                <InfoTile
                                    key={detail.label}
                                    label={detail.label}
                                    value={detail.value}
                                />
                            ))}
                        </div>
                    ) : (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Uzupełnij dane samochodu, aby zobaczyć je tutaj."
                        />
                    )}
                </SectionCard>
                <SectionCard
                    title="Nadchodzące terminy"
                    extra={
                        <Button
                            type="secondary"
                            size="small"
                            icon={<PlusOutlined />}
                            onClick={() =>
                                setOpenModal({ type: CarModal.Deadline })
                            }
                        >
                            Dodaj termin
                        </Button>
                    }
                >
                    {car.deadlines.length ? (
                        <div className="flex flex-col gap-3">
                            {[...car.deadlines]
                                .sort((a, b) =>
                                    (a.dueDate || '9999').localeCompare(
                                        b.dueDate || '9999',
                                    ),
                                )
                                .map((deadline) => {
                                    const overdue =
                                        (deadline.dueDate &&
                                            dayjs(deadline.dueDate).isBefore(
                                                dayjs(),
                                                'day',
                                            )) ||
                                        (deadline.dueMileage !== null &&
                                            car.mileage !== null &&
                                            car.mileage >= deadline.dueMileage);

                                    return (
                                        <SurfaceBox
                                            key={deadline.id}
                                            className="flex flex-wrap items-center justify-between gap-3"
                                        >
                                            <div>
                                                <div className="font-semibold">
                                                    {deadline.name}
                                                </div>
                                                <div className="text-sm text-(--button-text)">
                                                    {[
                                                        deadline.dueDate &&
                                                            formatDate(
                                                                deadline.dueDate,
                                                            ),
                                                        deadline.dueMileage !==
                                                            null &&
                                                            formatMileage(
                                                                deadline.dueMileage,
                                                            ),
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                {overdue && (
                                                    <Tag color="red">
                                                        Termin minął
                                                    </Tag>
                                                )}
                                                <Button
                                                    type="secondary"
                                                    size="small"
                                                    icon={<CheckOutlined />}
                                                    onClick={() =>
                                                        router.post(
                                                            completeDeadline({
                                                                car: Number(
                                                                    car.id,
                                                                ),
                                                                deadline:
                                                                    Number(
                                                                        deadline.id,
                                                                    ),
                                                            }).url,
                                                        )
                                                    }
                                                >
                                                    Wykonano
                                                </Button>
                                                <Button
                                                    type="secondary"
                                                    size="small"
                                                    icon={<EditOutlined />}
                                                    onClick={() =>
                                                        setOpenModal({
                                                            type: CarModal.Deadline,
                                                            id: deadline.id,
                                                        })
                                                    }
                                                >
                                                    Edytuj
                                                </Button>
                                                <Popconfirm
                                                    title="Usunąć termin?"
                                                    okText="Usuń"
                                                    cancelText="Anuluj"
                                                    onConfirm={() =>
                                                        router.delete(
                                                            destroyDeadline({
                                                                car: Number(
                                                                    car.id,
                                                                ),
                                                                deadline:
                                                                    Number(
                                                                        deadline.id,
                                                                    ),
                                                            }).url,
                                                        )
                                                    }
                                                >
                                                    <Button
                                                        type="secondary"
                                                        size="small"
                                                        danger
                                                        aria-label={`Usuń termin ${deadline.name}`}
                                                        icon={
                                                            <DeleteOutlined />
                                                        }
                                                    />
                                                </Popconfirm>
                                            </div>
                                        </SurfaceBox>
                                    );
                                })}
                        </div>
                    ) : (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Nie dodano terminów."
                        />
                    )}
                </SectionCard>
                <LinkedDocumentsSection
                    kind={DocumentTargetType.Car}
                    id={car.id}
                    documents={documents}
                    editableTarget={
                        car.householdId === null
                            ? undefined
                            : {
                                  kind: DocumentTargetType.Car,
                                  id: car.id,
                                  name: car.name,
                                  householdId: car.householdId,
                              }
                    }
                />
                <SectionCard
                    title="Historia samochodu"
                    extra={
                        <Button
                            type="secondary"
                            size="small"
                            icon={<PlusOutlined />}
                            onClick={() =>
                                setOpenModal({ type: CarModal.History })
                            }
                        >
                            Dodaj wpis
                        </Button>
                    }
                >
                    {car.history.length ? (
                        <ActivityList
                            entries={historyEntries}
                            hasMore={false}
                            dateOnly
                            renderActions={(activity) => {
                                const entry = car.history.find(
                                    (item) => item.id === activity.id,
                                );

                                if (!entry) {
                                    return null;
                                }

                                return (
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            type="secondary"
                                            size="small"
                                            icon={<EditOutlined />}
                                            onClick={() =>
                                                setOpenModal({
                                                    type: CarModal.History,
                                                    id: entry.id,
                                                })
                                            }
                                        >
                                            Edytuj
                                        </Button>
                                        <Popconfirm
                                            title="Usunąć wpis z historii?"
                                            description="Usunięcie wpisu nie przywróci terminu."
                                            okText="Usuń"
                                            cancelText="Anuluj"
                                            onConfirm={() =>
                                                router.delete(
                                                    destroyHistory({
                                                        car: Number(car.id),
                                                        entry: Number(entry.id),
                                                    }).url,
                                                )
                                            }
                                        >
                                            <Button
                                                type="secondary"
                                                size="small"
                                                danger
                                                aria-label={`Usuń wpis ${entry.name}`}
                                                icon={<DeleteOutlined />}
                                            />
                                        </Popconfirm>
                                    </div>
                                );
                            }}
                        />
                    ) : (
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="Nie dodano jeszcze wpisów."
                        />
                    )}
                </SectionCard>
            </div>

            {openModal?.type === CarModal.Mileage && (
                <CarMileageModal
                    car={car}
                    onSave={updateCar}
                    onClose={() => setOpenModal(null)}
                />
            )}
            {openModal?.type === CarModal.Deadline && (
                <CarDeadlineModal
                    key={openModal.id ?? 'new'}
                    car={car}
                    deadline={car.deadlines.find(
                        (item) => item.id === openModal.id,
                    )}
                    onSave={updateCar}
                    onClose={() => setOpenModal(null)}
                />
            )}
            {openModal?.type === CarModal.History && (
                <CarHistoryModal
                    key={openModal.id ?? 'new'}
                    car={car}
                    entry={car.history.find((item) => item.id === openModal.id)}
                    onSave={updateCar}
                    onClose={() => setOpenModal(null)}
                />
            )}
        </>
    );
}

CarShow.layout = { breadcrumbs: [{ title: 'Samochody', href: cars() }] };
