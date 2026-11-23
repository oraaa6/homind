import { useForm } from '@inertiajs/react';
import { Alert, Form, Input, InputNumber, Modal, Select, message } from 'antd';
import Button from '@/components/Button';
import { useFormValidation } from '@/hooks/use-form-validation';
import type {
    ShoppingFormData,
    ShoppingItem,
    Supply,
} from '@/pages/supplies/types';
import { supplyUnits, validateShoppingItem } from '@/pages/supplies/utils';
import { supplyFieldLimits } from '@/pages/supplies/validation';
import { store, update } from '@/routes/shopping-items';
import type { Household } from '@/types/household';

export default function ShoppingFormModal({
    item,
    supply,
    supplies,
    households,
    householdId,
    onSaved,
    onClose,
}: {
    item: ShoppingItem | null;
    supply: Supply | null;
    supplies: Supply[];
    households: Household[];
    householdId?: number;
    onSaved?: (householdId: number) => void;
    onClose: () => void;
}) {
    const form = useForm<ShoppingFormData>({
        householdId:
            item?.householdId ??
            supply?.householdId ??
            householdId ??
            (households.length === 1 ? households[0].id : 0),
        supplyId: item?.supplyId ?? supply?.id ?? null,
        name: item?.name ?? supply?.name ?? '',
        quantity: item?.quantity ?? null,
        unit: item?.unit ?? supply?.unit ?? 'szt.',
    });
    const validate = useFormValidation(form, (data) =>
        validateShoppingItem(data, households, supplies),
    );
    const householdSupplies = supplies.filter(
        (product) => product.householdId === form.data.householdId,
    );

    return (
        <Modal
            open
            centered
            width={720}
            closable={!form.processing}
            mask={{ closable: !form.processing }}
            keyboard={!form.processing}
            title={
                <div>
                    <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
                        {item
                            ? 'Edytuj pozycję zakupów'
                            : 'Dodaj do listy zakupów'}
                    </h2>
                    {(item || supply) && (
                        <p className="mt-2 text-sm font-normal text-(--button-text) sm:text-base">
                            Produkt:{' '}
                            <strong>{item?.name ?? supply?.name}</strong>
                        </p>
                    )}
                </div>
            }
            onCancel={onClose}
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
                        form="shopping-form"
                        disabled={!households.length}
                        loading={form.processing}
                    >
                        {item ? 'Zapisz zmiany' : 'Dodaj do listy'}
                    </Button>
                </div>
            }
        >
            <Form
                id="shopping-form"
                layout="vertical"
                noValidate
                className="mt-5"
                onFinish={() => {
                    if (form.processing) {
                        return;
                    }

                    if (validate()) {
                        form.transform((data) => ({
                            ...data,
                            name: data.name.trim(),
                        }));
                        const options = {
                            onSuccess: () => {
                                onSaved?.(form.data.householdId);
                                onClose();
                                message.success(
                                    item
                                        ? 'Zapisano zmiany na liście zakupów.'
                                        : 'Dodano do listy zakupów lub zwiększono zaplanowaną ilość.',
                                );
                            },
                        };

                        if (item) {
                            form.put(update(item.id).url, options);
                        } else {
                            form.post(store().url, options);
                        }
                    }
                }}
            >
                {households.length > 1 && (
                    <Form.Item
                        label="Dom"
                        required
                        validateStatus={form.errors.householdId ? 'error' : ''}
                        help={form.errors.householdId}
                    >
                        <Select
                            size="large"
                            placeholder="Wybierz dom"
                            value={form.data.householdId || undefined}
                            disabled={Boolean(supply || item)}
                            options={households.map((household) => ({
                                value: household.id,
                                label: household.name,
                            }))}
                            onChange={(value) => {
                                form.setData((data) => ({
                                    ...data,
                                    householdId: value,
                                    supplyId: null,
                                    name: '',
                                    unit: 'szt.',
                                    quantity: null,
                                }));
                                form.clearErrors();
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
                {!item && (
                    <Form.Item
                        label="Produkt z zapasów"
                        validateStatus={form.errors.supplyId ? 'error' : ''}
                        help={form.errors.supplyId}
                        extra="Możesz też wpisać poniżej nowy produkt."
                    >
                        <Select
                            size="large"
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            placeholder="Wybierz produkt (opcjonalnie)"
                            value={form.data.supplyId}
                            disabled={!form.data.householdId}
                            options={householdSupplies.map((product) => ({
                                value: product.id,
                                label: product.name,
                            }))}
                            onChange={(id) => {
                                const product = householdSupplies.find(
                                    (entry) => entry.id === id,
                                );
                                form.setData({
                                    householdId: form.data.householdId,
                                    supplyId: product?.id ?? null,
                                    name: product?.name ?? '',
                                    unit: product?.unit ?? 'szt.',
                                    quantity: null,
                                });
                                form.clearErrors();
                            }}
                        />
                    </Form.Item>
                )}
                <Form.Item
                    label="Nazwa produktu"
                    required
                    validateStatus={
                        form.errors.name || (item && form.errors.supplyId)
                            ? 'error'
                            : ''
                    }
                    help={
                        form.errors.name ||
                        (item ? form.errors.supplyId : undefined)
                    }
                >
                    <Input
                        size="large"
                        maxLength={supplyFieldLimits.name}
                        value={form.data.name}
                        onChange={(event) => {
                            form.setData((data) => ({
                                ...data,
                                name: event.target.value,
                                supplyId: null,
                            }));
                            form.clearErrors('name', 'supplyId');
                        }}
                        className="bg-tertiary!"
                    />
                </Form.Item>
                <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                    <Form.Item
                        label="Ilość do kupienia"
                        required
                        validateStatus={form.errors.quantity ? 'error' : ''}
                        help={form.errors.quantity}
                    >
                        <InputNumber
                            size="large"
                            min={0.01}
                            precision={2}
                            value={form.data.quantity}
                            onChange={(value) => {
                                form.setData('quantity', value);
                                form.clearErrors('quantity');
                            }}
                            className="w-full! bg-tertiary!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Jednostka"
                        required
                        validateStatus={form.errors.unit ? 'error' : ''}
                        help={form.errors.unit}
                    >
                        <Select
                            size="large"
                            value={form.data.unit}
                            options={supplyUnits.map((value) => ({
                                value,
                                label: value,
                            }))}
                            onChange={(value) => {
                                form.setData((data) => ({
                                    ...data,
                                    unit: value,
                                    supplyId: null,
                                }));
                                form.clearErrors('unit', 'supplyId');
                            }}
                        />
                    </Form.Item>
                </div>
            </Form>
        </Modal>
    );
}
