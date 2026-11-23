import { usePage } from '@inertiajs/react';
import type { SuppliesState } from '@/pages/supplies/types';
import type { Household } from '@/types/household';

export default function useSupplies() {
    const {
        products,
        shoppingItems,
        purchaseHistory,
        households = [],
    } = usePage<SuppliesState & { households: Household[] }>().props;

    return { products, shoppingItems, purchaseHistory, households };
}
