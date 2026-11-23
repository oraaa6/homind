import {
    DeleteOutlined,
    EditOutlined,
    EllipsisOutlined,
    ShoppingCartOutlined,
} from '@ant-design/icons';
import { Head, router } from '@inertiajs/react';
import { Dropdown, Tag } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import Button from '@/components/Button';
import Heading from '@/components/heading';
import SectionCard from '@/components/section-card';
import ShoppingFormModal from '@/components/supplies/shopping-form-modal';
import ShoppingHistory from '@/components/supplies/shopping-history';
import SupplyDeleteModal from '@/components/supplies/supply-delete-modal';
import SurfaceBox from '@/components/surface-box';
import { getSupplyCategoryLabel } from '@/constants/supply-categories';
import useSupplies from '@/hooks/use-supplies';
import { supplies } from '@/routes';
import { edit } from '@/routes/supplies';
import { isShoppingItemForSupply } from './purchases';
import type { Supply } from './types';
import { getQuantityStatus, quantityStatuses } from './utils';

export default function ShowSupply({ product }: { product: Supply }) {
    const { products, shoppingItems, purchaseHistory, households } =
        useSupplies();
    const [shoppingOpen, setShoppingOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const status = quantityStatuses[getQuantityStatus(product)];

    const productPurchases = purchaseHistory.filter(
        (item) =>
            item.supplyId === product.id &&
            item.householdId === product.householdId,
    );
    const lastPurchase = productPurchases
        .filter((item) => !item.cancelledAt)
        .reduce<string | null>((latest, item) => {
            return !latest || item.purchasedAt > latest
                ? item.purchasedAt
                : latest;
        }, null);
    const shoppingQuantity = shoppingItems
        .filter((item) => isShoppingItemForSupply(item, product))
        .reduce((total, item) => total + item.quantity, 0);
    const linkedShoppingItems = shoppingItems.filter(
        (item) => item.supplyId === product.id,
    );
    const details = [
        {
            label: 'Dom',
            value:
                households.length > 1
                    ? (households.find(
                          (household) => household.id === product.householdId,
                      )?.name ?? null)
                    : null,
        },
        {
            label: 'Aktualna ilość',
            value: `${product.quantity.toLocaleString('pl-PL')} ${product.unit}`,
        },
        {
            label: 'Minimalny zapas',
            value: `${product.minimumQuantity.toLocaleString('pl-PL')} ${product.unit}`,
        },
        {
            label: 'Na liście zakupów',
            value: shoppingQuantity
                ? `${shoppingQuantity.toLocaleString('pl-PL')} ${product.unit}`
                : null,
        },
        { label: 'Kategoria', value: getSupplyCategoryLabel(product.category) },
        {
            label: 'Miejsce przechowywania',
            value: product.location.trim() || null,
        },
        {
            label: 'Data dodania',
            value: dayjs(product.createdAt).format('DD.MM.YYYY'),
        },
        {
            label: 'Ostatnio kupiono',
            value: lastPurchase
                ? dayjs(lastPurchase).format('DD.MM.YYYY')
                : null,
        },
    ].filter((detail) => detail.value !== null);

    return (
        <>
            <Head title={product.name} />
            <Heading
                title={product.name}
                description="Stan zapasów, informacje o produkcie i historia zakupów."
                backLink={{
                    href: supplies({
                        query: { household: product.householdId },
                    }).url,
                    label: 'Wróć',
                }}
                actions={
                    <Dropdown
                        trigger={['click']}
                        placement="bottomRight"
                        menu={{
                            items: [
                                {
                                    key: 'edit',
                                    label: 'Edytuj produkt',
                                    icon: <EditOutlined />,
                                    onClick: () =>
                                        router.visit(edit(product.id).url),
                                },
                                {
                                    key: 'shopping',
                                    label: 'Dodaj do zakupów',
                                    icon: <ShoppingCartOutlined />,
                                    onClick: () => setShoppingOpen(true),
                                },
                                {
                                    key: 'delete',
                                    label: 'Usuń produkt',
                                    icon: <DeleteOutlined />,
                                    onClick: () => setDeleteOpen(true),
                                },
                            ],
                        }}
                    >
                        <Button
                            type="primary"
                            size="small"
                            shape="circle"
                            icon={<EllipsisOutlined />}
                            aria-label="Więcej opcji produktu"
                            title="Więcej opcji produktu"
                        />
                    </Dropdown>
                }
            />
            <div className="flex flex-col gap-5 sm:gap-7">
                <SectionCard
                    title="Informacje o produkcie"
                    extra={
                        <Tag
                            color={status.color}
                            className="m-0! rounded-full! px-3! py-1! font-semibold!"
                        >
                            {status.label}
                        </Tag>
                    }
                >
                    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {details.map((detail) => (
                            <SurfaceBox key={detail.label}>
                                <dt className="text-xs text-(--button-text) sm:text-sm">
                                    {detail.label}
                                </dt>
                                <dd className="mt-2 text-sm font-semibold wrap-break-word text-foreground sm:text-base">
                                    {detail.value}
                                </dd>
                            </SurfaceBox>
                        ))}
                    </dl>
                    <p className="mt-4 text-xs leading-relaxed text-(--button-text)">
                        Status „Kończy się” pojawia się, gdy ilość spadnie
                        poniżej minimalnego zapasu. Przy zerowej ilości produkt
                        ma status „Brak”.
                    </p>
                    {product.notes.trim() && (
                        <SurfaceBox className="mt-4">
                            <h4 className="mb-2 text-sm font-semibold text-foreground">
                                Notatki
                            </h4>
                            <p className="text-sm wrap-break-word whitespace-pre-line text-(--button-text)">
                                {product.notes}
                            </p>
                        </SurfaceBox>
                    )}
                </SectionCard>
                {productPurchases.length > 0 && (
                    <ShoppingHistory records={productPurchases} />
                )}
            </div>
            {deleteOpen && (
                <SupplyDeleteModal
                    supply={product}
                    linkedShoppingItemsCount={linkedShoppingItems.length}
                    onClose={() => setDeleteOpen(false)}
                />
            )}
            {shoppingOpen && (
                <ShoppingFormModal
                    item={null}
                    supply={product}
                    supplies={products}
                    households={households}
                    onClose={() => setShoppingOpen(false)}
                />
            )}
        </>
    );
}

ShowSupply.layout = { breadcrumbs: [{ title: 'Zapasy', href: supplies() }] };
