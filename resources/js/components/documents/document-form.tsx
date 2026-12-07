import {
    CloseOutlined,
    FileAddOutlined,
    SaveOutlined,
} from '@ant-design/icons';
import type { FormDataErrors } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { DatePicker, Form, Input, Select, message } from 'antd';
import dayjs from 'dayjs';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import { useFormValidation } from '@/hooks/use-form-validation';
import type {
    DocumentFormData,
    DocumentMaintenanceVisit,
    DocumentRecord,
    DocumentTarget,
} from '@/pages/documents/types';
import { DocumentCategory } from '@/pages/documents/types';
import {
    documentCategoryOptions,
    formatDocumentDate,
    validateDocumentFiles,
} from '@/pages/documents/utils';
import { store, update } from '@/routes/documents';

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
    const targetOptions = targets.filter(
        (target) =>
            target.householdId === form.data.householdId ||
            (target.kind === 'car' &&
                target.householdId === null &&
                document?.householdId === form.data.householdId &&
                document?.targets.some(
                    (linked) =>
                        linked.kind === 'car' && linked.id === target.id,
                )),
    );

    const fileError =
        form.errors.files ??
        Object.entries(form.errors).find(([field]) =>
            field.startsWith('files.'),
        )?.[1];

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
            <SectionCard
                number="01"
                title="Podstawowe informacje"
                className="xl:p-9"
            >
                <Form.Item
                    label="Nazwa dokumentu"
                    required
                    validateStatus={form.errors.name ? 'error' : undefined}
                    help={form.errors.name}
                >
                    <Input
                        size="large"
                        maxLength={150}
                        value={form.data.name}
                        onChange={(event) => {
                            form.setData('name', event.target.value);
                            form.clearErrors('name');
                        }}
                        placeholder="np. Gwarancja na pralkę"
                        className="bg-tertiary!"
                    />
                </Form.Item>
                <Form.Item
                    label="Rodzaj dokumentu"
                    required
                    validateStatus={form.errors.category ? 'error' : undefined}
                    help={form.errors.category}
                >
                    <Select
                        size="large"
                        value={form.data.category ?? undefined}
                        placeholder="Wybierz rodzaj dokumentu"
                        options={documentCategoryOptions}
                        onChange={(value) => {
                            form.setData('category', value);
                            form.clearErrors('category');
                        }}
                    />
                </Form.Item>
                <Form.Item
                    label="Przypisz do"
                    validateStatus={form.errors.targets ? 'error' : undefined}
                    help={
                        form.errors.targets || 'Możesz wybrać kilka obiektów.'
                    }
                >
                    <Select
                        size="large"
                        className="w-full!"
                        mode="multiple"
                        maxTagCount="responsive"
                        showSearch
                        optionFilterProp="label"
                        placeholder="Wybierz obiekty"
                        value={form.data.targets}
                        options={[
                            {
                                label: 'Samochody',
                                options: targetOptions
                                    .filter((item) => item.kind === 'car')
                                    .map((item) => ({
                                        value: `car:${item.id}`,
                                        label: item.name,
                                    })),
                            },
                            {
                                label: 'Rzeczy',
                                options: targetOptions
                                    .filter(
                                        (item) =>
                                            item.kind === 'thing' &&
                                            !item.device,
                                    )
                                    .map((item) => ({
                                        value: `thing:${item.id}`,
                                        label: item.name,
                                    })),
                            },
                            {
                                label: 'Urządzenia',
                                options: targetOptions
                                    .filter(
                                        (item) =>
                                            item.kind === 'thing' &&
                                            item.device,
                                    )
                                    .map((item) => ({
                                        value: `thing:${item.id}`,
                                        label: item.name,
                                    })),
                            },
                        ]}
                        onChange={(value) => {
                            form.setData('targets', value);
                            form.clearErrors('targets');
                        }}
                    />
                </Form.Item>
                {(form.data.category === DocumentCategory.InspectionReport ||
                    form.data.maintenanceVisitId ||
                    form.data.keepVisitSnapshot) && (
                    <Form.Item
                        label="Wykonany przegląd (opcjonalnie)"
                        validateStatus={
                            form.errors.maintenanceVisitId ? 'error' : undefined
                        }
                        help={
                            form.errors.maintenanceVisitId ||
                            'Dokument pozostanie dostępny również po usunięciu serwisu.'
                        }
                        className="mb-0!"
                    >
                        <Select
                            size="large"
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            value={form.data.maintenanceVisitId ?? undefined}
                            placeholder="Bez powiązania z przeglądem"
                            options={visibleVisits.map((visit) => ({
                                value: visit.id!,
                                label: `${visit.serviceName} · ${visit.deviceName} · ${formatDocumentDate(visit.completedAt)}`,
                            }))}
                            onChange={(value) => {
                                form.setData((data) => ({
                                    ...data,
                                    maintenanceVisitId: value ?? null,
                                    keepVisitSnapshot: false,
                                }));
                                form.clearErrors('maintenanceVisitId');
                            }}
                        />
                        {form.data.keepVisitSnapshot && (
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-(--button-text)">
                                <span>
                                    Dane usuniętego przeglądu pozostaną przy
                                    dokumencie.
                                </span>
                                <Button
                                    type="link"
                                    size="small"
                                    htmlType="button"
                                    onClick={() =>
                                        form.setData('keepVisitSnapshot', false)
                                    }
                                >
                                    Usuń powiązanie
                                </Button>
                            </div>
                        )}
                    </Form.Item>
                )}
            </SectionCard>
            <SectionCard number="02" title="Pliki i daty" className="xl:p-9">
                <Form.Item
                    label="Załączniki"
                    required
                    className="mb-0!"
                    validateStatus={fileError ? 'error' : undefined}
                    help={
                        fileError ||
                        'PDF, JPG lub PNG. Maksymalnie 2 MB na plik, 6 MB i 20 plików przy jednym zapisie.'
                    }
                >
                    <input
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png"
                        aria-label="Dodaj pliki dokumentu"
                        className="block w-full rounded-xl bg-tertiary p-3 text-sm text-foreground file:mr-4 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-white"
                        onChange={(event) => {
                            const files = Array.from(event.target.files ?? []);

                            if (!files.length) {
                                return;
                            }

                            const nextFiles = [...form.data.files, ...files];
                            const error = validateDocumentFiles(
                                nextFiles,
                                form.data.retainedAttachmentIds.length,
                            );

                            if (error) {
                                form.setError('files', error);
                            } else {
                                form.setData('files', nextFiles);
                                form.clearErrors(
                                    'files',
                                    ...Object.keys(form.errors).filter(
                                        (field): field is `files.${number}` =>
                                            field.startsWith('files.'),
                                    ),
                                );
                            }

                            event.target.value = '';
                        }}
                    />
                    {document?.attachments
                        .filter((attachment) =>
                            form.data.retainedAttachmentIds.includes(
                                attachment.id,
                            ),
                        )
                        .map((attachment) => (
                            <div
                                key={attachment.id}
                                className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-tertiary px-3 py-2"
                            >
                                <span className="min-w-0 text-sm break-all">
                                    {attachment.name}
                                </span>
                                <Button
                                    type="text"
                                    size="small"
                                    htmlType="button"
                                    icon={<CloseOutlined />}
                                    aria-label={`Usuń załącznik ${attachment.name}`}
                                    onClick={() => {
                                        form.setData((data) => ({
                                            ...data,
                                            retainedAttachmentIds:
                                                data.retainedAttachmentIds.filter(
                                                    (id) =>
                                                        id !== attachment.id,
                                                ),
                                        }));
                                        form.clearErrors('files');
                                    }}
                                />
                            </div>
                        ))}
                    {form.data.files.length > 0 && (
                        <ul className="mt-3 space-y-2">
                            {form.data.files.map((file, index) => (
                                <li
                                    key={`${file.name}-${index}`}
                                    className="flex items-center justify-between gap-3 rounded-lg bg-tertiary px-3 py-2"
                                >
                                    <span className="min-w-0 text-sm break-all">
                                        {file.name}
                                    </span>
                                    <Button
                                        type="text"
                                        size="small"
                                        htmlType="button"
                                        icon={<CloseOutlined />}
                                        aria-label={`Usuń załącznik ${file.name}`}
                                        onClick={() => {
                                            form.setData((data) => ({
                                                ...data,
                                                files: data.files.filter(
                                                    (_, fileIndex) =>
                                                        fileIndex !== index,
                                                ),
                                            }));
                                            form.clearErrors('files');
                                        }}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </Form.Item>
                <div className="grid gap-4 pt-6 sm:grid-cols-2">
                    <Form.Item
                        label="Data dokumentu (opcjonalnie)"
                        className="mb-0!"
                    >
                        <DatePicker
                            size="large"
                            format="DD.MM.YYYY"
                            placeholder="Wybierz datę"
                            value={
                                form.data.issuedAt
                                    ? dayjs(form.data.issuedAt)
                                    : null
                            }
                            onChange={(date) => {
                                form.setData(
                                    'issuedAt',
                                    date?.format('YYYY-MM-DD') ?? '',
                                );
                                form.clearErrors('expiresAt');
                            }}
                            className="w-full! bg-tertiary!"
                        />
                    </Form.Item>
                    <Form.Item
                        label="Ważny do (opcjonalnie)"
                        validateStatus={
                            form.errors.expiresAt ? 'error' : undefined
                        }
                        help={form.errors.expiresAt}
                        className="mb-0!"
                    >
                        <DatePicker
                            size="large"
                            format="DD.MM.YYYY"
                            placeholder="Wybierz datę"
                            value={
                                form.data.expiresAt
                                    ? dayjs(form.data.expiresAt)
                                    : null
                            }
                            onChange={(date) => {
                                form.setData(
                                    'expiresAt',
                                    date?.format('YYYY-MM-DD') ?? '',
                                );
                                form.clearErrors('expiresAt');
                            }}
                            className="w-full! bg-tertiary!"
                        />
                    </Form.Item>
                </div>
            </SectionCard>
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
