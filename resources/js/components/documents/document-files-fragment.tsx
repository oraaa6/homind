import { CloseOutlined } from '@ant-design/icons';
import type { InertiaFormProps } from '@inertiajs/react';
import { DatePicker, Form } from 'antd';
import dayjs from 'dayjs';
import type { DocumentFormData, DocumentRecord } from '@/pages/documents/types';
import { validateDocumentFiles } from '@/pages/documents/utils';
import Button from '../Button';
import SectionCard from '../section-card';

type Props = {
    form: InertiaFormProps<DocumentFormData>;
    document: DocumentRecord | null;
};

export default function DocumentFilesFragment({ form, document }: Props) {
    const fileError =
        form.errors.files ??
        Object.entries(form.errors).find(([field]) =>
            field.startsWith('files.'),
        )?.[1];

    return (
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
                        form.data.retainedAttachmentIds.includes(attachment.id),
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
                                                (id) => id !== attachment.id,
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
                    validateStatus={form.errors.expiresAt ? 'error' : undefined}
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
    );
}
