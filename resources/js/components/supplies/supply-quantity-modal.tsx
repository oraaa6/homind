import AppModal from '@/components/app-modal';
import Button from '@/components/Button';
import { useFormValidation } from '@/hooks/use-form-validation';
import { formatNumber } from '@/lib/utils';
import type { Supply } from '@/pages/supplies/types';
import {
    getSupplyQuantityError,
    supplyFieldLimits,
} from '@/pages/supplies/validation';
import { update as updateSupplyQuantity } from '@/routes/supplies/quantity';
import type { FormDataErrors } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { Form, InputNumber, message } from 'antd';

type Props = {
    supply: Supply;
    onClose: () => void;
};

type SupplyQuantityForm = {
    quantity: number | null;
};

function validateSupplyQuantity(
    data: SupplyQuantityForm,
): FormDataErrors<SupplyQuantityForm> {
    const errors: FormDataErrors<SupplyQuantityForm> = {};

    const quantityError = getSupplyQuantityError(data.quantity);

    if (quantityError) {
        errors.quantity = quantityError;
    }

    return errors;
}

export default function SupplyQuantityModal({ supply, onClose }: Props) {
    const form = useForm<SupplyQuantityForm>({
        quantity: supply.quantity,
    });

    const validate = useFormValidation(form, validateSupplyQuantity);

    const submit = () => {
        if (form.processing || !validate()) {
            return;
        }

        form.patch(updateSupplyQuantity(supply.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                message.success('Zmieniono ilość produktu.');
            },
        });
    };

    return (
        <AppModal
            open
            centered
            width={560}
            onCancel={onClose}
            closable={!form.processing}
            mask={{ closable: !form.processing }}
            keyboard={!form.processing}
            destroyOnHidden
            title="Zmień ilość"
            subtitle={supply.name}
            footer={
                <div className="flex justify-end gap-2">
                    <Button
                        type="secondary"
                        size="small"
                        onClick={onClose}
                        disabled={form.processing}
                    >
                        Anuluj
                    </Button>
                    <Button
                        type="primary"
                        size="small"
                        htmlType="submit"
                        form="supply-quantity-form"
                        loading={form.processing}
                        disabled={form.data.quantity === supply.quantity}
                    >
                        Zapisz
                    </Button>
                </div>
            }
        >
            <Form
                id="supply-quantity-form"
                layout="vertical"
                noValidate
                onFinish={submit}
                className="mt-5"
            >
                <p className="mb-5 text-sm text-(--button-text)">
                    Obecnie: {formatNumber(supply.quantity)} {supply.unit}
                </p>
                <Form.Item
                    label="Nowa ilość"
                    required
                    validateStatus={form.errors.quantity ? 'error' : ''}
                    help={form.errors.quantity}
                    className="mb-0!"
                >
                    <InputNumber
                        autoFocus
                        size="large"
                        min={0}
                        max={supplyFieldLimits.quantity}
                        precision={2}
                        decimalSeparator=","
                        value={form.data.quantity}
                        suffix={supply.unit}
                        onChange={(value) => {
                            form.setData('quantity', value);
                            form.clearErrors('quantity');
                        }}
                        className="w-full! bg-tertiary!"
                    />
                </Form.Item>
            </Form>
        </AppModal>
    );
}
