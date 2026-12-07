import { Link } from '@inertiajs/react';
import { useState } from 'react';
import SectionCard from '@/components/section-card';
import { routines } from '@/routes';
import PeriodControl from './period-control';
import type { Month, MonthRange } from './types';
import { Period } from './types';
import { formatMonthLabel, getMonthsForPeriod } from './utils';

type Props = {
    months: Month[];
    activeRoutines: number;
};

export default function RoutineCard({ months, activeRoutines }: Props) {
    const [period, setPeriod] = useState<Period>(Period.HalfYear);
    const [range, setRange] = useState<MonthRange>([
        months.at(-6)!.key,
        months.at(-1)!.key,
    ]);
    const routineMonths = getMonthsForPeriod(months, period, range);
    const completed = routineMonths.reduce(
        (sum, month) => sum + month.completed,
        0,
    );
    const skipped = routineMonths.reduce(
        (sum, month) => sum + month.skipped,
        0,
    );

    return (
        <SectionCard
            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
            title="Rutyny"
            extra={
                <Link
                    href={routines()}
                    className="text-sm font-semibold text-primary hover:underline"
                >
                    Rutyny →
                </Link>
            }
        >
            <PeriodControl
                months={months}
                label="rutyn"
                period={period}
                range={range}
                onPeriodChange={setPeriod}
                onRangeChange={setRange}
            />
            <div className="text-[1.625rem] leading-[1.2] font-bold text-(--text-primary)">
                {completed} wykonanych
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-(--button-text) [&_strong]:text-(--text-primary)">
                <span>
                    <strong>{skipped}</strong> oznaczonych jako pominięte
                </span>
                <span>
                    <strong>{activeRoutines}</strong> aktywnych rutyn
                </span>
            </div>
            <ul className="mt-3 [&_li]:flex [&_li]:justify-between [&_li]:gap-3 [&_li]:border-t [&_li]:border-(--neutral)/20 [&_li]:py-1.5 [&_li]:text-sm [&_li_span:last-child]:shrink-0 [&_li_strong]:shrink-0">
                {routineMonths.map((month) => (
                    <li key={month.key}>
                        <span>{formatMonthLabel(month.key, true)}</span>
                        <strong>{month.completed} wykonanych</strong>
                    </li>
                ))}
            </ul>
        </SectionCard>
    );
}
