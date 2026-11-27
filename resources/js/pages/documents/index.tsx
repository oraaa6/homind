import { PlusOutlined } from '@ant-design/icons';
import { Head, router, usePage } from '@inertiajs/react';
import { Select, Tag } from 'antd';
import { useState } from 'react';
import Button from '@/components/Button';
import Filters from '@/components/filters';
import Heading from '@/components/heading';
import ItemsTable from '@/components/items-table';
import useListControls, { SortValue } from '@/hooks/use-list-controls';
import { documents as documentsRoute } from '@/routes';
import { add, show } from '@/routes/documents';
import type { Household } from '@/types/household';
import {
    getSelectedDocumentHouseholdId,
    setSelectedDocumentHouseholdId,
} from './selected-household';
import type { DocumentRecord } from './types';
import {
    documentCategoryOptions,
    formatDocumentDate,
    getDocumentCategoryLabel,
} from './utils';

const sortOptions = [
    { value: SortValue.Newest, label: 'Najnowsze' },
    { value: SortValue.Oldest, label: 'Najstarsze' },
    { value: SortValue.Name, label: 'Nazwa A–Z' },
    { value: SortValue.EarliestDate, label: 'Najbliższy koniec ważności' },
];

type Props = {
    documents: DocumentRecord[];
};
export default function Documents({ documents }: Props) {
    const { auth, households = [] } = usePage<{
        households: Household[];
    }>().props;

    const [selectedHouseholdId, setSelectedHouseholdId] = useState(() =>
        getSelectedDocumentHouseholdId(auth.user.id, households),
    );
    
    const householdId = households.some(
        (household) => household.id === selectedHouseholdId,
    ) ? selectedHouseholdId : (households[0]?.id ?? 0);

    const visibleDocuments = documents.filter(
        (document) => document.householdId === householdId,
    );
    const controls = useListControls({
        items: visibleDocuments,
        getFilterValue: (document) => document.category,
        getSearchText: (document) =>
            `${document.name} ${getDocumentCategoryLabel(document.category)} ${document.notes}`,
        getSortValue: (document, sort) =>
            sort === SortValue.EarliestDate
                ? document.expiresAt || null
                : document.createdAt,
        pageSize: 8,
    });
    const filters = [
        { value: 'all', label: 'Wszystkie', count: visibleDocuments.length },
        ...documentCategoryOptions.map((option) => ({
            ...option,
            count: visibleDocuments.filter(
                (document) => document.category === option.value,
            ).length,
        })),
    ];

    const tableItems = controls.filteredItems.map((document) => ({
        id: document.id,
        title: document.name,
        description: (
            <Tag className="m-0! w-fit rounded-md! bg-surface-muted! px-2! py-0.5! text-xs! font-semibold! text-(--button-text)!">
                {getDocumentCategoryLabel(document.category)}
            </Tag>
        ),
        value: document.expiresAt ? (
            <span className="text-xs font-medium sm:text-sm">
                Ważny do: {formatDocumentDate(document.expiresAt)}
            </span>
        ) : undefined,
        secondaryValue: document.issuedAt
            ? `Data dokumentu: ${formatDocumentDate(document.issuedAt)}`
            : undefined,
        actions: (
            <Button
                type="secondary"
                size="small"
                onClick={() => router.visit(show(document.id).url)}
            >
                Szczegóły
            </Button>
        ),
    }));

    return (
        <>
            <Head title="Dokumenty" />
            <div className="flex flex-col gap-5 sm:gap-8">
                <Heading
                    title="Dokumenty"
                    description="Gwarancje, polisy, faktury i ważne paragony w jednym miejscu."
                    primaryButtonProps={{
                        children: 'Dodaj dokument',
                        icon: <PlusOutlined />,
                        disabled: !householdId,
                        onClick: () => router.visit(add().url),
                    }}
                />
                {households.length > 1 && (
                    <div className="flex flex-col gap-2 sm:max-w-sm">
                        <label
                            htmlFor="documents-household"
                            className="text-sm font-medium"
                        >
                            Dom
                        </label>
                        <Select
                            id="documents-household"
                            size="large"
                            value={householdId}
                            options={households.map((household) => ({
                                value: household.id,
                                label: household.name,
                            }))}
                            onChange={(value) => {
                                setSelectedHouseholdId(value);
                                setSelectedDocumentHouseholdId(
                                    auth.user.id,
                                    value,
                                );
                                controls.onFilterChange('all');
                            }}
                        />
                    </div>
                )}
                <Filters
                    options={filters}
                    value={controls.filter}
                    onChange={controls.onFilterChange}
                    search={controls.searchInput}
                    onSearchChange={controls.onSearchInputChange}
                    onSearch={controls.onSearch}
                    searchPlaceholder="Szukaj dokumentów..."
                    sortOptions={sortOptions}
                    sort={controls.sort}
                    onSortChange={controls.onSortChange}
                />
                <ItemsTable
                    items={tableItems}
                    valueColumnWidth={260}
                    pagination={controls.pagination}
                    locale={{
                        emptyText: visibleDocuments.length
                            ? 'Brak dokumentów pasujących do filtrów.'
                            : householdId
                              ? 'Nie masz jeszcze dokumentów w tym domu.'
                              : 'Dodaj dom, aby rozpocząć gromadzenie dokumentów.',
                    }}
                />
            </div>
        </>
    );
}

Documents.layout = {
    breadcrumbs: [{ title: 'Dokumenty', href: documentsRoute() }],
};
