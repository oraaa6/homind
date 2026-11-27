import { DownloadOutlined, PlusOutlined } from '@ant-design/icons';
import type { FormDataErrors } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { Form, Progress, Tabs, message } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import PurchaseConfirmation from '@/components/supplies/purchase-confirmation';
import ShoppingHistory from '@/components/supplies/shopping-history';
import ShoppingItemsTable from '@/components/supplies/shopping-items-table';
import { useFormValidation } from '@/hooks/use-form-validation';
import useListControls from '@/hooks/use-list-controls';
import {
    getPurchasedQuantity,
    groupPurchaseHistory,
} from '@/pages/supplies/purchases';
import type {
    PurchaseFormData,
    PurchaseRecord,
    ShoppingItem,
    Supply,
} from '@/pages/supplies/types';
import {
    exportPurchaseHistory,
    exportShoppingList,
} from '@/pages/supplies/utils';
import {
    getPurchaseDateError,
    getSupplyQuantityError,
    supplyFieldLimits,
} from '@/pages/supplies/validation';
import { store as storePurchase } from '@/routes/purchases';

function validateShoppingList(
    data: PurchaseFormData,
    selected: ShoppingItem[],
): FormDataErrors<PurchaseFormData> {
    const errors: FormDataErrors<PurchaseFormData> = {};

    const dateError = getPurchaseDateError(data.purchasedAt);

    if (dateError) {
        errors.purchasedAt = dateError;
    }

    if (data.store.length > supplyFieldLimits.store) {
        errors.store = `Nazwa sklepu może mieć maksymalnie ${supplyFieldLimits.store} znaków.`;
    }

    for (const item of selected) {
        const quantity = getPurchasedQuantity(item, data.quantities);
        const error = getSupplyQuantityError(quantity, 0.01);

        if (error) {
            errors[`quantities.${item.id}`] = error;
            errors.quantities ??= `Popraw kupioną ilość produktu „${item.name}”. ${error}`;
        }
    }

    return errors;
}

type Props = {
    items: ShoppingItem[];
    history: PurchaseRecord[];
    products: Supply[];
    householdId: number;
    onAdd: () => void;
    onEdit: (item: ShoppingItem) => void;
    onToggle: (id: string) => void;
    onRemove: (id: string) => void;
};

export default function ShoppingList({
    items,
    history,
    products,
    householdId,
    onAdd,
    onEdit,
    onToggle,
    onRemove,
}: Props) {
    const [view, setView] = useState('active');
    const form = useForm<PurchaseFormData>({
        householdId,
        quantities: {},
        store: '',
        purchasedAt: dayjs().format('YYYY-MM-DD'),
    });
    const isHistory = view === 'history';
    const selected = items.filter((item) => item.purchased);
    const controls = useListControls({
        items,
        getFilterValue: () => 'all',
        getSearchText: (item) => item.name,
        pageSize: 8,
    });

    const validate = useFormValidation(form, (data) =>
        validateShoppingList(data, selected),
    );

    const confirm = () => {
        if (form.processing || !selected.length || !validate()) {
            return;
        }

        const quantities: Record<string, number> = {};

        for (const item of selected) {
            quantities[item.id] = getPurchasedQuantity(
                item,
                form.data.quantities,
            )!;
        }

        form.transform((data) => ({
            ...data,
            quantities,
            store: data.store.trim(),
        }));
        form.post(storePurchase().url, {
            onSuccess: () => {
                form.setData({
                    householdId,
                    quantities: {},
                    store: '',
                    purchasedAt: dayjs().format('YYYY-MM-DD'),
                });
                message.success(
                    'Zakupy zatwierdzone. Zapasy zostały uzupełnione.',
                );
            },
        });
    };

    return (
        <Form
            layout="vertical"
            noValidate
            onFinish={confirm}
            className="flex flex-col gap-5 sm:gap-8"
        >
            <SectionCard
                title={isHistory ? 'Historia zakupów' : 'Lista zakupów'}
                description={
                    isHistory
                        ? 'Przeglądaj zatwierdzone zakupy. Eksport TXT zawiera całą historię ze sklepami, datami i kupionymi ilościami.'
                        : 'Zaznacz kupione produkty, wpisz faktyczną ilość i na koniec zatwierdź zakupy. Eksport TXT zawiera całą bieżącą listę.'
                }
                extra={
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="secondary"
                            size="small"
                            icon={<DownloadOutlined />}
                            disabled={
                                isHistory ? !history.length : !items.length
                            }
                            onClick={() =>
                                isHistory
                                    ? exportPurchaseHistory(history)
                                    : exportShoppingList(items)
                            }
                        >
                            {isHistory
                                ? 'Eksportuj historię TXT'
                                : 'Eksportuj listę TXT'}
                        </Button>
                        {!isHistory && (
                            <Button
                                type="primary"
                                size="small"
                                icon={<PlusOutlined />}
                                onClick={onAdd}
                            >
                                Dodaj pozycję
                            </Button>
                        )}
                    </div>
                }
            >
                {!isHistory && (
                    <div className="flex flex-col gap-2 sm:max-w-lg">
                        <p className="text-sm text-(--button-text)">
                            Kupione, do zatwierdzenia:{' '}
                            <strong>
                                {selected.length} z {items.length}
                            </strong>
                        </p>
                        <Progress
                            percent={
                                items.length
                                    ? Math.round(
                                          (selected.length / items.length) *
                                              100,
                                      )
                                    : 0
                            }
                            strokeColor="var(--primary)"
                        />
                        <p className="text-xs text-(--button-text)">
                            Samo zaznaczenie nie zmienia zapasów. Produkty
                            pozostaną na liście do zatwierdzenia.
                        </p>
                    </div>
                )}
            </SectionCard>
            <Tabs
                activeKey={view}
                onChange={(value) => {
                    setView(value);
                    controls.pagination.onChange(1);
                }}
                items={[
                    {
                        key: 'active',
                        label: `Do rozliczenia (${items.length})`,
                    },
                    {
                        key: 'history',
                        label: `Historia zakupów (${groupPurchaseHistory(history).length})`,
                    },
                ]}
            />
            {isHistory ? (
                <ShoppingHistory
                    records={history}
                    products={products}
                    canUndo
                />
            ) : (
                <>
                    <ShoppingItemsTable
                        items={items}
                        form={form}
                        controls={controls}
                        onEdit={onEdit}
                        onToggle={onToggle}
                        onRemove={onRemove}
                    />
                    <PurchaseConfirmation
                        form={form}
                        selectedCount={selected.length}
                    />
                </>
            )}
        </Form>
    );
}
