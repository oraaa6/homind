import { Head, router, usePage } from '@inertiajs/react';
import Heading from '@/components/heading';
import SupplyForm from '@/components/supplies/supply-form';
import useSupplies from '@/hooks/use-supplies';
import { supplies } from '@/routes';
import { add, show } from '@/routes/supplies';
import type { Supply } from './types';

export default function AddSupply({ product }: { product: Supply | null }) {
    const { products, shoppingItems, households } = useSupplies();
    const { activeHouseholdId } = usePage<{
        activeHouseholdId: number | null;
    }>().props;
    const initialHouseholdId = activeHouseholdId ?? undefined;

    const returnUrl = product
        ? show(product.id).url
        : supplies({ query: { household: initialHouseholdId } }).url;

    return (
        <>
            <Head title={product ? 'Edytuj produkt' : 'Dodaj produkt'} />
            <Heading
                title={product ? 'Edytuj produkt' : 'Dodaj produkt'}
                description="Uzupełnij informacje o produkcie i jego ilości."
                backLink={{ href: returnUrl }}
            />
            <SupplyForm
                key={product?.id ?? 'new'}
                supply={product}
                products={products}
                shoppingItems={shoppingItems}
                households={households}
                initialValues={
                    !product && initialHouseholdId
                        ? { householdId: initialHouseholdId }
                        : undefined
                }
                onClose={() => router.visit(returnUrl)}
            />
        </>
    );
}

AddSupply.layout = {
    breadcrumbs: [
        { title: 'Zapasy', href: supplies() },
        { title: 'Formularz produktu', href: add() },
    ],
};
