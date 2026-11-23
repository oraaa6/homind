import { useState } from 'react';

export enum SortValue {
    Newest = 'newest',
    Oldest = 'oldest',
    Name = 'name',
    EarliestDate = 'earliest-date',
    LatestDate = 'latest-date',
    Available = 'available',
    Low = 'low',
    Empty = 'empty',
}

export type SortOption = {
    value: SortValue;
    label: string;
};

export const listSortOptions: SortOption[] = [
    { value: SortValue.Newest, label: 'Najnowsze' },
    { value: SortValue.Oldest, label: 'Najstarsze' },
    { value: SortValue.Name, label: 'Nazwa A–Z' },
];

type SortableListItem = {
    name: string;
    createdAt: string;
};

type UseListControlsOptions<T extends SortableListItem> = {
    items: T[];
    getFilterValue: (item: T) => string;
    getSearchText: (item: T) => string;
    getSortValue?: (item: T, sort: SortValue) => string | null;
    initialSort?: SortValue;
    pageSize: number;
};

export default function useListControls<T extends SortableListItem>({
    items,
    getFilterValue,
    getSearchText,
    getSortValue,
    initialSort = SortValue.Newest,
    pageSize,
}: UseListControlsOptions<T>) {
    const [filter, setFilter] = useState('all');
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState(initialSort);
    const [page, setPage] = useState(1);
    const query = search.trim().toLocaleLowerCase('pl');

    const filteredItems = items
        .filter(
            (item) =>
                (filter === 'all' || getFilterValue(item) === filter) &&
                getSearchText(item).toLocaleLowerCase('pl').includes(query),
        )
        .sort((first, second) => {
            if (sort === SortValue.Name) {
                return first.name.localeCompare(second.name, 'pl');
            }

            if (
                sort === SortValue.EarliestDate ||
                sort === SortValue.LatestDate
            ) {
                const firstValue = getSortValue?.(first, sort) ?? null;
                const secondValue = getSortValue?.(second, sort) ?? null;

                if (firstValue === null) {
                    return secondValue === null ? 0 : 1;
                }

                if (secondValue === null) {
                    return -1;
                }

                return sort === SortValue.EarliestDate
                    ? firstValue.localeCompare(secondValue)
                    : secondValue.localeCompare(firstValue);
            }

            const firstSortValue =
                getSortValue?.(first, sort) ?? first.createdAt;
            const secondSortValue =
                getSortValue?.(second, sort) ?? second.createdAt;

            return sort === SortValue.Oldest
                ? firstSortValue.localeCompare(secondSortValue)
                : secondSortValue.localeCompare(firstSortValue);
        });

    return {
        filter,
        searchInput,
        sort,
        filteredItems,
        pagination: {
            current: page,
            defaultPageSize: pageSize,
            onChange: setPage,
        },
        onFilterChange: (value: string) => {
            setFilter(value);
            setPage(1);
        },
        onSearchInputChange: setSearchInput,
        onSearch: (value: string) => {
            setSearch(value);
            setPage(1);
        },
        onSortChange: (value: SortValue) => {
            setSort(value);
            setPage(1);
        },
    };
}
