import { Head, router } from '@inertiajs/react';
import Heading from '@/components/heading';
import type { DocumentOption } from '@/pages/documents/types';
import { cars } from '@/routes';
import { add, show } from '@/routes/cars';
import CarForm from './car-form';
import type { Car } from './types';

type Props = {
    car: Car | null;
    householdId: number | null;
    documents: DocumentOption[];
};

export default function AddCar({ car, householdId, documents }: Props) {
    const returnUrl = car ? show(Number(car.id)).url : cars().url;

    return (
        <>
            <Head title={car ? `Edytuj ${car.name}` : 'Dodaj samochód'} />
            <Heading
                title={car ? 'Edytuj samochód' : 'Dodaj samochód'}
                description={
                    car ? car.name : 'Wpisz podstawowe dane samochodu.'
                }
                backLink={{ href: returnUrl }}
            />
            <CarForm
                key={car?.id ?? 'new'}
                car={car ?? undefined}
                householdId={householdId}
                documents={documents}
                initialDocumentIds={documents
                    .filter((document) =>
                        document.targets.some(
                            (target) =>
                                target.kind === 'car' && target.id === car?.id,
                        ),
                    )
                    .map((document) => document.id)}
                onCancel={() => router.visit(returnUrl)}
            />
        </>
    );
}

AddCar.layout = {
    breadcrumbs: [
        { title: 'Samochody', href: cars() },
        { title: 'Formularz samochodu', href: add() },
    ],
};
