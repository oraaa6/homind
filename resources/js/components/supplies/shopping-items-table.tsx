import { DeleteOutlined } from '@ant-design/icons';
import type { InertiaFormProps } from '@inertiajs/react';
import { Checkbox, Form, InputNumber, Popconfirm, Tag } from 'antd';
import Button from '@/components/Button';
import Filters from '@/components/filters';
import ItemsTable from '@/components/items-table';
import { listSortOptions } from '@/hooks/use-list-controls';
import type useListControls from '@/hooks/use-list-controls';
import { getPurchasedQuantity } from '@/pages/supplies/purchases';
import type { PurchaseFormData, ShoppingItem } from '@/pages/supplies/types';

export default function ShoppingItemsTable({
    items,
    form,
    controls,
    onEdit,
    onToggle,
    onRemove,
}: {
    items: ShoppingItem[];
    form: InertiaFormProps<PurchaseFormData>;
    controls: ReturnType<typeof useListControls<ShoppingItem>>;
    onEdit: (item: ShoppingItem) => void;
    onToggle: (id: string) => void;
    onRemove: (id: string) => void;
}) {
    const tableItems = controls.filteredItems.map((item) => ({
        id: item.id,
        title: (
            <Checkbox
                checked={item.purchased}
                onChange={() => {
                    const quantities = { ...form.data.quantities };
                    delete quantities[item.id];
                    form.setData('quantities', quantities);
                    form.clearErrors('quantities', `quantities.${item.id}`);
                    onToggle(item.id);
                }}
                aria-label={`${item.purchased ? 'Oznacz jako do kupienia' : 'Oznacz jako kupione'}: ${item.name}`}
            >
                <span
                    className={
                        item.purchased
                            ? 'text-(--button-text) line-through'
                            : 'font-semibold'
                    }
                >
                    {item.name}
                </span>
            </Checkbox>
        ),
        value: (
            <div className="flex flex-col items-start gap-1.5 xl:items-end">
                {item.purchased ? (
                    <>
                        <Form.Item
                            validateStatus={
                                form.errors[`quantities.${item.id}`]
                                    ? 'error'
                                    : ''
                            }
                            help={form.errors[`quantities.${item.id}`]}
                            className="mb-0!"
                        >
                            <div className="flex items-center gap-3 rounded-xl bg-tertiary px-3 py-2">
                                <label
                                    htmlFor={`purchase-quantity-${item.id}`}
                                    className="text-xs font-medium whitespace-nowrap text-(--button-text)"
                                >
                                    Kupiono
                                </label>
                                <InputNumber
                                    id={`purchase-quantity-${item.id}`}
                                    variant="borderless"
                                    aria-label={`Kupiono: ${item.name}`}
                                    min={0.01}
                                    precision={2}
                                    value={getPurchasedQuantity(
                                        item,
                                        form.data.quantities,
                                    )}
                                    suffix={item.unit}
                                    className="w-28! rounded-lg! bg-(--white)! [&_input]:font-semibold!"
                                    onChange={(quantity) => {
                                        form.setData('quantities', {
                                            ...form.data.quantities,
                                            [item.id]: quantity,
                                        });
                                        form.clearErrors(
                                            'quantities',
                                            `quantities.${item.id}`,
                                        );
                                    }}
                                />
                            </div>
                        </Form.Item>
                        <span className="text-xs font-normal whitespace-nowrap text-(--button-text)">
                            Planowano: {item.quantity.toLocaleString('pl-PL')}{' '}
                            {item.unit}
                        </span>
                    </>
                ) : (
                    <span className="text-sm whitespace-nowrap">
                        Do kupienia: {item.quantity.toLocaleString('pl-PL')}{' '}
                        {item.unit}
                    </span>
                )}
            </div>
        ),
        status: (
            <Tag
                color={item.purchased ? 'success' : 'warning'}
                className="m-0! rounded-full! px-3! py-1! font-semibold!"
            >
                {item.purchased ? 'Kupione' : 'Do kupienia'}
            </Tag>
        ),
        actions: (
            <div className="flex shrink-0 items-center justify-end gap-2">
                <Popconfirm
                    title="Usunąć pozycję z listy?"
                    description={item.name}
                    okText="Usuń"
                    cancelText="Anuluj"
                    cancelButtonProps={{ type: 'text' }}
                    onConfirm={() => onRemove(item.id)}
                >
                    <Button
                        type="text"
                        size="small"
                        shape="circle"
                        icon={<DeleteOutlined />}
                        aria-label={`Usuń z listy: ${item.name}`}
                        title="Usuń z listy"
                    />
                </Popconfirm>
                <Button
                    type="secondary"
                    size="small"
                    onClick={() => onEdit(item)}
                    aria-label={`Szczegóły pozycji: ${item.name}`}
                >
                    Szczegóły
                </Button>
            </div>
        ),
    }));

    return (
        <>
            <Filters
                options={[
                    {
                        value: 'all',
                        label: 'Wszystkie',
                        count: items.length,
                    },
                ]}
                value={controls.filter}
                onChange={controls.onFilterChange}
                search={controls.searchInput}
                onSearchChange={controls.onSearchInputChange}
                onSearch={controls.onSearch}
                searchPlaceholder="Szukaj na liście zakupów..."
                sortOptions={listSortOptions}
                sort={controls.sort}
                onSortChange={controls.onSortChange}
            />
            <ItemsTable
                items={tableItems}
                valueColumnWidth={240}
                actionsColumnWidth={176}
                pagination={{
                    ...controls.pagination,
                    current: Math.min(
                        controls.pagination.current,
                        Math.max(
                            1,
                            Math.ceil(
                                controls.filteredItems.length /
                                    controls.pagination.defaultPageSize,
                            ),
                        ),
                    ),
                }}
                locale={{
                    emptyText: items.length
                        ? 'Brak pozycji pasujących do wyszukiwania.'
                        : 'Twoja lista zakupów jest pusta. Dodaj pierwszą pozycję lub wybierz produkt z zapasów.',
                }}
            />
        </>
    );
}
