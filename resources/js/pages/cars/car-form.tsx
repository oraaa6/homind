import { CheckOutlined } from '@ant-design/icons';
import type { FormDataErrors } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { Form, Input, InputNumber, message } from 'antd';
import dayjs from 'dayjs';
import Button from '@/components/Button';
import DocumentMultiSelect from '@/components/documents/document-multi-select';
import SectionCard from '@/components/section-card';
import { useFormValidation } from '@/hooks/use-form-validation';
import type { DocumentOption } from '@/pages/documents/types';
import { store, update } from '@/routes/cars';
import type { Car, CarFormValues } from './types';
import { CarValues } from './types';

function validateCar(data: CarFormValues): FormDataErrors<CarFormValues> {
    const errors: FormDataErrors<CarFormValues> = {};

    if (!data.name.trim()) {
        errors.name = 'Podaj nazwę samochodu.';
    }

    if (!data.brand.trim()) {
        errors.brand = 'Podaj markę samochodu.';
    }

    if (!data.model.trim()) {
        errors.model = 'Podaj model samochodu.';
    }

    if (data.year === null) {
        errors.year = 'Podaj rocznik samochodu.';
    } else if (
        !Number.isInteger(data.year) ||
        data.year < 1900 ||
        data.year > dayjs().year() + 1
    ) {
        errors.year = `Podaj rocznik od 1900 do ${dayjs().year() + 1}.`;
    }

    if (!data.registration.trim()) {
        errors.registration = 'Podaj numer rejestracyjny samochodu.';
    }

    return errors;
}

type Props = {
    car?: Car;
    householdId: number | null;
    documents: DocumentOption[];
    initialDocumentIds: number[];
    onCancel: () => void;
};

