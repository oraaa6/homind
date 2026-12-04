import { CheckOutlined } from '@ant-design/icons';
import type { FormDataErrors } from '@inertiajs/core';
import { Head, Link, useForm } from '@inertiajs/react';
import { Form, message } from 'antd';
import Button from '@/components/Button';
import ExpenseFormFields from '@/components/expenses/expense-form-fields';
import Heading from '@/components/heading';
import SectionCard from '@/components/section-card';
import { useFormValidation } from '@/hooks/use-form-validation';
import { expenses as expensesRoute } from '@/routes';
import { store, update } from '@/routes/expenses';
import { paymentMethods, today } from './data';
import type { Expense, ExpenseFormData } from './data';

function validateExpense(
    data: ExpenseFormData,
): FormDataErrors<ExpenseFormData> {
    const errors: FormDataErrors<ExpenseFormData> = {};

    if (!data.householdId) {
        errors.householdId = 'Wybierz dom.';
    }

    if (!data.name.trim()) {
        errors.name = 'Podaj nazwę wydatku.';
    } else if (data.name.trim().length > 120) {
        errors.name = 'Nazwa może mieć maksymalnie 120 znaków.';
    }

    if (
        data.amount === null ||
        !Number.isFinite(data.amount) ||
        data.amount < 0.01 ||
        data.amount > 99999999
    ) {
        errors.amount = 'Podaj kwotę od 0,01 do 99 999 999 zł.';
    }

    const parsedDate = new Date(`${data.date}T00:00:00Z`);

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== data.date ||
        data.date > today()
    ) {
        errors.date = 'Wybierz poprawną datę, nie późniejszą niż dziś.';
    }

    if (!data.category.trim()) {
        errors.category = 'Wybierz kategorię.';
    } else if (data.category.trim().length > 50) {
        errors.category = 'Kategoria może mieć maksymalnie 50 znaków.';
    }

    if (!paymentMethods.includes(data.paymentMethod)) {
        errors.paymentMethod = 'Wybierz sposób płatności.';
    }

    if (data.notes.trim().length > 500) {
        errors.notes = 'Notatka może mieć maksymalnie 500 znaków.';
    }

    return errors;
}

type Props = {
    expense: Expense | null;
    copiedExpense: Expense | null;
    categories: string[];
    householdId: number;
};

export default function AddExpense({
    expense: existing,
    copiedExpense: copied,
    categories,
    householdId,
}: Props) {
    const form = useForm<ExpenseFormData>({
        householdId,
        name: existing?.name ?? copied?.name ?? '',
        amount: existing?.amount ?? null,
        date: existing?.date ?? today(),
        category: existing?.category ?? copied?.category ?? '',
        paymentMethod:
            existing?.paymentMethod ?? copied?.paymentMethod ?? 'Karta',
        notes: existing?.notes ?? '',
    });
    const validate = useFormValidation(form, validateExpense);
    const title = existing
        ? 'Edytuj wydatek'
        : copied
          ? 'Dodaj podobny wydatek'
          : 'Dodaj wydatek';

    const submit = () => {
        if (!validate()) {
            return;
        }

        if (existing) {
            form.put(update(existing.id).url, {
                onSuccess: () => message.success('Zapisano zmiany wydatku.'),
            });
        } else {
            form.post(store().url, {
                onSuccess: () => message.success('Dodano wydatek.'),
            });
        }
    };

    return (
        <>
            <Head title={title} />
            <Heading
                title={title}
                description={
                    copied
                        ? 'Uzupełnij kwotę i sprawdź datę przed zapisaniem nowego wydatku.'
                        : 'Zapisz kwotę, kategorię i datę zakupu.'
                }
                backLink={{ href: expensesRoute().url }}
            />
            <Form
                layout="vertical"
                noValidate
                onFinish={submit}
                className="space-y-5 sm:space-y-7"
            >
                <SectionCard
                    number="01"
                    title="Informacje o wydatku"
                    className="xl:p-9"
                >
                    <ExpenseFormFields form={form} categories={categories} />
                </SectionCard>
                <SectionCard
                    as="div"
                    className="flex flex-wrap items-center justify-between gap-3 xl:p-9"
                >
                    <Link
                        href={expensesRoute().url}
                        className="px-2 py-2 text-sm font-medium text-(--button-text) hover:text-primary"
                    >
                        Anuluj
                    </Link>
                    <Button
                        type="primary"
                        size="small"
                        htmlType="submit"
                        icon={<CheckOutlined />}
                        disabled={!householdId || form.processing}
                    >
                        {existing ? 'Zapisz zmiany' : 'Dodaj wydatek'}
                    </Button>
                </SectionCard>
            </Form>
        </>
    );
}

AddExpense.layout = {
    breadcrumbs: [
        { title: 'Wydatki', href: expensesRoute() },
        { title: 'Formularz wydatku', href: '/expenses/add' },
    ],
};
