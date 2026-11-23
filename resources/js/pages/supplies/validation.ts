import dayjs from 'dayjs';

export const supplyFieldLimits = {
    name: 150,
    location: 150,
    notes: 2000,
    store: 150,
    quantity: 9999999999.99,
};

export function getSupplyQuantityError(quantity: number | null, minimum = 0) {
    if (quantity === null || !Number.isFinite(quantity) || quantity < minimum) {
        return minimum === 0
            ? 'Podaj ilość nieujemną.'
            : 'Podaj ilość większą od zera.';
    }

    if (Math.round(quantity * 100) / 100 !== quantity) {
        return 'Ilość może mieć maksymalnie dwa miejsca po przecinku.';
    }

    if (quantity > supplyFieldLimits.quantity) {
        return 'Ilość jest za duża.';
    }

    return undefined;
}
export function getPurchaseDateError(
    purchasedAt: string,
    today = dayjs().format('YYYY-MM-DD'),
) {
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(purchasedAt) ||
        !dayjs(purchasedAt).isValid() ||
        dayjs(purchasedAt).format('YYYY-MM-DD') !== purchasedAt ||
        purchasedAt > today
    ) {
        return 'Wybierz prawidłową datę zakupów, nie późniejszą niż dzisiaj.';
    }

    return undefined;
}