export default function CarForm({
    car,
    householdId,
    documents,
    initialDocumentIds,
    onCancel,
}: Props) {
    const form = useForm<CarFormValues & { documentIds: number[] }>({
        name: car?.name ?? '',
        brand: car?.brand ?? '',
        model: car?.model ?? '',
        year: car?.year ?? null,
        registration: car?.registration ?? '',
        vin: car?.vin ?? '',
        mileage: car?.mileage ?? null,
        documentIds: initialDocumentIds,
    });

    const validate = useFormValidation(form, validateCar);

    const submit = () => {
        if (!form.processing && validate()) {
            const options = {
                onSuccess: () =>
                    message.success(
                        car ? 'Zmiany zapisane.' : 'Samochód dodany.',
                    ),
            };

            if (car) {
                form.put(update(Number(car.id)).url, options);
            } else {
                form.post(store().url, options);
            }
        }
    };

    return (
        <Form
            layout="vertical"
            noValidate
            onFinish={submit}
            className="space-y-5 sm:space-y-7"
        >
            <SectionCard
                number="01"
                title="Podstawowe informacje"
                className="xl:p-9"
            >
                <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2">
                    <Form.Item
                        label="Nazwa samochodu"
                        htmlFor="car-name"
                        required
                        validateStatus={form.errors.name ? 'error' : undefined}
                        help={form.errors.name}
                        className="mb-0!"
                    >
                        <Input
                            id="car-name"
                            size="large"
                            placeholder="np. Toyota Corolla Cross"
                            maxLength={150}
                            value={form.data.name}
                            status={form.errors.name ? 'error' : undefined}
                            aria-invalid={Boolean(form.errors.name)}
                            onChange={(event) => {
                                form.setData(
                                    CarValues.Name,
                                    event.target.value,
                                );
                                form.clearErrors(CarValues.Name);
                            }}
                            className="car-field w-full!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Marka"
                        htmlFor="car-brand"
                        required
                        validateStatus={form.errors.brand ? 'error' : undefined}
                        help={form.errors.brand}
                        className="mb-0!"
                    >
                        <Input
                            id="car-brand"
                            size="large"
                            placeholder="np. Toyota"
                            maxLength={100}
                            value={form.data.brand}
                            status={form.errors.brand ? 'error' : undefined}
                            aria-invalid={Boolean(form.errors.brand)}
                            onChange={(event) => {
                                form.setData(
                                    CarValues.Brand,
                                    event.target.value,
                                );
                                form.clearErrors(CarValues.Brand);
                            }}
                            className="car-field w-full!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Model"
                        htmlFor="car-model"
                        className="mb-0!"
                        required
                        validateStatus={form.errors.model ? 'error' : undefined}
                        help={form.errors.model}
                    >
                        <Input
                            id="car-model"
                            size="large"
                            placeholder="np. Corolla Cross"
                            maxLength={100}
                            value={form.data.model}
                            status={form.errors.model ? 'error' : undefined}
                            aria-invalid={Boolean(form.errors.model)}
                            onChange={(event) => {
                                form.setData(
                                    CarValues.Model,
                                    event.target.value,
                                );
                                form.clearErrors(CarValues.Model);
                            }}
                            className="car-field w-full!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Rocznik"
                        htmlFor="car-year"
                        className="mb-0!"
                        required
                        validateStatus={form.errors.year ? 'error' : undefined}
                        help={form.errors.year}
                    >
                        <InputNumber
                            id="car-year"
                            size="large"
                            min={1900}
                            max={dayjs().year() + 1}
                            precision={0}
                            placeholder="np. 2023"
                            value={form.data.year}
                            status={form.errors.year ? 'error' : undefined}
                            aria-invalid={Boolean(form.errors.year)}
                            onChange={(value) => {
                                form.setData(CarValues.Year, value);
                                form.clearErrors(CarValues.Year);
                            }}
                            className="car-field w-full!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Numer rejestracyjny"
                        htmlFor="car-registration"
                        className="mb-0!"
                        required
                        validateStatus={
                            form.errors.registration ? 'error' : undefined
                        }
                        help={form.errors.registration}
                    >
                        <Input
                            id="car-registration"
                            size="large"
                            placeholder="np. WA 12345"
                            maxLength={30}
                            value={form.data.registration}
                            status={
                                form.errors.registration ? 'error' : undefined
                            }
                            aria-invalid={Boolean(form.errors.registration)}
                            onChange={(event) => {
                                form.setData(
                                    CarValues.Registration,
                                    event.target.value,
                                );
                                form.clearErrors(CarValues.Registration);
                            }}
                            className="car-field w-full!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="VIN (opcjonalnie)"
                        htmlFor="car-vin"
                        validateStatus={form.errors.vin ? 'error' : undefined}
                        help={form.errors.vin}
                        className="mb-0!"
                    >
                        <Input
                            id="car-vin"
                            size="large"
                            maxLength={17}
                            value={form.data.vin}
                            status={form.errors.vin ? 'error' : undefined}
                            onChange={(event) => {
                                form.setData(CarValues.Vin, event.target.value);
                                form.clearErrors(CarValues.Vin);
                            }}
                            className="car-field w-full!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Aktualny przebieg"
                        htmlFor="car-mileage"
                        validateStatus={
                            form.errors.mileage ? 'error' : undefined
                        }
                        help={form.errors.mileage}
                        className="mb-0!"
                    >
                        <InputNumber
                            id="car-mileage"
                            size="large"
                            min={0}
                            precision={0}
                            addonAfter="km"
                            value={form.data.mileage}
                            status={form.errors.mileage ? 'error' : undefined}
                            onChange={(value) => {
                                form.setData(CarValues.Mileage, value);
                                form.clearErrors(CarValues.Mileage);
                            }}
                            className="car-field w-full!"
                            rootClassName="car-number-group"
                        />
                    </Form.Item>
                </div>
            </SectionCard>
            <SectionCard
                number="02"
                title="Dokumenty"
                description="Przypisz istniejące dokumenty do samochodu."
                className="xl:p-9"
            >
                <Form.Item
                    label="Dokumenty"
                    htmlFor="car-documents"
                    validateStatus={
                        form.errors.documentIds ? 'error' : undefined
                    }
                    help={form.errors.documentIds}
                    className="mb-0!"
                >
                    <DocumentMultiSelect
                        id="car-documents"
                        documents={documents.filter(
                            (document) => document.householdId === householdId,
                        )}
                        value={form.data.documentIds}
                        onChange={(ids) => form.setData('documentIds', ids)}
                    />
                </Form.Item>
                {!documents.length && (
                    <p className="mt-2 text-sm text-(--button-text)">
                        Nie masz jeszcze dokumentów do przypisania.
                    </p>
                )}
            </SectionCard>
            <SectionCard
                as="div"
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between xl:p-9"
            >
                <Button type="text" size="small" onClick={onCancel}>
                    Anuluj
                </Button>
                <Button
                    type="primary"
                    size="small"
                    htmlType="submit"
                    icon={<CheckOutlined />}
                    loading={form.processing}
                >
                    {car ? 'Zapisz zmiany' : 'Dodaj samochód'}
                </Button>
            </SectionCard>
        </Form>
    );
}
