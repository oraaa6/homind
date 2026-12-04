import type { InertiaFormProps } from '@inertiajs/react';
import {
    AutoComplete,
    DatePicker,
    Form,
    Input,
    InputNumber,
    Select,
} from 'antd';
import plPL from 'antd/es/date-picker/locale/pl_PL';
import dayjs from 'dayjs';
import { paymentMethods } from '@/pages/expenses/data';
import type { ExpenseFormData } from '@/pages/expenses/data';

type Props = {
    form: InertiaFormProps<ExpenseFormData>;
    categories: string[];
};

export default function ExpenseFormFields({ form, categories }: Props) {
    return (
        <div className="grid grid-cols-1 gap-x-5">
            <Form.Item
                label="Nazwa wydatku"
                required
                validateStatus={form.errors.name ? 'error' : undefined}
                help={form.errors.name}
            >
                <Input
                    size="large"
                    className="w-full!"
                    maxLength={120}
                    placeholder="Np. zakupy spożywcze"
                    value={form.data.name}
                    onChange={(event) => {
                        form.setData('name', event.target.value);
                        form.clearErrors('name');
                    }}
                />
            </Form.Item>
            <Form.Item
                label="Kwota (PLN)"
                required
                validateStatus={form.errors.amount ? 'error' : undefined}
                help={form.errors.amount}
            >
                <InputNumber
                    size="large"
                    className="w-full!"
                    min={0.01}
                    max={99999999}
                    precision={2}
                    decimalSeparator=","
                    value={form.data.amount}
                    onChange={(value) => {
                        form.setData('amount', value);
                        form.clearErrors('amount');
                    }}
                />
            </Form.Item>
            <Form.Item
                label="Data"
                required
                validateStatus={form.errors.date ? 'error' : undefined}
                help={form.errors.date}
            >
                <DatePicker
                    size="large"
                    className="w-full!"
                    locale={plPL}
                    format="DD.MM.YYYY"
                    value={form.data.date ? dayjs(form.data.date) : null}
                    disabledDate={(date) => date.isAfter(dayjs(), 'day')}
                    onChange={(date) => {
                        form.setData('date', date?.format('YYYY-MM-DD') ?? '');
                        form.clearErrors('date');
                    }}
                />
            </Form.Item>
            <Form.Item
                label="Kategoria"
                required
                validateStatus={form.errors.category ? 'error' : undefined}
                help={form.errors.category}
                extra="Możesz wpisać nową kategorię. Zostanie zapamiętana po zapisaniu wydatku."
            >
                <AutoComplete
                    size="large"
                    className="w-full!"
                    showSearch={{ filterOption: true }}
                    value={form.data.category}
                    options={categories.map((name) => ({
                        value: name,
                    }))}
                    placeholder="Wybierz lub wpisz kategorię"
                    maxLength={50}
                    onChange={(value) => {
                        form.setData('category', value);
                        form.clearErrors('category');
                    }}
                />
            </Form.Item>
            <Form.Item
                label="Sposób płatności"
                required
                validateStatus={form.errors.paymentMethod ? 'error' : undefined}
                help={form.errors.paymentMethod}
            >
                <Select
                    size="large"
                    className="w-full!"
                    value={form.data.paymentMethod}
                    options={paymentMethods.map((name) => ({
                        value: name,
                        label: name,
                    }))}
                    onChange={(value) => {
                        form.setData('paymentMethod', value);
                        form.clearErrors('paymentMethod');
                    }}
                />
            </Form.Item>
            <Form.Item
                label="Notatki"
                className="w-full!"
                help={form.errors.notes}
                validateStatus={form.errors.notes ? 'error' : undefined}
            >
                <Input.TextArea
                    className="w-full!"
                    rows={3}
                    maxLength={500}
                    placeholder="Opcjonalnie"
                    value={form.data.notes}
                    onChange={(event) =>
                        form.setData('notes', event.target.value)
                    }
                />
            </Form.Item>
        </div>
    );
}
