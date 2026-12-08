import { Empty, Pagination } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import ActivityList from '@/components/activity-list';
import Button from '@/components/Button';
import Filters from '@/components/filters';
import SectionCard from '@/components/section-card';
import PurchaseUndoModal from '@/components/supplies/purchase-undo-modal';
import useListControls, { listSortOptions } from '@/hooks/use-list-controls';
import { formatNumber } from '@/lib/utils';
import {
    getLastPurchaseGroup,
    groupPurchaseHistory,
} from '@/pages/supplies/purchases';
import type { PurchaseRecord, Supply } from '@/pages/supplies/types';
import type { ActivityEntry } from '@/types/activity';
import { ActivityType } from '@/types/activity';

export default function ShoppingHistory({
    records,
    products,
    canUndo = false,
}: {
    records: PurchaseRecord[];
    products?: Supply[];
    canUndo?: boolean;
}) {
    const groups = groupPurchaseHistory(records);
    const [undoGroupId, setUndoGroupId] = useState<string | null>(null);
    const undoGroup = groups.find((group) => group.id === undoGroupId);
    const lastPurchase =
        canUndo && products
            ? getLastPurchaseGroup(records, products)
            : undefined;
    const controls = useListControls({
        items: groups,
        getFilterValue: () => 'all',
        getSearchText: (group) =>
            `${group.name} ${group.items.map((item) => item.name).join(' ')}`,
        pageSize: 10,
        getSortValue: (group) => group.purchasedAt,
    });
    const page = Math.min(
        controls.pagination.current,
        Math.max(1, Math.ceil(controls.filteredItems.length / 10)),
    );
    const entries: ActivityEntry[] = controls.filteredItems
        .slice((page - 1) * 10, page * 10)
        .map((group) => ({
            id: group.id,
            title: `${group.name}${group.cancelledAt ? ' — zakup cofnięty' : ''} · Pozycji: ${group.items.length}`,
            description: [
                group.items
                    .map(
                        (item) =>
                            `${item.name} — ${formatNumber(item.quantity)} ${item.unit}`,
                    )
                    .join('\n'),
                `Zapisano: ${dayjs(group.createdAt).format('DD.MM.YYYY HH:mm')}`,
                group.cancelledAt
                    ? `Cofnięto: ${dayjs(group.cancelledAt).format('DD.MM.YYYY HH:mm')}${group.cancelledBy ? ` przez ${group.cancelledBy.name}` : ''}.`
                    : '',
            ]
                .filter(Boolean)
                .join('\n'),
            date: group.purchasedAt,
            dateLabel: 'Zakup',
            author: group.confirmedBy?.name,
            type: group.cancelledAt
                ? ActivityType.Deleted
                : ActivityType.Completed,
        }));

    return (
        <>
            <Filters
                options={[
                    {
                        value: 'all',
                        label: 'Wszystkie zakupy',
                        count: groups.length,
                    },
                ]}
                value={controls.filter}
                onChange={controls.onFilterChange}
                search={controls.searchInput}
                onSearchChange={controls.onSearchInputChange}
                onSearch={controls.onSearch}
                searchPlaceholder="Szukaj sklepu lub produktu..."
                sortOptions={listSortOptions}
                sort={controls.sort}
                onSortChange={controls.onSortChange}
            />
            <SectionCard
                title="Historia zakupów"
                description="Każdy wpis to osobne zatwierdzone zakupy."
            >
                {entries.length ? (
                    <ActivityList
                        entries={entries}
                        hasMore={false}
                        dateOnly
                        renderActions={
                            canUndo
                                ? (entry) =>
                                      entry.id === lastPurchase?.id ? (
                                          <Button
                                              type="ghost"
                                              size="small"
                                              onClick={() =>
                                                  setUndoGroupId(entry.id)
                                              }
                                          >
                                              Cofnij
                                          </Button>
                                      ) : null
                                : undefined
                        }
                    />
                ) : (
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={
                            groups.length
                                ? 'Brak zakupów pasujących do wyszukiwania.'
                                : 'Nie zatwierdzono jeszcze żadnych zakupów.'
                        }
                    />
                )}
                <Pagination
                    className="mt-6!"
                    current={page}
                    pageSize={10}
                    total={controls.filteredItems.length}
                    onChange={controls.pagination.onChange}
                    hideOnSinglePage
                    showSizeChanger={false}
                    responsive
                />
            </SectionCard>
            {undoGroup && canUndo && (
                <PurchaseUndoModal
                    group={undoGroup}
                    onClose={() => setUndoGroupId(null)}
                />
            )}
        </>
    );
}
