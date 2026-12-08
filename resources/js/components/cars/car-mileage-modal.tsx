import type { FormDataErrors } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { Form, InputNumber } from 'antd';
import dayjs from 'dayjs';
import AppModal from '@/components/app-modal';
import { useFormValidation } from '@/hooks/use-form-validation';
import type { Car } from '@/pages/cars/types';
import CarModalActions from './car-modal-actions';

type ModalProps = {
    car: Car;
    onSave: (
        car: Car,
        onError: (errors: Record<string, string>) => void,
    ) => void;
    onClose: () => void;
};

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
        <AppModal
            title="Aktualizuj przebieg"
            subtitle={car.name}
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
        </AppModal>
    );
}
