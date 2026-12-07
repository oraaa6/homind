import type { FormDataErrors } from '@inertiajs/core';
import dayjs from 'dayjs';
import { SupplyCategory } from '@/constants/supply-categories';
import { formatDate, formatNumber } from '@/lib/utils';
import type { Household } from '@/types/household';
import { groupPurchaseHistory, hasSameSupplyNameAndUnit } from './purchases';
import type {
    PurchaseRecord,
    ShoppingFormData,
    ShoppingItem,
    Supply,
    SupplyFormData,
} from './types';
import { getSupplyQuantityError, supplyFieldLimits } from './validation';

export const supplyUnits = ['szt.', 'opak.', 'kg', 'g', 'l', 'ml', 'rol.'];

export const quantityStatuses = {
    available: { label: 'W zapasie', color: 'success' },
    low: { label: 'Kończy się', color: 'warning' },
    empty: { label: 'Brak', color: 'error' },
};

export function getQuantityStatus(supply: Supply) {
    if (supply.quantity === 0) {
        return 'empty';
    }

    return supply.quantity < supply.minimumQuantity ? 'low' : 'available';
}

export function getSupplyUnitChangeRestriction(
    supply: Supply | null,
    shoppingItems: ShoppingItem[],
) {
    if (!supply) {
        return undefined;
    }

    if (supply.quantity > 0) {
        return 'Nie można zmienić jednostki, gdy zapisany stan produktu jest większy od zera.';
    }

    if (
        shoppingItems.some((item) =>
            item.supplyId
                ? item.supplyId === supply.id
                : item.householdId === supply.householdId &&
                  hasSameSupplyNameAndUnit(item, supply),
        )
    ) {
        return 'Nie można zmienić jednostki, gdy produkt znajduje się na liście zakupów.';
    }

    return undefined;
}

export function validateSupply(
    data: SupplyFormData,
    products: Supply[] = [],
    editedId?: string,
    shoppingItems: ShoppingItem[] = [],
    households: Household[] = [],
): FormDataErrors<SupplyFormData> {
    const errors: FormDataErrors<SupplyFormData> = {};

    if (!households.some((household) => household.id === data.householdId)) {
        errors.householdId = 'Wybierz dom, do którego należy produkt.';
    }

    if (!data.name.trim()) {
        errors.name = 'Podaj nazwę produktu.';
    } else if (data.name.length > supplyFieldLimits.name) {
        errors.name = `Nazwa może mieć maksymalnie ${supplyFieldLimits.name} znaków.`;
    } else if (
        products.some(
            (product) =>
                product.id !== editedId &&
                product.householdId === data.householdId &&
                hasSameSupplyNameAndUnit(product, data),
        )
    ) {
        errors.name =
            'Produkt o tej nazwie i jednostce już istnieje w zapasach.';
    }

    if (!Object.values(SupplyCategory).includes(data.category)) {
        errors.category = 'Wybierz kategorię.';
    }

    if (!supplyUnits.includes(data.unit)) {
        errors.unit = 'Wybierz jednostkę z listy.';
    }

    const edited = products.find((product) => product.id === editedId);

    if (edited && edited.householdId !== data.householdId) {
        errors.householdId = 'Nie można zmienić domu istniejącego produktu.';
    }

    if (edited && data.unit !== edited.unit) {
        const restriction = getSupplyUnitChangeRestriction(
            edited,
            shoppingItems,
        );

        if (restriction) {
            errors.unit = restriction;
        }
    }

    const quantityError = getSupplyQuantityError(data.quantity);
    const minimumError = getSupplyQuantityError(data.minimumQuantity);

    if (quantityError) {
        errors.quantity = quantityError;
    }

    if (minimumError) {
        errors.minimumQuantity = minimumError;
    }

    if (data.location.length > supplyFieldLimits.location) {
        errors.location = `Miejsce przechowywania może mieć maksymalnie ${supplyFieldLimits.location} znaków.`;
    }

    if (data.notes.length > supplyFieldLimits.notes) {
        errors.notes = `Notatki mogą mieć maksymalnie ${supplyFieldLimits.notes} znaków.`;
    }

    return errors;
}

export function validateShoppingItem(
    data: ShoppingFormData,
    households: Household[] = [],
    supplies: Supply[] = [],
): FormDataErrors<ShoppingFormData> {
    const errors: FormDataErrors<ShoppingFormData> = {};

    if (!households.some((household) => household.id === data.householdId)) {
        errors.householdId = 'Wybierz dom, którego dotyczą zakupy.';
    }

    if (
        data.supplyId &&
        !supplies.some(
            (supply) =>
                supply.id === data.supplyId &&
                supply.householdId === data.householdId &&
                supply.unit === data.unit,
        )
    ) {
        errors.supplyId =
            'Wybierz produkt z tego samego domu i w wybranej jednostce.';
    }

    if (!data.name.trim()) {
        errors.name = 'Podaj nazwę produktu.';
    } else if (data.name.length > supplyFieldLimits.name) {
        errors.name = `Nazwa może mieć maksymalnie ${supplyFieldLimits.name} znaków.`;
    }

    const quantityError = getSupplyQuantityError(data.quantity, 0.01);

    if (quantityError) {
        errors.quantity = quantityError;
    }

    if (!supplyUnits.includes(data.unit)) {
        errors.unit = 'Wybierz jednostkę z listy.';
    }

    return errors;
}

export function exportShoppingList(items: ShoppingItem[]) {
    const text = [
        'Lista zakupów',
        formatDate(dayjs().format('YYYY-MM-DD')),
        '',
        ...items.map(
            (item) =>
                `${item.purchased ? '[x]' : '[ ]'} ${item.name.replace(/[\r\n]/g, ' ')} — ${formatNumber(item.quantity)} ${item.unit}`,
        ),
    ].join('\n');
    downloadTextFile(text, `lista-zakupow-${dayjs().format('YYYY-MM-DD')}.txt`);
}

export function exportPurchaseHistory(records: PurchaseRecord[]) {
    const text = [
        'Historia zakupów',
        formatDate(dayjs().format('YYYY-MM-DD')),
        '',
        ...groupPurchaseHistory(records)
            .sort(
                (a, b) =>
                    b.purchasedAt.localeCompare(a.purchasedAt) ||
                    b.createdAt.localeCompare(a.createdAt),
            )
            .flatMap((group) => [
                `${group.name.replace(/[\r\n]/g, ' ')}${group.cancelledAt ? ' — ZAKUP COFNIĘTY' : ''} — ${formatDate(group.purchasedAt)}`,
                `Zapisano: ${dayjs(group.createdAt).format('DD.MM.YYYY HH:mm')}${group.confirmedBy ? `, zatwierdził(a): ${group.confirmedBy.name.replace(/[\r\n]/g, ' ')}` : ''}`,
                ...(group.cancelledAt
                    ? [
                          `Cofnięto: ${dayjs(group.cancelledAt).format('DD.MM.YYYY HH:mm')}${group.cancelledBy ? `, przez: ${group.cancelledBy.name.replace(/[\r\n]/g, ' ')}` : ''}`,
                      ]
                    : []),
                ...group.items.map(
                    (item) =>
                        `${item.name.replace(/[\r\n]/g, ' ')} — ${formatNumber(item.quantity)} ${item.unit}`,
                ),
                '',
            ]),
    ].join('\n');
    downloadTextFile(
        text,
        `historia-zakupow-${dayjs().format('YYYY-MM-DD')}.txt`,
    );
}

function downloadTextFile(text: string, filename: string) {
    const url = URL.createObjectURL(
        new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
