import { DownOutlined } from '@ant-design/icons';
import { ConfigProvider, DatePicker, Progress } from 'antd';
import plPL from 'antd/es/date-picker/locale/pl_PL';
import dayjs from 'dayjs';
import { useState } from 'react';
import SectionCard from '@/components/section-card';
import { formatDate } from '@/lib/utils';
import type { Expense } from '@/pages/expenses/data';
import { formatAmount, today } from '@/pages/expenses/data';

type Props = {
    expenses: Expense[];
};

function summarizeCategories(expenses: Expense[], month: string) {
    const currentAmounts = new Map<string, number>();
    const previousAmounts = new Map<string, number>();
    const previousMonth = dayjs(`${month}-01`)
        .subtract(1, 'month')
        .format('YYYY-MM');

    for (const expense of expenses) {
        const amounts = expense.date.startsWith(month)
            ? currentAmounts
            : expense.date.startsWith(previousMonth)
              ? previousAmounts
              : null;

        if (amounts) {
            amounts.set(
                expense.category,
                (amounts.get(expense.category) ?? 0) +
                    Math.round(expense.amount * 100),
            );
        }
    }

    const total = [...currentAmounts.values()].reduce(
        (sum, amount) => sum + amount,
        0,
    );
    const categories = [...currentAmounts.entries()].sort(
        ([firstCategory, firstAmount], [secondCategory, secondAmount]) =>
            secondAmount - firstAmount ||
            firstCategory.localeCompare(secondCategory, 'pl'),
    );

    return { previousAmounts, total, categories };
}

export default function ExpenseCategorySummary({ expenses }: Props) {
    const [month, setMonth] = useState(() => today().slice(0, 7));
    const [expandedCategory, setExpandedCategory] = useState<string | null>(
        null,
    );
    const monthExpenses = expenses.filter((expense) =>
        expense.date.startsWith(month),
    );
    const { previousAmounts, total, categories } = summarizeCategories(
        expenses,
        month,
    );

    return (
        <SectionCard
            title="Wydatki według kategorii"
            description="Wybrany miesiąc i zmiana względem poprzedniego miesiąca."
            extra={
                <ConfigProvider
                    theme={{
                        components: {
                            DatePicker: {
                                controlHeight: 40,
                                controlHeightLG: 40,
                            },
                        },
                    }}
                >
                    <DatePicker
                        aria-label="Miesiąc podsumowania wydatków"
                        picker="month"
                        size="large"
                        className="w-44!"
                        locale={{
                            ...plPL,
                            lang: { ...plPL.lang, monthFormat: 'MMM' },
                        }}
                        format="MM.YYYY"
                        placeholder="Wybierz miesiąc"
                        allowClear={false}
                        value={dayjs(`${month}-01`)}
                        disabledDate={(date) =>
                            date.isAfter(dayjs(today()), 'month')
                        }
                        onChange={(date) => {
                            if (date) {
                                setMonth(date.format('YYYY-MM'));
                                setExpandedCategory(null);
                            }
                        }}
                    />
                </ConfigProvider>
            }
        >
            {categories.length ? (
                <>
                    <p className="mb-4 text-sm text-(--button-text)">
                        Łącznie w miesiącu:{' '}
                        <strong className="text-foreground">
                            {formatAmount(total / 100)}
                        </strong>
                    </p>
                    <ul className="divide-y divide-neutral/20">
                        {categories.map(([category, amount]) => {
                            const previous = previousAmounts.get(category) ?? 0;
                            const difference = amount - previous;
                            const isExpanded = expandedCategory === category;

                            return (
                                <li
                                    key={category}
                                    className="py-3 first:pt-0 last:pb-0"
                                >
                                    <button
                                        type="button"
                                        aria-expanded={isExpanded}
                                        className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
                                        onClick={() =>
                                            setExpandedCategory(
                                                isExpanded ? null : category,
                                            )
                                        }
                                    >
                                        <span className="min-w-0">
                                            <span className="block font-semibold text-foreground">
                                                {category}
                                            </span>
                                            <span className="block text-xs text-(--button-text) sm:text-sm">
                                                Poprzednio:{' '}
                                                {formatAmount(previous / 100)}{' '}
                                                <span aria-hidden="true">
                                                    ·
                                                </span>{' '}
                                                {difference > 0 ? '+' : ''}
                                                {formatAmount(difference / 100)}
                                            </span>
                                        </span>
                                        <span className="flex shrink-0 items-center gap-2 text-foreground">
                                            <strong>
                                                {formatAmount(amount / 100)}
                                            </strong>
                                            <DownOutlined
                                                aria-hidden="true"
                                                className={
                                                    isExpanded
                                                        ? 'rotate-180'
                                                        : ''
                                                }
                                            />
                                        </span>
                                    </button>
                                    <Progress
                                        percent={
                                            total ? (amount / total) * 100 : 0
                                        }
                                        showInfo={false}
                                        strokeColor="var(--primary)"
                                        className="mb-0!"
                                    />
                                    {isExpanded && (
                                        <ul className="mt-3 divide-y divide-neutral/20 border-t border-neutral/20 text-sm">
                                            {monthExpenses
                                                .filter(
                                                    (expense) =>
                                                        expense.category ===
                                                        category,
                                                )
                                                .sort((first, second) =>
                                                    second.date.localeCompare(
                                                        first.date,
                                                    ),
                                                )
                                                .map((expense) => (
                                                    <li
                                                        key={expense.id}
                                                        className="flex items-start justify-between gap-3 py-2 last:pb-0"
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="font-medium break-words text-foreground">
                                                                {expense.name}
                                                            </p>
                                                            <p className="text-(--button-text)">
                                                                {formatDate(
                                                                    expense.date,
                                                                )}
                                                            </p>
                                                        </div>
                                                        <span className="shrink-0 font-semibold whitespace-nowrap text-foreground">
                                                            {formatAmount(
                                                                expense.amount,
                                                            )}
                                                        </span>
                                                    </li>
                                                ))}
                                        </ul>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </>
            ) : (
                <p className="text-sm text-(--button-text)">
                    Brak wydatków w wybranym miesiącu.
                </p>
            )}
        </SectionCard>
    );
}
