import { Head, router, usePage } from '@inertiajs/react';
import Heading from '@/components/heading';
import SupplyForm from '@/components/supplies/supply-form';
import useSupplies from '@/hooks/use-supplies';
import { getUrlSearchParam } from '@/lib/utils';
import { supplies } from '@/routes';
import { add, show } from '@/routes/supplies';
import type { Supply } from './types';

export default function AddSupply({ product }: { product: Supply | null }) {
    const { products, shoppingItems, households } = useSupplies();
    const { url } = usePage();
    const requestedHouseholdId = Number(getUrlSearchParam(url, 'household'));
    const initialHouseholdId = households.find(
        (household) => household.id === requestedHouseholdId,
    )?.id;

    const returnUrl = product
        ? show(product.id).url
        : supplies({ query: { household: initialHouseholdId } }).url;

    return (
        <>
            <Head title={product ? 'Edytuj produkt' : 'Dodaj produkt'} />
            <Heading
                title={product ? 'Edytuj produkt' : 'Dodaj produkt'}
                description="Uzupełnij informacje o produkcie i jego ilości."
                backLink={{ href: returnUrl, label: 'Wróć' }}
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
