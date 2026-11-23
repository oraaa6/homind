import { PlusOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { Head, router, usePage } from '@inertiajs/react';
import { Badge, Select, Tabs, Tag, message } from 'antd';
import { useState } from 'react';
import Button from '@/components/Button';
import Filters from '@/components/filters';
import Heading from '@/components/heading';
import ItemsTable from '@/components/items-table';
import Statistics from '@/components/statistics';
import ShoppingFormModal from '@/components/supplies/shopping-form-modal';
import ShoppingList from '@/components/supplies/shopping-list';
import SupplyQuantityModal from '@/components/supplies/supply-quantity-modal';
import {
    getSupplyCategoryLabel,
    supplyCategoryOptions,
} from '@/constants/supply-categories';
import useListControls, { SortValue } from '@/hooks/use-list-controls';
import useSupplies from '@/hooks/use-supplies';
import { getUrlSearchParam } from '@/lib/utils';
import { supplies as suppliesRoute } from '@/routes';
import { destroy as destroyShoppingItem } from '@/routes/shopping-items';
import { store as storeMissingShoppingItems } from '@/routes/shopping-items/missing';
import { update as toggleShoppingItem } from '@/routes/shopping-items/purchased';
import { add as addSupply, show as showSupply } from '@/routes/supplies';
import { getUnplannedSupplyQuantity } from './purchases';
import type { ShoppingItem, Supply } from './types';
import { getQuantityStatus, quantityStatuses } from './utils';

const statusSortOptions = [
    { value: SortValue.Available, label: 'W zapasie' },
    { value: SortValue.Low, label: 'Kończy się' },
    { value: SortValue.Empty, label: 'Brak' },
];
const sortOptions = [
    { value: SortValue.Name, label: 'Nazwa A–Z' },
    ...statusSortOptions,
];

export default function Supplies() {
    const {
        products: allProducts,
        shoppingItems: allShoppingItems,
        purchaseHistory: allPurchaseHistory,
        households,
    } = useSupplies();
    const { url } = usePage();
    const requestedHouseholdId = Number(getUrlSearchParam(url, 'household'));
    const [selectedHouseholdId, setSelectedHouseholdId] = useState(
        households.find((household) => household.id === requestedHouseholdId)
            ?.id ??
            households[0]?.id ??
            0,
    );
    const householdId = households.some(
        (household) => household.id === selectedHouseholdId,
    )
        ? selectedHouseholdId
        : (households[0]?.id ?? 0);
    const products = allProducts.filter(
        (product) => product.householdId === householdId,
    );
    const shoppingItems = allShoppingItems.filter(
        (item) => item.householdId === householdId,
    );
    const purchaseHistory = allPurchaseHistory.filter(
        (item) => item.householdId === householdId,
    );
    const [tab, setTab] = useState('supplies');
    const [addingMissing, setAddingMissing] = useState(false);
    const [quantitySupply, setQuantitySupply] = useState<Supply | null>(null);
    const [shoppingForm, setShoppingForm] = useState<{
        item: ShoppingItem | null;
        supply: Supply | null;
    } | null>(null);
    const controls = useListControls({
        items: products,
        initialSort: SortValue.Name,
        getFilterValue: (product) => product.category,
        getSearchText: (product) => product.name,
        getSortValue: (product, sort) => {
            if (statusSortOptions.some((option) => option.value === sort)) {
                return getQuantityStatus(product) === sort ? '1' : '0';
            }

            return product.createdAt;
        },
        pageSize: 8,
    });
    const lowStock = products.filter(
        (product) => getQuantityStatus(product) !== 'available',
    );
    const missingProducts = products.filter(
        (product) => getUnplannedSupplyQuantity(product, shoppingItems) > 0,
    );
    const filters = [
        { value: 'all', label: 'Wszystkie', count: products.length },
        ...supplyCategoryOptions.map((option) => ({
            ...option,
            count: products.filter(
                (product) => product.category === option.value,
            ).length,
        })),
    ];
    const addMissingProducts = () => {
        if (addingMissing) {
            return;
        }

        setAddingMissing(true);
        router.post(
            storeMissingShoppingItems().url,
            { householdId },
            {
                onSuccess: () => {
                    setTab('shopping');
                    message.info('Lista zakupów została zaktualizowana.');
                },
                onFinish: () => setAddingMissing(false),
            },
        );
    };

    const tableItems = controls.filteredItems.map((product) => {
        const quantityStatus = quantityStatuses[getQuantityStatus(product)];

        return {
            id: product.id,
            title: product.name,
            description: (
                <Tag className="m-0! w-fit rounded-md! bg-surface-muted! px-2! py-0.5! text-xs! font-semibold! text-(--button-text)!">
                    {getSupplyCategoryLabel(product.category)}
                </Tag>
            ),
            value: (
                <div className="flex items-center justify-end gap-2">
                    <span className="text-sm whitespace-nowrap">
                        {product.quantity.toLocaleString('pl-PL')}{' '}
                        {product.unit}
                    </span>
                    <Button
                        type="secondary"
                        size="small"
                        onClick={() => setQuantitySupply(product)}
                        aria-label={`Zmień ilość: ${product.name}`}
                    >
                        Zmień
                    </Button>
                </div>
            ),
            status: (
                <Tag
                    color={quantityStatus.color}
                    className="m-0! rounded-full! px-3! py-1! font-semibold!"
                >
                    {quantityStatus.label}
                </Tag>
            ),
            actions: (
                <div className="flex justify-end gap-2">
                    <Button
                        type="secondary"
                        size="small"
                        href={showSupply(product.id).url}
                    >
                        Szczegóły
                    </Button>
                    <Button
                        type="primary"
                        size="small"
                        shape="circle"
                        icon={<ShoppingCartOutlined />}
                        onClick={() =>
                            setShoppingForm({ item: null, supply: product })
                        }
                        aria-label={`Dodaj do zakupów: ${product.name}`}
                        title="Dodaj do zakupów"
                    />
                </div>
            ),
        };
    });

    return (
        <>
            <Head title="Zapasy" />
            <div className="flex flex-col gap-5 sm:gap-8">
                <Heading
                    title="Zapasy"
                    description="Domowe produkty i ich ilości w jednym miejscu."
                    primaryButtonProps={{
                        children: 'Dodaj produkt',
                        icon: <PlusOutlined />,
                        href: addSupply({
                            query: { household: householdId || undefined },
                        }).url,
                        disabled: !householdId,
                    }}
                    secondaryButtonProps={{
                        children: 'Dodaj braki do zakupów',
                        icon: <ShoppingCartOutlined />,
                        disabled: !missingProducts.length,
                        loading: addingMissing,
                        onClick: addMissingProducts,
                    }}
                />
                {households.length > 1 && (
                    <div className="flex flex-col gap-2 sm:max-w-sm">
                        <label
                            htmlFor="supplies-household"
                            className="text-sm font-medium"
                        >
                            Dom
                        </label>
                        <Select
                            id="supplies-household"
                            size="large"
                            value={householdId}
                            options={households.map((household) => ({
                                value: household.id,
                                label: household.name,
                            }))}
                            onChange={(value) => {
                                setSelectedHouseholdId(value);
                                setShoppingForm(null);
                                setQuantitySupply(null);
                                controls.pagination.onChange(1);
                            }}
                        />
                    </div>
                )}
                <Statistics
                    items={[
                        {
                            label: 'Wszystkie produkty',
                            value: String(products.length),
                            icon: '/icons/catalog.svg',
                            description: 'W domowych zapasach',
                        },
                        {
                            label: 'Do uzupełnienia',
                            value: String(lowStock.length),
                            icon: '/icons/trend-down.svg',
                            description: 'Kończące się lub wyczerpane',
                        },
                    ]}
                />
                <Tabs
                    activeKey={tab}
                    onChange={setTab}
                    items={[
                        {
                            key: 'supplies',
                            label: 'Produkty',
                            children: (
                                <div className="flex flex-col gap-5 sm:gap-8">
                                    <Filters
                                        options={filters}
                                        value={controls.filter}
                                        onChange={controls.onFilterChange}
                                        search={controls.searchInput}
                                        onSearchChange={
                                            controls.onSearchInputChange
                                        }
                                        onSearch={controls.onSearch}
                                        searchPlaceholder="Szukaj produktów po nazwie..."
                                        sortOptions={sortOptions}
                                        sort={controls.sort}
                                        onSortChange={controls.onSortChange}
                                    />
                                    <ItemsTable
                                        items={tableItems}
                                        valueColumnWidth={190}
                                        actionsColumnWidth={176}
                                        pagination={{
                                            ...controls.pagination,
                                            current: Math.min(
                                                controls.pagination.current,
                                                Math.max(
                                                    1,
                                                    Math.ceil(
                                                        controls.filteredItems
                                                            .length /
                                                            controls.pagination
                                                                .defaultPageSize,
                                                    ),
                                                ),
                                            ),
                                        }}
                                        locale={{
                                            emptyText: products.length
                                                ? 'Brak produktów pasujących do filtrów.'
                                                : 'Nie masz jeszcze zapasów. Dodaj pierwszy produkt.',
                                        }}
                                    />
                                </div>
                            ),
                        },
                        {
                            key: 'shopping',
                            label: (
                                <span className="flex items-center gap-2">
                                    Lista zakupów{' '}
                                    <Badge
                                        count={shoppingItems.length}
                                        showZero
                                        color="var(--primary)"
                                    />
                                </span>
                            ),
                            children: (
                                <ShoppingList
                                    key={householdId}
                                    items={shoppingItems}
                                    history={purchaseHistory}
                                    products={products}
                                    householdId={householdId}
                                    onAdd={() =>
                                        setShoppingForm({
                                            item: null,
                                            supply: null,
                                        })
                                    }
                                    onEdit={(item) =>
                                        setShoppingForm({ item, supply: null })
                                    }
                                    onToggle={(id) =>
                                        router.patch(toggleShoppingItem(id).url)
                                    }
                                    onRemove={(id) =>
                                        router.delete(
                                            destroyShoppingItem(id).url,
                                        )
                                    }
                                />
                            ),
                        },
                    ]}
                />
            </div>
            {shoppingForm && (
                <ShoppingFormModal
                    item={shoppingForm.item}
                    supply={shoppingForm.supply}
                    supplies={allProducts}
                    households={households}
                    householdId={householdId}
                    onSaved={setSelectedHouseholdId}
                    onClose={() => setShoppingForm(null)}
                />
            )}
            {quantitySupply && (
                <SupplyQuantityModal
                    supply={quantitySupply}
                    onClose={() => setQuantitySupply(null)}
                />
            )}
        </>
    );
}

Supplies.layout = {
    breadcrumbs: [{ title: 'Zapasy', href: suppliesRoute() }],
};
