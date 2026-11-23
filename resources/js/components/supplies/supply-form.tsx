import { useForm } from '@inertiajs/react';
import { Alert, Form, Input, InputNumber, Select, message } from 'antd';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import {
    SupplyCategory,
    supplyCategoryOptions,
} from '@/constants/supply-categories';
import { useFormValidation } from '@/hooks/use-form-validation';
import type {
    ShoppingItem,
    Supply,
    SupplyFormData,
} from '@/pages/supplies/types';
import {
    getSupplyUnitChangeRestriction,
    supplyUnits,
    validateSupply,
} from '@/pages/supplies/utils';
import { supplyFieldLimits } from '@/pages/supplies/validation';
import { store, update } from '@/routes/supplies';
import type { Household } from '@/types/household';

export default function SupplyForm({
    supply,
    products,
    shoppingItems,
    households,
    initialValues,
    onClose,
}: {
    supply: Supply | null;
    products: Supply[];
    shoppingItems: ShoppingItem[];
    households: Household[];
    initialValues?: Partial<SupplyFormData>;
    onClose: () => void;
}) {
    const form = useForm<SupplyFormData>({
        householdId:
            supply?.householdId ??
            (households.length === 1 ? households[0].id : 0),
        name: supply?.name ?? '',
        category: supply?.category ?? SupplyCategory.Food,
        quantity: supply?.quantity ?? 1,
        unit: supply?.unit ?? 'szt.',
        minimumQuantity: supply?.minimumQuantity ?? 1,
        location: supply?.location ?? '',
        notes: supply?.notes ?? '',
        ...initialValues,
    });
    const validate = useFormValidation(form, (data) =>
        validateSupply(data, products, supply?.id, shoppingItems, households),
    );
    const unitRestriction = getSupplyUnitChangeRestriction(
        supply,
        shoppingItems,
    );
    const submit = () => {
        if (form.processing) {
            return;
        }

        if (validate()) {
            form.transform((data) => ({
                ...data,
                name: data.name.trim(),
                location: data.location.trim(),
                notes: data.notes.trim(),
            }));
            const options = {
                onSuccess: () =>
                    message.success(
                        supply ? 'Zapisano produkt.' : 'Dodano produkt.',
                    ),
            };

            if (supply) {
                form.put(update(supply.id).url, options);
            } else {
                form.post(store().url, options);
            }
        }
    };

    return (
        <Form
            id="supply-form"
            layout="vertical"
            noValidate
            onFinish={submit}
            className="space-y-5 sm:space-y-7"
        >
            <SectionCard number="01" title="Informacje o produkcie">
                {households.length > 1 && (
                    <Form.Item
                        label="Dom"
                        required={!supply}
                        validateStatus={form.errors.householdId ? 'error' : ''}
                        help={
                            form.errors.householdId ??
                            (supply
                                ? 'Aby mieć ten produkt w innym domu, dodaj go tam osobno.'
                                : undefined)
                        }
                    >
                        <Select
                            size="large"
                            placeholder="Wybierz dom"
                            value={form.data.householdId || undefined}
                            disabled={!!supply}
                            options={households.map((household) => ({
                                value: household.id,
                                label: household.name,
                            }))}
                            onChange={(value) => {
                                form.setData('householdId', value);
                                form.clearErrors('householdId', 'name');
                            }}
                        />
                    </Form.Item>
                )}
                {households.length <= 1 && form.errors.householdId && (
                    <Alert
                        type="error"
                        title={form.errors.householdId}
                        showIcon
                        className="mb-5"
                    />
                )}
                <Form.Item
                    label="Nazwa produktu"
                    required
                    validateStatus={form.errors.name ? 'error' : ''}
                    help={form.errors.name}
                >
                    <Input
                        autoFocus
                        size="large"
                        maxLength={supplyFieldLimits.name}
                        value={form.data.name}
                        onChange={(event) => {
                            form.setData('name', event.target.value);
                            form.clearErrors('name');
                        }}
                        placeholder="np. Mleko owsiane"
                        className="bg-tertiary!"
                    />
                </Form.Item>
                <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                    <Form.Item
                        label="Kategoria"
                        required
                        validateStatus={form.errors.category ? 'error' : ''}
                        help={form.errors.category}
                    >
                        <Select
                            size="large"
                            value={form.data.category}
                            options={supplyCategoryOptions}
                            onChange={(value) => {
                                form.setData('category', value);
                                form.clearErrors('category');
                            }}
                        />
                    </Form.Item>
                    <Form.Item
                        label="Jednostka"
                        required
                        validateStatus={form.errors.unit ? 'error' : ''}
                        help={form.errors.unit}
                        extra={unitRestriction}
                    >
                        <Select
                            size="large"
                            value={form.data.unit}
                            disabled={Boolean(unitRestriction)}
                            options={supplyUnits.map((value) => ({
                                value,
                                label: value,
                            }))}
                            onChange={(value) => {
                                form.setData('unit', value);
                                form.clearErrors('name', 'unit');
                            }}
                        />
                    </Form.Item>
                    <Form.Item
                        label="Aktualna ilość"
                        required
                        validateStatus={form.errors.quantity ? 'error' : ''}
                        help={form.errors.quantity}
                    >
                        <InputNumber
                            size="large"
                            min={0}
                            precision={2}
                            value={form.data.quantity}
                            onChange={(value) => {
                                form.setData('quantity', value ?? 0);
                                form.clearErrors('quantity');
                            }}
                            className="w-full! bg-tertiary!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Minimalny zapas"
                        required
                        validateStatus={
                            form.errors.minimumQuantity ? 'error' : ''
                        }
                        help={form.errors.minimumQuantity}
                        extra="Poniżej tej ilości pojawi się status „Kończy się”."
                    >
                        <InputNumber
                            size="large"
                            min={0}
                            precision={2}
                            value={form.data.minimumQuantity}
                            onChange={(value) => {
                                form.setData('minimumQuantity', value ?? 0);
                                form.clearErrors('minimumQuantity');
                            }}
                            className="w-full! bg-tertiary!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Miejsce przechowywania"
                        validateStatus={form.errors.location ? 'error' : ''}
                        help={form.errors.location}
                    >
                        <Input
                            size="large"
                            maxLength={supplyFieldLimits.location}
                            value={form.data.location}
                            onChange={(event) => {
                                form.setData('location', event.target.value);
                                form.clearErrors('location');
                            }}
                            placeholder="np. Kuchnia · szafka"
                            className="bg-tertiary!"
                        />
                    </Form.Item>
                </div>
                <Form.Item
                    label="Notatki"
                    validateStatus={form.errors.notes ? 'error' : ''}
                    help={form.errors.notes}
                    className="mb-0!"
                >
                    <Input.TextArea
                        rows={3}
                        maxLength={supplyFieldLimits.notes}
                        value={form.data.notes}
                        onChange={(event) => {
                            form.setData('notes', event.target.value);
                            form.clearErrors('notes');
                        }}
                        placeholder="Opcjonalnie"
                        className="bg-tertiary!"
                    />
                </Form.Item>
            </SectionCard>
            <SectionCard
                as="div"
                className="flex flex-wrap items-center justify-between gap-3"
            >
                <Button
                    type="text"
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
                    disabled={!households.length}
                    loading={form.processing}
                >
                    {supply ? 'Zapisz zmiany' : 'Dodaj produkt'}
                </Button>
            </SectionCard>
        </Form>
    );
}
