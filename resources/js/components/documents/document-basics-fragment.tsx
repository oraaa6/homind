import type { InertiaFormProps } from '@inertiajs/react';
import { Form, Input, Select } from 'antd';
import type {
    DocumentFormData,
    DocumentMaintenanceVisit,
    DocumentRecord,
    DocumentTarget,
} from '@/pages/documents/types';
import { DocumentCategory, DocumentTargetType } from '@/pages/documents/types';
import {
    documentCategoryOptions,
    formatDocumentDate,
} from '@/pages/documents/utils';
import Button from '../Button';
import SectionCard from '../section-card';

type Props = {
    form: InertiaFormProps<DocumentFormData>;
    targets: DocumentTarget[];
    document: DocumentRecord | null;
    visibleVisits: DocumentMaintenanceVisit[];
};

export default function DocumentBasicsFragment({
    form,
    targets,
    document,
    visibleVisits,
}: Props) {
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

    return (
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
                help={form.errors.targets || 'Możesz wybrać kilka obiektów.'}
            >
                <Select
                    size="large"
                    className="w-full!"
                    mode="multiple"
                    maxTagCount="responsive"
                    showSearch={{ optionFilterProp: 'label' }}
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
                                        item.kind ===
                                            DocumentTargetType.Thing &&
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
                                        item.kind === DocumentTargetType.Thing &&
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
    );
}
