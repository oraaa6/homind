import { Select } from 'antd';
import type { DocumentOption } from '@/pages/documents/types';
import { getDocumentCategoryLabel } from '@/pages/documents/utils';

export default function DocumentMultiSelect({
    id,
    documents,
    value,
    onChange,
}: {
    id?: string;
    documents: DocumentOption[];
    value: number[];
    onChange: (ids: number[]) => void;
}) {
    return (
        <Select<number[]>
            id={id}
            mode="multiple"
            size="large"
            maxTagCount="responsive"
            className="car-field w-full!"
            showSearch
            optionFilterProp="label"
            placeholder="Wybierz dokumenty"
            value={value}
            onChange={onChange}
            options={documents.map((document) => ({
                value: document.id,
                label: `${document.name} · ${getDocumentCategoryLabel(document.category)}`,
            }))}
            notFoundContent="Brak dostępnych dokumentów"
        />
    );
}
