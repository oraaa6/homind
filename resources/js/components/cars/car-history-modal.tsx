import { useForm } from '@inertiajs/react';
import { DatePicker, Form, InputNumber } from 'antd';
import Input from 'antd/lib/input';
import dayjs from 'dayjs';
import type { FormDataErrors } from 'node_modules/@inertiajs/core/types/types';
import { useFormValidation } from '@/hooks/use-form-validation';
import type { Car, CarEntry } from '@/pages/cars/types';
import AppModal from '../app-modal';
import CarModalActions from './car-modal-actions';

type Props = {
    car: Car;
    onSave: (
        car: Car,
        onError: (errors: Record<string, string>) => void,
    ) => void;
    onClose: () => void;
};

type HistoryFormData = {
    name: string;
    date: string;
    mileage: number | null;
    cost: number | null;
    notes: string;
};

function validateHistory(
    data: HistoryFormData,
): FormDataErrors<HistoryFormData> {
    const errors: FormDataErrors<HistoryFormData> = {};

    if (!data.name.trim()) {
        errors.name = 'Podaj nazwę wpisu.';
    }

    if (!data.date) {
        errors.date = 'Podaj datę.';
    }

    return errors;
}
export function CarHistoryModal({
    car,
    entry,
    onSave,
    onClose,
}: Props & { entry?: CarEntry }) {
    const form = useForm<HistoryFormData>({
        name: entry?.name ?? '',
        date: entry?.date ?? '',
        mileage: entry?.mileage ?? null,
        cost: entry?.cost ?? null,
        notes: entry?.notes ?? '',
    });

    const validate = useFormValidation(form, validateHistory);

    const submit = () => {
        if (!form.processing && validate()) {
            const next: CarEntry = {
                id: entry?.id ?? 'new',
                name: form.data.name.trim(),
                date: form.data.date,
                sourceDeadlineId: entry?.sourceDeadlineId,
                mileage: form.data.mileage,
                cost: form.data.cost,
                notes: form.data.notes.trim(),
            };

            onSave(
                {
                    ...car,
                    history: entry
                        ? car.history.map((item) =>
                              item.id === entry.id ? next : item,
                          )
                        : [...car.history, next],
                },
                (errors) => form.setError(errors),
            );
        }
    };

    return (
        <AppModal
            title={entry ? 'Edytuj wpis' : 'Dodaj wpis do historii'}
            subtitle={car.name}
            open
            centered
            width={560}
            onCancel={onClose}
            footer={
                <CarModalActions
                    formId="car-history-form"
                    label={entry ? 'Zapisz' : 'Dodaj'}
                    onClose={onClose}
                />
            }
        >
            <Form
                id="car-history-form"
                layout="vertical"
                noValidate
                onFinish={submit}
                className="mt-5 space-y-5"
            >
                <Form.Item
                    label="Co zrobiono?"
                    htmlFor="car-history-name"
                    required
                    validateStatus={form.errors.name ? 'error' : undefined}
                    help={form.errors.name}
                    className="mb-0!"
                >
                    <Input
                        id="car-history-name"
                        size="large"
                        placeholder="np. Przegląd, wymiana opon, naprawa"
                        value={form.data.name}
                        status={form.errors.name ? 'error' : undefined}
                        aria-invalid={Boolean(form.errors.name)}
                        onChange={(event) => {
                            form.setData('name', event.target.value);
                            form.clearErrors('name');
                        }}
                        className="car-field w-full!"
                    />
                </Form.Item>
                <Form.Item
                    label="Data"
                    htmlFor="car-history-date"
                    required
                    validateStatus={form.errors.date ? 'error' : undefined}
                    help={form.errors.date}
                    className="mb-0!"
                >
                    <DatePicker
                        id="car-history-date"
                        size="large"
                        format="DD.MM.YYYY"
                        placeholder="Wybierz datę"
                        value={form.data.date ? dayjs(form.data.date) : null}
                        status={form.errors.date ? 'error' : undefined}
                        aria-invalid={Boolean(form.errors.date)}
                        onChange={(date) => {
                            form.setData(
                                'date',
                                date?.format('YYYY-MM-DD') ?? '',
                            );
                            form.clearErrors('date');
                        }}
                        className="car-field w-full!"
                    />
                </Form.Item>
                <Form.Item
                    label="Przebieg"
                    htmlFor="car-history-mileage"
                    validateStatus={form.errors.mileage ? 'error' : undefined}
                    help={form.errors.mileage}
                    className="mb-0!"
                >
                    <InputNumber
                        id="car-history-mileage"
                        size="large"
                        min={0}
                        precision={0}
                        addonAfter="km"
                        value={form.data.mileage}
                        status={form.errors.mileage ? 'error' : undefined}
                        onChange={(value) => {
                            form.setData('mileage', value);
                            form.clearErrors('mileage');
                        }}
                        className="car-field w-full!"
                        rootClassName="car-number-group"
                    />
                </Form.Item>
                <Form.Item
                    label="Koszt"
                    htmlFor="car-history-cost"
                    validateStatus={form.errors.cost ? 'error' : undefined}
                    help={form.errors.cost}
                    className="mb-0!"
                >
                    <InputNumber
                        id="car-history-cost"
                        size="large"
                        min={0}
                        precision={2}
                        addonAfter="zł"
                        value={form.data.cost}
                        status={form.errors.cost ? 'error' : undefined}
                        onChange={(value) => {
                            form.setData('cost', value);
                            form.clearErrors('cost');
                        }}
                        className="car-field w-full!"
                        rootClassName="car-number-group"
                    />
                </Form.Item>
                <Form.Item
                    label="Notatka"
                    htmlFor="car-history-notes"
                    validateStatus={form.errors.notes ? 'error' : undefined}
                    help={form.errors.notes}
                    className="mb-0!"
                >
                    <Input.TextArea
                        id="car-history-notes"
                        size="large"
                        rows={3}
                        value={form.data.notes}
                        status={form.errors.notes ? 'error' : undefined}
                        onChange={(event) => {
                            form.setData('notes', event.target.value);
                            form.clearErrors('notes');
                        }}
                        className="car-field w-full!"
                    />
                </Form.Item>
            </Form>
        </AppModal>
    );
}
