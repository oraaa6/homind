import { Head, router, usePage } from '@inertiajs/react';
import DocumentForm from '@/components/documents/document-form';
import Heading from '@/components/heading';
import { documents } from '@/routes';
import { add, show } from '@/routes/documents';
import type { Household } from '@/types/household';
import { getSelectedDocumentHouseholdId } from './selected-household';
import type {
    DocumentMaintenanceVisit,
    DocumentRecord,
    DocumentTarget,
} from './types';

type Props = {
    document: DocumentRecord | null;
    maintenanceVisits: DocumentMaintenanceVisit[];
    targets: DocumentTarget[];
};
export default function AddDocument({
    document,
    maintenanceVisits,
    targets,
}: Props) {
    const { auth, households = [] } = usePage<{
        households: Household[];
    }>().props;
    const returnUrl = document ? show(document.id).url : documents().url;

    return (
        <>
            <Head title={document ? 'Edytuj dokument' : 'Dodaj dokument'} />
            <Heading
                title={document ? 'Edytuj dokument' : 'Dodaj dokument'}
                description={
                    document
                        ? 'Zmień dane dokumentu lub jego załączniki.'
                        : 'Zapisz gwarancję, polisę, fakturę, paragon lub inny ważny plik.'
                }
                backLink={{ href: returnUrl }}
            />
            <DocumentForm
                key={document?.id ?? 'new'}
                document={document}
                maintenanceVisits={maintenanceVisits}
                targets={targets}
                householdId={
                    document?.householdId ??
                    getSelectedDocumentHouseholdId(auth.user.id, households)
                }
                onCancel={() => router.visit(returnUrl)}
            />
        </>
    );
}

AddDocument.layout = {
    breadcrumbs: [
        { title: 'Dokumenty', href: documents() },
        { title: 'Formularz dokumentu', href: add() },
    ],
};
