import { Link } from '@inertiajs/react';
import clsx from 'clsx';
import { useState } from 'react';
import SectionCard from '@/components/section-card';
import { formatAmount } from '@/pages/expenses/data';
import { expenses } from '@/routes';
import PeriodControl from './period-control';
import type { Month, MonthRange } from './types';
import { Period } from './types';
import { formatMonthLabel, getMonthsForPeriod } from './utils';

type Props = {
    months: Month[];
};

export default function ExpenseCard({ months }: Props) {
    const [period, setPeriod] = useState<Period>(Period.HalfYear);
    const [range, setRange] = useState<MonthRange>([
        months.at(-6)!.key,
        months.at(-1)!.key,
    ]);
    const [selectedMonth, setSelectedMonth] = useState(months.at(-1)!.key);
    const expenseMonths = getMonthsForPeriod(months, period, range);
    const selected =
        expenseMonths.find((month) => month.key === selectedMonth) ??
        expenseMonths.at(-1)!;
    const periodTotal = expenseMonths.reduce(
        (sum, month) => sum + month.total,
        0,
    );
    const biggestMonth = Math.max(
        1,
        ...expenseMonths.map((month) => month.total),
    );

    return (
        <SectionCard
            className="p-4! [&_h3]:text-lg! [&>div:first-child]:mb-3!"
            title="Wydatki"
            extra={
                <Link
                    href={expenses()}
                    className="text-sm font-semibold text-primary hover:underline"
                >
                    Szczegóły →
                </Link>
            }
        >
            <PeriodControl
                months={months}
                label="wydatków"
                period={period}
                range={range}
                onPeriodChange={(value) => {
                    setPeriod(value);
                    setSelectedMonth(months.at(-1)!.key);
                }}
                onRangeChange={(range) => {
                    setRange(range);
                    setSelectedMonth(range[1]);
                }}
            />
            <div className="text-headline-lg-mobile leading-[1.2] font-bold text-(--text-primary)">
                {formatAmount(periodTotal)}
            </div>
            <p className="text-sm text-(--button-text)">
                Średnio {formatAmount(periodTotal / expenseMonths.length)}{' '}
                miesięcznie
            </p>
            <div
                className="mt-3"
                role="group"
                aria-label="Wydatki według miesiąca"
            >
                {expenseMonths.map((month) => (
                    <button
                        key={month.key}
                        type="button"
                        aria-pressed={month.key === selectedMonth}
                        aria-label={
                            formatMonthLabel(month.key, true) +
                            ': ' +
                            formatAmount(month.total)
                        }
                        onClick={() => setSelectedMonth(month.key)}
                        className={clsx(
                            'grid w-full cursor-pointer grid-cols-[3.5rem_minmax(0,1fr)_3.75rem] items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs text-(--button-text) hover:bg-(--primary-soft) hover:text-primary [&_span:last-child]:text-right',
                            month.key === selectedMonth &&
                                'bg-(--primary-soft) text-primary',
                        )}
                    >
                        <span>{formatMonthLabel(month.key)}</span>
                        <span className="block h-1.5 overflow-hidden rounded-full bg-(--surface-muted)">
                            <span
                                className="block h-full rounded-[inherit] bg-primary"
                                style={{
                                    width:
                                        (month.total / biggestMonth) * 100 +
                                        '%',
                                }}
                            />
                        </span>
                        <span>{month.total} zł</span>
                    </button>
                ))}
            </div>
            <p className="mt-3 text-xs font-semibold text-(--button-text)">
                Kategorie · {formatMonthLabel(selected.key, true)}
            </p>
            <ul className="mt-3 [&_li]:flex [&_li]:justify-between [&_li]:gap-3 [&_li]:border-t [&_li]:border-(--neutral)/20 [&_li]:py-1.5 [&_li]:text-sm [&_li_span:last-child]:shrink-0 [&_li_strong]:shrink-0">
                {Object.keys(selected.categories).map((category) => (
                    <li key={category}>
                        <span>{category}</span>
                        <strong>
                            {formatAmount(selected.categories[category])}
                        </strong>
                    </li>
                ))}
            </ul>
        </SectionCard>
    );
}
