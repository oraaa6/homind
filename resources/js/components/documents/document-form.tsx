import { FileAddOutlined, SaveOutlined } from '@ant-design/icons';
import type { FormDataErrors } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { Form, Input, message } from 'antd';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import { useFormValidation } from '@/hooks/use-form-validation';
import type {
    DocumentFormData,
    DocumentMaintenanceVisit,
    DocumentRecord,
    DocumentTarget,
} from '@/pages/documents/types';
import { validateDocumentFiles } from '@/pages/documents/utils';
import { store, update } from '@/routes/documents';
import DocumentBasicsFragment from './document-basics-fragment';
import DocumentFilesFragment from './document-files-fragment';

type Props = {
    document: DocumentRecord | null;
    householdId: number;
    maintenanceVisits: DocumentMaintenanceVisit[];
    targets: DocumentTarget[];
    onCancel: () => void;
};

export default function DocumentForm({
    document,
    householdId,
    maintenanceVisits,
    targets,
    onCancel,
}: Props) {
    const form = useForm<DocumentFormData>({
        householdId: document?.householdId ?? householdId,
        name: document?.name ?? '',
        category: document?.category ?? null,
        maintenanceVisitId: document?.maintenanceVisit?.id ?? null,
        keepVisitSnapshot: Boolean(
            document?.maintenanceVisit && !document.maintenanceVisit.id,
        ),
        retainedAttachmentIds:
            document?.attachments.map((attachment) => attachment.id) ?? [],
        files: [],
        issuedAt: document?.issuedAt ?? '',
        expiresAt: document?.expiresAt ?? '',
        notes: document?.notes ?? '',
        targets:
            document?.targets.map((target) => `${target.kind}:${target.id}`) ??
            [],
    });
    const visibleVisits = maintenanceVisits.filter(
        (visit) => visit.householdId === form.data.householdId,
    );

    function validateDocument(
        data: DocumentFormData,
    ): FormDataErrors<DocumentFormData> {
        const errors: FormDataErrors<DocumentFormData> = {};
        const name = data.name.trim();

        if (
            data.maintenanceVisitId &&
            !visibleVisits.some((visit) => visit.id === data.maintenanceVisitId)
        ) {
            errors.maintenanceVisitId =
                'Wybierz przegląd z tego samego domu co dokument.';
        }

        if (!name) {
            errors.name = 'Podaj nazwę dokumentu.';
        }

        if (!data.category) {
            errors.category = 'Wybierz rodzaj dokumentu.';
        }

        const filesError = validateDocumentFiles(
            data.files,
            data.retainedAttachmentIds.length,
        );

        if (filesError) {
            errors.files = filesError;
        }

        if (data.issuedAt && data.expiresAt && data.expiresAt < data.issuedAt) {
            errors.expiresAt =
                'Data ważności nie może być wcześniejsza niż data dokumentu.';
        }

        return errors;
    }

    const validate = useFormValidation(form, validateDocument);

    const submit = () => {
        if (!form.processing && validate()) {
            form.transform((data) => ({
                ...data,
                name: data.name.trim(),
                notes: data.notes.trim(),
                ...(document ? { _method: 'put' } : {}),
            }));
            form.post(document ? update(document.id).url : store().url, {
                onSuccess: () => {
                    message.success(
                        document ? 'Zmiany zapisane.' : 'Dokument dodany.',
                    );
                },
            });
        }
    };

    return (
        <Form
            layout="vertical"
            noValidate
            onFinish={submit}
            className="space-y-5 sm:space-y-7"
        >
            <DocumentBasicsFragment
                form={form}
                targets={targets}
                document={document}
                visibleVisits={visibleVisits}
            />
            <DocumentFilesFragment form={form} document={document} />

            <SectionCard number="03" title="Notatka" className="xl:p-9">
                <Form.Item
                    label="Dodatkowe informacje (opcjonalnie)"
                    className="mb-0!"
                >
                    <Input.TextArea
                        rows={4}
                        maxLength={1000}
                        value={form.data.notes}
                        onChange={(event) =>
                            form.setData('notes', event.target.value)
                        }
                        placeholder="np. numer polisy lub miejsce przechowywania oryginału"
                        className="bg-tertiary!"
                    />
                </Form.Item>
            </SectionCard>
            <SectionCard
                as="div"
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between xl:p-9"
            >
                <Button
                    type="text"
                    size="small"
                    htmlType="button"
                    onClick={onCancel}
                >
                    Anuluj
                </Button>
                <Button
                    type="primary"
                    size="small"
                    htmlType="submit"
                    icon={document ? <SaveOutlined /> : <FileAddOutlined />}
                    disabled={!form.data.householdId || form.processing}
                    loading={form.processing}
                >
                    {document ? 'Zapisz zmiany' : 'Dodaj dokument'}
                </Button>
            </SectionCard>
        </Form>
    );
}
