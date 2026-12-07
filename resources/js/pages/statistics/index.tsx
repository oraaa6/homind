import { Head, Link } from '@inertiajs/react';
import dayjs from 'dayjs';
import Heading from '@/components/heading';
import SectionCard from '@/components/section-card';
import { formatDate, formatNumber } from '@/lib/utils';
import type { DocumentCategory } from '@/pages/documents/types';
import { getDocumentCategoryLabel } from '@/pages/documents/utils';
import {
    cars,
    documents,
    maintenance,
    places,
    statistics,
    supplies,
    things,
} from '@/routes';
import ExpenseCard from './expense-card';
import RoutineCard from './routine-card';
import type { CountGroup, Deadline, Month } from './types';

type Props = {
    householdName: string | null;
    months: Month[];
    activeRoutines: number;
    deadlines: Deadline[];
    things: CountGroup;
    places: { total: number; items: { name: string; count: number }[] };
    cars: {
        name: string;
        mileage: number | null;
        deadline: string | null;
        dueDate: string | null;
    }[];
    maintenance: {
        urgent: number;
        upcoming: number;
        scheduled: number;
        items: { name: string; date: string }[];
    };
    supplies: {
        total: number;
        available: number;
        low: number;
        empty: number;
        shopping: number;
    };
    documents: CountGroup & { expiring: number };
};

