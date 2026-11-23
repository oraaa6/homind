import type { SupplyCategory } from '@/constants/supply-categories';
import type { User } from '@/types/auth';

export type SupplyFormData = {
    householdId: number;
    name: string;
    category: SupplyCategory;
    quantity: number;
    unit: string;
    minimumQuantity: number;
    location: string;
    notes: string;
};

export type Supply = SupplyFormData & {
    id: string;
    createdAt: string;
    stockVersion: number;
};

export type ShoppingFormData = {
    householdId: number;
    supplyId: string | null;
    name: string;
    quantity: number | null;
    unit: string;
};

export type ShoppingItem = Omit<ShoppingFormData, 'quantity'> & {
    id: string;
    quantity: number;
    purchased: boolean;
    purchasedQuantity?: number | null;
    createdAt: string;
};

export type PurchaseAuthor = Pick<User, 'name'> & { id: number | null };

export type PurchaseFormData = {
    householdId: number;
    quantities: Record<string, number | null>;
    store: string;
    purchasedAt: string;
};

export type PurchaseRecord = {
    id: string;
    householdId: number;
    supplyId: string | null;
    name: string;
    quantity: number;
    unit: string;
    createdAt: string;
    plannedQuantity: number;
    stockVersionAfter: number | null;
    purchaseId: string;
    store: string | null;
    purchasedAt: string;
    confirmedBy: PurchaseAuthor | null;
    cancelledAt: string | null;
    cancelledBy: PurchaseAuthor | null;
};

export type PurchaseHistoryGroup = {
    id: string;
    householdId: number;
    name: string;
    createdAt: string;
    purchasedAt: string;
    confirmedBy: PurchaseAuthor | null;
    cancelledAt: string | null;
    cancelledBy: PurchaseAuthor | null;
    items: PurchaseRecord[];
};

export type SuppliesState = {
    products: Supply[];
    shoppingItems: ShoppingItem[];
    purchaseHistory: PurchaseRecord[];
};
