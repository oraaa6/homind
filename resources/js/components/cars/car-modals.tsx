import type { FormDataErrors } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { DatePicker, Form, Input, InputNumber, Modal } from 'antd';
import dayjs from 'dayjs';
import Button from '@/components/Button';
import { useFormValidation } from '@/hooks/use-form-validation';
import type { Car, CarDeadline, CarEntry } from '@/pages/cars/types';

type ModalProps = {
    car: Car;
    onSave: (
        car: Car,
        onError: (errors: Record<string, string>) => void,
    ) => void;
    onClose: () => void;
};

function CarModalActions({
    formId,
    label,
    onClose,
}: {
    formId: string;
    label: string;
    onClose: () => void;
}) {
    return (
        <div className="flex justify-end gap-2">
            <Button type="secondary" size="small" onClick={onClose}>
                Anuluj
            </Button>
            <Button type="primary" size="small" htmlType="submit" form={formId}>
                {label}
            </Button>
        </div>
    );
}

function CarModalTitle({ title, carName }: { title: string; carName: string }) {
    return (
        <div>
            <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
                {title}
            </h2>
            <p className="mt-2 text-sm font-normal text-(--button-text) sm:text-base">
                {carName}
            </p>
        </div>
    );
}

type MileageFormValues = {
    mileage: number | null;
};

function validateMileage(
    data: MileageFormValues,
): FormDataErrors<MileageFormValues> {
    const errors: FormDataErrors<MileageFormValues> = {};

    if (data.mileage === null) {
        errors.mileage = 'Podaj przebieg.';
    }

    return errors;
}

export function CarMileageModal({ car, onSave, onClose }: ModalProps) {
    const form = useForm<MileageFormValues>({
        mileage: car.mileage,
    });

    const validate = useFormValidation(form, validateMileage);

    const submit = () => {
        if (!form.processing && validate()) {
            onSave(
                {
                    ...car,
                    mileage: form.data.mileage,
                    mileageUpdatedAt: dayjs().format('YYYY-MM-DD'),
                },
                (errors) => form.setError(errors),
            );
        }
    };

    return (
        <Modal
            title={
                <CarModalTitle title="Aktualizuj przebieg" carName={car.name} />
            }
            open
            centered
            width={560}
            onCancel={onClose}
            footer={
                <CarModalActions
                    formId="car-mileage-form"
                    label="Zapisz"
                    onClose={onClose}
                />
            }
        >
            <Form
                id="car-mileage-form"
                layout="vertical"
                noValidate
                onFinish={submit}
                className="mt-5"
            >
                <Form.Item
                    label="Aktualny przebieg"
                    htmlFor="car-current-mileage"
                    required
                    validateStatus={form.errors.mileage ? 'error' : undefined}
                    help={form.errors.mileage}
                    className="mb-0!"
                >
                    <InputNumber
                        id="car-current-mileage"
                        size="large"
                        min={0}
                        precision={0}
                        addonAfter="km"
                        value={form.data.mileage}
                        status={form.errors.mileage ? 'error' : undefined}
                        aria-invalid={Boolean(form.errors.mileage)}
                        onChange={(value) => {
                            form.setData('mileage', value);
                            form.clearErrors('mileage');
                        }}
                        className="car-field w-full!"
                        rootClassName="car-number-group"
                    />
                </Form.Item>
            </Form>
        </Modal>
    );
}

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
}: ModalProps & { deadline?: CarDeadline }) {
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
        <Modal
            title={
                <CarModalTitle
                    title={deadline ? 'Edytuj termin' : 'Dodaj termin'}
                    carName={car.name}
                />
            }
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
        </Modal>
    );
}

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
}: ModalProps & { entry?: CarEntry }) {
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
        <Modal
            title={
                <CarModalTitle
                    title={entry ? 'Edytuj wpis' : 'Dodaj wpis do historii'}
                    carName={car.name}
                />
            }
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
        </Modal>
    );
}
