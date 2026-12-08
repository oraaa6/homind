import { FileTextOutlined } from '@ant-design/icons';
import { router, useForm } from '@inertiajs/react';
import { Form, Tag, message } from 'antd';
import { useState } from 'react';
import AppModal from '@/components/app-modal';
import Button from '@/components/Button';
import DocumentMultiSelect from '@/components/documents/document-multi-select';
import SectionCard from '@/components/section-card';
import SurfaceBox from '@/components/surface-box';
import type { DocumentOption, DocumentTarget, DocumentTargetType } from '@/pages/documents/types';
import {
    formatDocumentDate,
    getDocumentCategoryLabel,
} from '@/pages/documents/utils';
import { documents } from '@/routes';
import { show } from '@/routes/documents';
import { update as updateTarget } from '@/routes/documents/targets';

export default function LinkedDocumentsSection({
    kind,
    id,
    editableTarget,
    documents: availableDocuments,
}: {
    kind: DocumentTargetType;
    id: string;
    editableTarget?: DocumentTarget;
    documents: DocumentOption[];
}) {
    const [editing, setEditing] = useState(false);
    const form = useForm<{ documentIds: number[] }>({ documentIds: [] });
    const linkedDocuments = availableDocuments.filter((document) =>
        document.targets.some(
            (target) => target.kind === kind && target.id === id,
        ),
    );

    return (
        <>
            <SectionCard
                title="Dokumenty"
                description="Dokumenty przypisane do tego obiektu."
                extra={
                    <div className="flex flex-wrap gap-2">
                        {editableTarget && (
                            <Button
                                type="primary"
                                size="small"
                                onClick={() => {
                                    form.setData(
                                        'documentIds',
                                        linkedDocuments.map(
                                            (document) => document.id,
                                        ),
                                    );
                                    setEditing(true);
                                }}
                            >
                                Edytuj dokumenty
                            </Button>
                        )}
                        <Button
                            type="secondary"
                            size="small"
                            icon={<FileTextOutlined />}
                            onClick={() => router.visit(documents().url)}
                        >
                            Przejdź do dokumentów
                        </Button>
                    </div>
                }
            >
                {linkedDocuments.length ? (
                    <div className="flex flex-col gap-3">
                        {linkedDocuments.map((document) => (
                            <SurfaceBox
                                key={document.id}
                                className="flex flex-wrap items-center justify-between gap-3"
                            >
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-semibold">
                                            {document.name}
                                        </span>
                                        <Tag className="m-0!">
                                            {getDocumentCategoryLabel(
                                                document.category,
                                            )}
                                        </Tag>
                                    </div>
                                    {document.expiresAt && (
                                        <p className="mt-1 text-sm text-(--button-text)">
                                            Ważny do:{' '}
                                            {formatDocumentDate(
                                                document.expiresAt,
                                            )}
                                        </p>
                                    )}
                                </div>
                                <Button
                                    type="secondary"
                                    size="small"
                                    onClick={() =>
                                        router.visit(show(document.id).url)
                                    }
                                >
                                    Szczegóły
                                </Button>
                            </SurfaceBox>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-(--button-text)">
                        Brak przypisanych dokumentów.
                    </p>
                )}
            </SectionCard>

            {editableTarget && (
                <AppModal
                    title="Edytuj dokumenty"
                    open={editing}
                    centered
                    width={560}
                    onCancel={() => setEditing(false)}
                    footer={
                        <div className="flex justify-end gap-2">
                            <Button
                                type="secondary"
                                size="small"
                                onClick={() => setEditing(false)}
                            >
                                Anuluj
                            </Button>
                            <Button
                                type="primary"
                                size="small"
                                htmlType="submit"
                                form="linked-documents-form"
                                loading={form.processing}
                            >
                                Zapisz
                            </Button>
                        </div>
                    }
                >
                    <Form
                        id="linked-documents-form"
                        layout="vertical"
                        noValidate
                        className="mt-5"
                        onFinish={() =>
                            form.put(updateTarget({ kind, target: id }).url, {
                                onSuccess: () => {
                                    setEditing(false);
                                    message.success('Dokumenty zapisane.');
                                },
                            })
                        }
                    >
                        <Form.Item
                            label="Przypisane dokumenty"
                            validateStatus={
                                form.errors.documentIds ? 'error' : undefined
                            }
                            help={
                                form.errors.documentIds ||
                                'Ten sam dokument może być przypisany do kilku obiektów.'
                            }
                        >
                            <DocumentMultiSelect
                                documents={availableDocuments.filter(
                                    (document) =>
                                        editableTarget.householdId == null ||
                                        document.householdId ===
                                            editableTarget.householdId,
                                )}
                                value={form.data.documentIds}
                                onChange={(ids) =>
                                    form.setData('documentIds', ids)
                                }
                            />
                        </Form.Item>
                    </Form>
                </AppModal>
            )}
        </>
    );
}
