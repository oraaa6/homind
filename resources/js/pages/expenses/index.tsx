import {
    BarChartOutlined,
    DownloadOutlined,
    PlusOutlined,
} from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import Button from '@/components/Button';
import ExpenseDeleteModal from '@/components/expenses/expense-delete-modal';
import ExpenseFilterControls from '@/components/expenses/expense-filter-controls';
import ExpenseHistoryTable from '@/components/expenses/expense-history-table';
import Filters from '@/components/filters';
import Heading from '@/components/heading';
import Statistics from '@/components/statistics';
import useListControls, { SortValue } from '@/hooks/use-list-controls';
import { expenses as expensesRoute } from '@/routes';
import { add, categories as categoriesRoute, edit } from '@/routes/expenses';
import { exportExpenses, formatAmount } from './data';
import type { Expense } from './data';

const sortOptions = [
    { value: SortValue.LatestDate, label: 'Najnowsza data' },
    { value: SortValue.EarliestDate, label: 'Najstarsza data' },
    { value: SortValue.Name, label: 'Nazwa A–Z' },
];

type Props = {
    expenses: Expense[];
    categories: string[];
    householdId: number;
};

export default function Expenses({ expenses, categories, householdId }: Props) {
    const [dateFrom, setDateFrom] = useState<string | null>(null);
    const [dateTo, setDateTo] = useState<string | null>(null);
    const [paymentMethod, setPaymentMethod] = useState('all');
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(
        null,
    );
    const periodExpenses = expenses.filter((expense) => {
        return (
            (!dateFrom || expense.date >= dateFrom) &&
            (!dateTo || expense.date <= dateTo)
        );
    });
    const paymentExpenses = periodExpenses.filter(
        (expense) =>
            paymentMethod === 'all' || expense.paymentMethod === paymentMethod,
    );
    const controls = useListControls({
        items: paymentExpenses,
        initialSort: SortValue.LatestDate,
        getFilterValue: (expense) => expense.category,
        getSearchText: (expense) =>
            `${expense.name} ${expense.category} ${expense.paymentMethod} ${expense.notes}`,
        getSortValue: (expense, sort) =>
            sort === SortValue.EarliestDate || sort === SortValue.LatestDate
                ? expense.date
                : expense.createdAt,
        pageSize: 20,
    });
    const visible = controls.filteredItems;
    const total = visible.reduce((sum, expense) => sum + expense.amount, 0);
    const largestExpense = visible.reduce<Expense | null>(
        (largest, expense) =>
            !largest || expense.amount > largest.amount ? expense : largest,
        null,
    );

    return (
        <>
            <Head title="Wydatki" />
            {expenseToDelete && (
                <ExpenseDeleteModal
                    expense={expenseToDelete}
                    onClose={() => setExpenseToDelete(null)}
                    onDeleted={() => controls.onFilterChange(controls.filter)}
                />
            )}
            <div className="flex flex-col gap-5 sm:gap-8">
                <Heading
                    title="Wydatki"
                    description="Zapisuj koszty domu i sprawdzaj, na co wydajesz najwięcej."
                    primaryButtonProps={{
                        children: 'Dodaj wydatek',
                        icon: <PlusOutlined />,
                        disabled: !householdId,
                        onClick: () => router.visit(add().url),
                    }}
                    secondaryButtonProps={{
                        children: 'Eksportuj CSV',
                        icon: <DownloadOutlined />,
                        disabled: !visible.length,
                        onClick: () => exportExpenses(visible),
                    }}
                />
                <Statistics
                    items={[
                        {
                            label: 'Suma wydatków',
                            value: formatAmount(total),
                            icon: '/icons/money.svg',
                            description: 'Dla obecnych filtrów',
                        },
                        {
                            label: 'Liczba wydatków',
                            value: String(visible.length),
                            icon: '/icons/catalog.svg',
                            description: 'Dla obecnych filtrów',
                        },
                        {
                            label: 'Najdroższy wydatek',
                            value: largestExpense
                                ? formatAmount(largestExpense.amount)
                                : '—',
                            icon: '/icons/trend-down.svg',
                            description:
                                largestExpense?.name ?? 'Brak wydatków',
                        },
                    ]}
                    valueClassName="break-words"
                />
                <Button
                    type="primary"
                    size="small"
                    icon={<BarChartOutlined />}
                    className="self-end"
                    onClick={() => router.visit(categoriesRoute().url)}
                >
                    Wydatki według kategorii
                </Button>
                <div className="flex flex-col gap-5">
                    <Filters
                        options={[
                            {
                                value: 'all',
                                label: 'Wszystkie',
                                count: paymentExpenses.length,
                            },
                            ...categories.map((category) => ({
                                value: category,
                                label: category,
                                count: paymentExpenses.filter(
                                    (expense) => expense.category === category,
                                ).length,
                            })),
                        ]}
                        value={controls.filter}
                        onChange={controls.onFilterChange}
                        search={controls.searchInput}
                        onSearchChange={controls.onSearchInputChange}
                        onSearch={controls.onSearch}
                        searchPlaceholder="Szukaj wydatków..."
                        sortOptions={sortOptions}
                        sort={controls.sort}
                        onSortChange={controls.onSortChange}
                        extra={
                            <ExpenseFilterControls
                                dateFrom={dateFrom}
                                dateTo={dateTo}
                                paymentMethod={paymentMethod}
                                setDateFrom={setDateFrom}
                                setDateTo={setDateTo}
                                setPaymentMethod={setPaymentMethod}
                                onFilterChange={() =>
                                    controls.onFilterChange(controls.filter)
                                }
                            />
                        }
                    />
                    <ExpenseHistoryTable
                        items={visible}
                        page={controls.pagination.current}
                        onPageChange={controls.pagination.onChange}
                        onEdit={(expense) => router.visit(edit(expense.id).url)}
                        onAddSimilar={(expense) =>
                            router.visit(
                                add({ query: { copy: expense.id } }).url,
                            )
                        }
                        onDelete={setExpenseToDelete}
                        emptyText={
                            expenses.length
                                ? 'Brak wydatków pasujących do filtrów.'
                                : householdId
                                  ? 'Nie masz jeszcze wydatków w tym domu.'
                                  : 'Dodaj dom, aby zacząć zapisywać wydatki.'
                        }
                    />
                </div>
            </div>
        </>
    );
}

Expenses.layout = {
    breadcrumbs: [{ title: 'Wydatki', href: expensesRoute() }],
};