export default function StatisticsPage({
    householdName,
    months,
    activeRoutines,
    deadlines,
    things: thingData,
    places: placeData,
    cars: carData,
    maintenance: maintenanceData,
    supplies: supplyData,
    documents: documentData,
}: Props) {
    const today = dayjs().format('YYYY-MM-DD');
    const weekEnd = dayjs().endOf('week').format('YYYY-MM-DD');
    const deadlineCounts = {
        overdue: deadlines.filter((item) => item.date < today).length,
        today: deadlines.filter((item) => item.date === today).length,
        week: deadlines.filter(
            (item) => item.date > today && item.date <= weekEnd,
        ).length,
        later: deadlines.filter((item) => item.date > weekEnd).length,
    };

    return (
        <>
            <Head title="Statystyki" />
            <div className="mx-auto flex w-full max-w-330 flex-col gap-4">
                <Heading
                    title="Statystyki"
                    description={
                        householdName
                            ? `Dane domu: ${householdName}`
                            : 'Brak wybranego domu.'
                    }
                />

                <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-start">
                    <div className="flex min-w-0 flex-col gap-4 xl:flex-1">
                        <ExpenseCard months={months} />

                        <SectionCard
                            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
                            title="Najbliższe terminy"
                        >
                            <div className="text-headline-lg-mobile leading-[1.2] font-bold text-(--text-primary)">
                                {deadlines.length} terminów
                            </div>
                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-(--button-text) [&_strong]:text-(--text-primary)">
                                <span>
                                    <strong>{deadlineCounts.overdue}</strong>{' '}
                                    zaległe
                                </span>
                                <span>
                                    <strong>{deadlineCounts.today}</strong>{' '}
                                    dzisiaj
                                </span>
                                <span>
                                    <strong>{deadlineCounts.week}</strong> w tym
                                    tygodniu
                                </span>
                                <span>
                                    <strong>{deadlineCounts.later}</strong>{' '}
                                    później
                                </span>
                            </div>
                            <ul className="mt-3 [&_li]:flex [&_li]:justify-between [&_li]:gap-3 [&_li]:border-t [&_li]:border-(--neutral)/20 [&_li]:py-1.5 [&_li]:text-sm [&_li_span:last-child]:shrink-0 [&_li_strong]:shrink-0">
                                {deadlines.slice(0, 3).map((item, index) => (
                                    <li key={item.source + item.name + index}>
                                        <span>
                                            {item.source} · {item.name}
                                        </span>
                                        <strong>{formatDate(item.date)}</strong>
                                    </li>
                                ))}
                            </ul>
                        </SectionCard>

                        <SectionCard
                            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
                            title="Przedmioty"
                            extra={
                                <Link
                                    href={things()}
                                    className="text-sm font-semibold text-primary hover:underline"
                                >
                                    Przedmioty →
                                </Link>
                            }
                        >
                            <div className="text-headline-lg-mobile leading-[1.2] font-bold text-(--text-primary)">
                                {thingData.total} rzeczy
                            </div>
                            <ul className="mt-3 [&_li]:flex [&_li]:justify-between [&_li]:gap-3 [&_li]:border-t [&_li]:border-(--neutral)/20 [&_li]:py-1.5 [&_li]:text-sm [&_li_span:last-child]:shrink-0 [&_li_strong]:shrink-0">
                                {Object.entries(thingData.categories).map(
                                    ([category, count]) => (
                                        <li key={category}>
                                            <span>{category}</span>
                                            <strong>{count}</strong>
                                        </li>
                                    ),
                                )}
                            </ul>
                        </SectionCard>

                        <SectionCard
                            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
                            title="Samochody"
                            extra={
                                <Link
                                    href={cars()}
                                    className="text-sm font-semibold text-primary hover:underline"
                                >
                                    Samochody →
                                </Link>
                            }
                        >
                            <div className="text-[1.625rem] leading-[1.2] font-bold text-(--text-primary)">
                                {carData.length} pojazdy
                            </div>
                            <ul className="mt-3 [&_li]:flex [&_li]:justify-between [&_li]:gap-3 [&_li]:border-t [&_li]:border-(--neutral)/20 [&_li]:py-1.5 [&_li]:text-sm [&_li_span:last-child]:shrink-0 [&_li_strong]:shrink-0">
                                {carData.map((car) => (
                                    <li key={car.name}>
                                        <span>
                                            {car.name}
                                            {car.mileage !== null
                                                ? ` · ${formatNumber(car.mileage)} km`
                                                : ''}
                                        </span>
                                        <strong>
                                            {car.deadline
                                                ? `${car.deadline} · ${formatDate(car.dueDate)}`
                                                : 'Brak terminu'}
                                        </strong>
                                    </li>
                                ))}
                            </ul>
                        </SectionCard>
                    </div>

                    <div className="flex min-w-0 flex-col gap-4 min-[80rem]:flex-1">
                        <RoutineCard
                            months={months}
                            activeRoutines={activeRoutines}
                        />

                        <SectionCard
                            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
                            title="Utrzymanie"
                            extra={
                                <Link
                                    href={maintenance()}
                                    className="text-sm font-semibold text-primary hover:underline"
                                >
                                    Serwisy →
                                </Link>
                            }
                        >
                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-(--button-text) [&_strong]:text-(--text-primary)">
                                <span>
                                    <strong>{maintenanceData.urgent}</strong>{' '}
                                    pilne
                                </span>
                                <span>
                                    <strong>{maintenanceData.upcoming}</strong>{' '}
                                    zbliżające się
                                </span>
                                <span>
                                    <strong>{maintenanceData.scheduled}</strong>{' '}
                                    umówione
                                </span>
                            </div>
                            <ul className="mt-3 [&_li]:flex [&_li]:justify-between [&_li]:gap-3 [&_li]:border-t [&_li]:border-(--neutral)/20 [&_li]:py-1.5 [&_li]:text-sm [&_li_span:last-child]:shrink-0 [&_li_strong]:shrink-0">
                                {maintenanceData.items.map((item, index) => (
                                    <li key={item.name + index}>
                                        <span>{item.name}</span>
                                        <strong>{formatDate(item.date)}</strong>
                                    </li>
                                ))}
                            </ul>
                        </SectionCard>

                        <SectionCard
                            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
                            title="Zapasy"
                            extra={
                                <Link
                                    href={supplies()}
                                    className="text-sm font-semibold text-primary hover:underline"
                                >
                                    Zapasy →
                                </Link>
                            }
                        >
                            <div className="text-[1.625rem] leading-[1.2] font-bold text-(--text-primary)">
                                {supplyData.total} produktów
                            </div>
                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-(--button-text) [&_strong]:text-(--text-primary)">
                                <span>
                                    <strong>{supplyData.available}</strong> w
                                    zapasie
                                </span>
                                <span>
                                    <strong>{supplyData.low}</strong> kończy się
                                </span>
                                <span>
                                    <strong>{supplyData.empty}</strong> brak
                                </span>
                            </div>
                            <p className="mt-3 text-sm text-(--button-text)">
                                {supplyData.shopping} produktów na liście
                                zakupów
                            </p>
                        </SectionCard>

                        <SectionCard
                            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
                            title="Lokalizacje"
                            extra={
                                <Link
                                    href={places()}
                                    className="text-sm font-semibold text-primary hover:underline"
                                >
                                    Miejsca →
                                </Link>
                            }
                        >
                            <div className="text-[1.625rem] leading-[1.2] font-bold text-(--text-primary)">
                                {placeData.total} miejsc
                            </div>
                            <p className="text-sm text-(--button-text)">
                                Rozmieszczenie {thingData.total} przedmiotów
                            </p>
                            <ul className="mt-3 [&_li]:flex [&_li]:justify-between [&_li]:gap-3 [&_li]:border-t [&_li]:border-(--neutral)/20 [&_li]:py-1.5 [&_li]:text-sm [&_li_span:last-child]:shrink-0 [&_li_strong]:shrink-0">
                                {placeData.items.map((item) => (
                                    <li key={item.name}>
                                        <span>{item.name}</span>
                                        <strong>{item.count}</strong>
                                    </li>
                                ))}
                            </ul>
                        </SectionCard>

                        <SectionCard
                            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
                            title="Dokumenty"
                            extra={
                                <Link
                                    href={documents()}
                                    className="text-sm font-semibold text-primary hover:underline"
                                >
                                    Dokumenty →
                                </Link>
                            }
                        >
                            <div className="text-[1.625rem] leading-[1.2] font-bold text-(--text-primary)">
                                {documentData.total} dokumentów
                            </div>
                            <ul className="mt-3 [&_li]:flex [&_li]:justify-between [&_li]:gap-3 [&_li]:border-t [&_li]:border-(--neutral)/20 [&_li]:py-1.5 [&_li]:text-sm [&_li_span:last-child]:shrink-0 [&_li_strong]:shrink-0">
                                {Object.entries(documentData.categories).map(
                                    ([category, count]) => (
                                        <li key={category}>
                                            <span>
                                                {getDocumentCategoryLabel(
                                                    category as DocumentCategory,
                                                )}
                                            </span>
                                            <strong>{count}</strong>
                                        </li>
                                    ),
                                )}
                            </ul>
                            <p className="mt-2 text-sm text-(--button-text)">
                                {documentData.expiring} dokumentów wygasa w
                                ciągu 30 dni.
                            </p>
                        </SectionCard>
                    </div>
                </div>
            </div>
        </>
    );
}

StatisticsPage.layout = {
    breadcrumbs: [{ title: 'Statystyki', href: statistics() }],
};
