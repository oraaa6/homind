export type Expense = {
    id: number;
    householdId: number;
    name: string;
    amount: number;
    date: string;
    category: string;
    paymentMethod: string;
    notes: string;
    createdAt: string;
};

export type ExpenseFormData = {
    householdId: number;
    name: string;
    amount: number | null;
    date: string;
    category: string;
    paymentMethod: string;
    notes: string;
};

export const paymentMethods = ['Karta', 'Gotówka', 'Przelew', 'Inne'];

export const formatAmount = (amount: number) =>
    new Intl.NumberFormat('pl-PL', {
        style: 'currency',
        currency: 'PLN',
    }).format(amount);

export const formatDate = (date: string) =>
    new Intl.DateTimeFormat('pl-PL').format(new Date(`${date}T12:00:00`));

export const today = () => {
    const date = new Date();

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

function csvCell(value: string | number) {
    const text = String(value);
    const safe = /^[\s]*[=+@-]/.test(text) ? `'${text}` : text;

    return `"${safe.replaceAll('"', '""')}"`;
}

export function exportExpenses(expenses: Expense[]) {
    const rows = [
        ['Data', 'Nazwa', 'Kategoria', 'Kwota PLN', 'Płatność', 'Notatki'],
        ...expenses.map((expense) => [
            expense.date,
            expense.name,
            expense.category,
            expense.amount.toFixed(2).replace('.', ','),
            expense.paymentMethod,
            expense.notes,
        ]),
    ];
    const csv =
        '\uFEFF' + rows.map((row) => row.map(csvCell).join(';')).join('\r\n');
    const url = URL.createObjectURL(
        new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `wydatki-${today()}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}
