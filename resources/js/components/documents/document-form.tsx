import {
    CloseOutlined,
    FileAddOutlined,
    SaveOutlined,
} from '@ant-design/icons';
import { useForm } from '@inertiajs/react';
import { DatePicker, Form, Input, Select, message } from 'antd';
import dayjs from 'dayjs';
import Button from '@/components/Button';
import SectionCard from '@/components/section-card';
import { setSelectedDocumentHouseholdId } from '@/pages/documents/selected-household';
import { DocumentCategory } from '@/pages/documents/types';
import type {
    DocumentFormData,
    DocumentMaintenanceVisit,
    DocumentRecord,
} from '@/pages/documents/types';
import {
    documentCategoryOptions,
    formatDocumentDate,
    validateDocumentFiles,
} from '@/pages/documents/utils';
import { store, update } from '@/routes/documents';
import type { Household } from '@/types/household';

export default function DocumentForm({
    households,
    document,
    maintenanceVisits,
    userId,
    initialHouseholdId,
    onCancel,
}: {
    households: Household[];
    document: DocumentRecord | null;
    maintenanceVisits: DocumentMaintenanceVisit[];
    userId: number;
    initialHouseholdId?: number;
    onCancel: () => void;
}) {
    const form = useForm<DocumentFormData>({
        householdId:
            document?.householdId ??
            initialHouseholdId ??
            households[0]?.id ??
            0,
        name: document?.name ?? '',
        category: document?.category ?? DocumentCategory.Warranty,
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
    });
    const visibleVisits = maintenanceVisits.filter(
        (visit) => visit.householdId === form.data.householdId,
    );
    const fileError =
        form.errors.files ??
        Object.entries(form.errors).find(([field]) =>
            field.startsWith('files.'),
        )?.[1];

    const submit = () => {
        form.clearErrors();
        const name = form.data.name.trim();

        if (
            !households.some(
                (household) => household.id === form.data.householdId,
            )
        ) {
            form.setError('householdId', 'Wybierz dom.');

            return;
        }

        if (
            form.data.maintenanceVisitId &&
            !visibleVisits.some(
                (visit) => visit.id === form.data.maintenanceVisitId,
            )
        ) {
            form.setError(
                'maintenanceVisitId',
                'Wybierz przegląd z tego samego domu co dokument.',
            );

            return;
        }

        if (!name) {
            form.setError('name', 'Podaj nazwę dokumentu.');

            return;
        }

        const filesError = validateDocumentFiles(
            form.data.files,
            form.data.retainedAttachmentIds.length,
        );

        if (filesError) {
            form.setError('files', filesError);

            return;
        }

        if (
            form.data.issuedAt &&
            form.data.expiresAt &&
            form.data.expiresAt < form.data.issuedAt
        ) {
            form.setError(
                'expiresAt',
                'Data ważności nie może być wcześniejsza niż data dokumentu.',
            );

            return;
        }

        form.transform((data) => ({
            ...data,
            name,
            notes: data.notes.trim(),
            ...(document ? { _method: 'put' } : {}),
        }));
        form.post(document ? update(document.id).url : store().url, {
            onSuccess: () => {
                setSelectedDocumentHouseholdId(userId, form.data.householdId);
                message.success(
                    document ? 'Zmiany zapisane.' : 'Dokument dodany.',
                );
            },
        });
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
                {households.length > 1 && (
                    <Form.Item
                        label="Dom"
                        required
                        validateStatus={
                            form.errors.householdId ? 'error' : undefined
                        }
                        help={form.errors.householdId}
                    >
                        <Select
                            size="large"
                            value={form.data.householdId}
                            options={households.map((household) => ({
                                value: household.id,
                                label: household.name,
                            }))}
                            onChange={(value) => {
                                form.setData((data) => ({
                                    ...data,
                                    householdId: value,
                                    maintenanceVisitId: null,
                                    keepVisitSnapshot: false,
                                }));
                                form.clearErrors(
                                    'householdId',
                                    'maintenanceVisitId',
                                );
                            }}
                        />
                    </Form.Item>
                )}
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
                <Form.Item label="Rodzaj dokumentu" required>
                    <Select
                        size="large"
                        value={form.data.category}
                        options={documentCategoryOptions}
                        onChange={(value) => form.setData('category', value)}
                    />
                </Form.Item>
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
                                form.clearErrors();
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
                                        form.clearErrors();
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
                                            form.clearErrors();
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
                    disabled={!households.length || form.processing}
                    loading={form.processing}
                >
                    {document ? 'Zapisz zmiany' : 'Dodaj dokument'}
                </Button>
            </SectionCard>
        </Form>
    );
}
