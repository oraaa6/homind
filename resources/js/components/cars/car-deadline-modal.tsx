import { useForm } from '@inertiajs/react';
import { DatePicker, Form, Input, InputNumber } from 'antd';
import dayjs from 'dayjs';
import type { FormDataErrors } from 'node_modules/@inertiajs/core/types/types';
import { useFormValidation } from '@/hooks/use-form-validation';
import type { Car, CarDeadline } from '@/pages/cars/types';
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

type DeadlineFormData = {
    name: string;
    dueDate: string;
    dueMileage: number | null;
};

function validateDeadline(
    data: DeadlineFormData,
): FormDataErrors<DeadlineFormData> {
    const errors: FormDataErrors<DeadlineFormData> = {};

    if (!data.name.trim()) {
        errors.name = 'Podaj nazwę terminu.';
    }

    if (!data.dueDate.trim()) {
        errors.dueDate = 'Podaj datę terminu.';
    }

    return errors;
}

export function CarDeadlineModal({
    car,
    deadline,
    onSave,
    onClose,
}: Props & { deadline?: CarDeadline }) {
    const form = useForm<DeadlineFormData>({
        name: deadline?.name ?? '',
        dueDate: deadline?.dueDate ?? '',
        dueMileage: deadline?.dueMileage ?? null,
    });

    const validate = useFormValidation(form, validateDeadline);

    const submit = () => {
        if (!form.processing && validate()) {
            const next: CarDeadline = {
                id: deadline?.id ?? 'new',
                name: form.data.name.trim(),
                dueDate: form.data.dueDate,
                dueMileage: form.data.dueMileage,
            };

            onSave(
                {
                    ...car,
                    deadlines: deadline
                        ? car.deadlines.map((item) =>
                              item.id === deadline.id ? next : item,
                          )
                        : [...car.deadlines, next],
                },
                (errors) => form.setError(errors),
            );
        }
    };

    return (
        <AppModal
            title={deadline ? 'Edytuj termin' : 'Dodaj termin'}
            subtitle={car.name}
            open
            centered
            width={560}
            onCancel={onClose}
            footer={
                <CarModalActions
                    formId="car-deadline-form"
                    label={deadline ? 'Zapisz' : 'Dodaj'}
                    onClose={onClose}
                />
            }
        >
            <Form
                id="car-deadline-form"
                layout="vertical"
                noValidate
                onFinish={submit}
                className="mt-5 space-y-5"
            >
                <Form.Item
                    label="Nazwa"
                    htmlFor="car-deadline-name"
                    required
                    validateStatus={form.errors.name ? 'error' : undefined}
                    help={form.errors.name}
                    className="mb-0!"
                >
                    <Input
                        id="car-deadline-name"
                        size="large"
                        placeholder="np. Ubezpieczenie OC, badanie techniczne, serwis"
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
                    htmlFor="car-deadline-date"
                    required
                    validateStatus={form.errors.dueDate ? 'error' : undefined}
                    help={form.errors.dueDate}
                    className="mb-0!"
                >
                    <DatePicker
                        id="car-deadline-date"
                        size="large"
                        format="DD.MM.YYYY"
                        placeholder="Wybierz datę"
                        value={
                            form.data.dueDate ? dayjs(form.data.dueDate) : null
                        }
                        status={form.errors.dueDate ? 'error' : undefined}
                        aria-invalid={Boolean(form.errors.dueDate)}
                        onChange={(date) => {
                            form.setData(
                                'dueDate',
                                date?.format('YYYY-MM-DD') ?? '',
                            );
                            form.clearErrors('dueDate');
                        }}
                        className="car-field w-full!"
                    />
                </Form.Item>
                <Form.Item
                    label="Przebieg"
                    htmlFor="car-deadline-mileage"
                    validateStatus={
                        form.errors.dueMileage ? 'error' : undefined
                    }
                    help={form.errors.dueMileage}
                    className="mb-0!"
                >
                    <InputNumber
                        id="car-deadline-mileage"
                        size="large"
                        min={0}
                        precision={0}
                        addonAfter="km"
                        value={form.data.dueMileage}
                        status={form.errors.dueMileage ? 'error' : undefined}
                        onChange={(value) => {
                            form.setData('dueMileage', value);
                            form.clearErrors('dueMileage');
                        }}
                        className="car-field w-full!"
                        rootClassName="car-number-group"
                    />
                </Form.Item>
            </Form>
        </AppModal>
    );
}
