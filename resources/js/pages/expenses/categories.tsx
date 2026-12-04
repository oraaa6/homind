import { Head } from '@inertiajs/react';
import ExpenseCategorySummary from '@/components/expenses/category-summary';
import Heading from '@/components/heading';
import { expenses as expensesRoute } from '@/routes';
import { categories as categoriesRoute } from '@/routes/expenses';
import type { Expense } from './data';

type Props = {
    expenses: Expense[];
};

export default function ExpenseCategories({ expenses }: Props) {
    return (
        <>
            <Head title="Wydatki według kategorii" />
            <div className="flex flex-col gap-5 sm:gap-8">
                <Heading
                    title="Wydatki według kategorii"
                    description="Sprawdź wydatki w wybranym miesiącu i porównaj je z poprzednim."
                    backLink={{ href: expensesRoute().url, label: 'Wydatki' }}
                />
                <ExpenseCategorySummary expenses={expenses} />
            </div>
        </>
    );
}

ExpenseCategories.layout = {
    breadcrumbs: [
        { title: 'Wydatki', href: expensesRoute() },
        { title: 'Według kategorii', href: categoriesRoute() },
    ],
};
