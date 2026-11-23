import type {
    PurchaseFormData,
    PurchaseHistoryGroup,
    PurchaseRecord,
    ShoppingFormData,
    ShoppingItem,
    Supply,
} from './types';

export function hasSameSupplyNameAndUnit(
    first: Pick<Supply, 'name' | 'unit'>,
    second: Pick<Supply, 'name' | 'unit'>,
) {
    const normalize = (name: string) =>
        name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl');

    return (
        first.unit === second.unit &&
        normalize(first.name) === normalize(second.name)
    );
}

export function isShoppingItemForSupply(
    item: Pick<ShoppingFormData, 'householdId' | 'supplyId' | 'name' | 'unit'>,
    supply: Pick<Supply, 'householdId' | 'id' | 'name' | 'unit'>,
) {
    return (
        item.householdId === supply.householdId &&
        item.unit === supply.unit &&
        (item.supplyId
            ? item.supplyId === supply.id
            : hasSameSupplyNameAndUnit(item, supply))
    );
}

export function getUnplannedSupplyQuantity(
    supply: Supply,
    shoppingItems: ShoppingItem[],
) {
    if (supply.minimumQuantity <= 0) {
        return 0;
    }

    const planned = shoppingItems
        .filter((item) => isShoppingItemForSupply(item, supply))
        .reduce((total, item) => total + Math.round(item.quantity * 100), 0);

    return (
        Math.max(
            0,
            Math.round(supply.minimumQuantity * 100) -
                Math.round(supply.quantity * 100) -
                planned,
        ) / 100
    );
}

export function getPurchasedQuantity(
    item: ShoppingItem,
    quantities: PurchaseFormData['quantities'],
) {
    return quantities[item.id] === undefined
        ? item.purchasedQuantity === undefined
            ? item.quantity
            : item.purchasedQuantity
        : quantities[item.id];
}

export function groupPurchaseHistory(records: PurchaseRecord[]) {
    const groups = new Map<string, PurchaseHistoryGroup>();

    for (const record of records) {
        const id = `${record.householdId}:${record.purchaseId}`;
        const group = groups.get(id);

        if (group) {
            group.items.push(record);
        } else {
            groups.set(id, {
                id,
                householdId: record.householdId,
                name: record.store?.trim() || 'Zakupy',
                createdAt: record.createdAt,
                purchasedAt: record.purchasedAt,
                confirmedBy: record.confirmedBy,
                cancelledAt: record.cancelledAt,
                cancelledBy: record.cancelledBy,
                items: [record],
            });
        }
    }

    return [...groups.values()];
}

export function getLastPurchaseGroup(
    records: PurchaseRecord[],
    products?: Supply[],
) {
    const last = groupPurchaseHistory(records)
        .filter((group) => !group.cancelledAt)
        .sort(
            (a, b) =>
                b.createdAt.localeCompare(a.createdAt) ||
                b.items[0].purchaseId.localeCompare(
                    a.items[0].purchaseId,
                    undefined,
                    { numeric: true },
                ),
        )[0];

    if (
        !last?.items.every(
            (item) =>
                item.supplyId && typeof item.stockVersionAfter === 'number',
        )
    ) {
        return undefined;
    }

    if (!products) {
        return last;
    }

    return last.items.every((record) =>
        products.some(
            (product) =>
                product.id === record.supplyId &&
                product.householdId === record.householdId &&
                product.unit === record.unit &&
                product.stockVersion === record.stockVersionAfter,
        ),
    )
        ? last
        : undefined;
}
