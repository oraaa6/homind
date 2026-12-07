import type { InertiaLinkProps } from '@inertiajs/react';
import dayjs from 'dayjs';

export function formatNumber(value: number): string {
    return value.toLocaleString('pl-PL');
}

export function formatCurrency(value: number): string {
    return new Intl.NumberFormat('pl-PL', {
        style: 'currency',
        currency: 'PLN',
        maximumFractionDigits: 2,
    }).format(value);
}

export function formatDate(
    date: string | null | undefined,
    emptyLabel = 'Nie podano',
): string {
    if (!date) {
        return emptyLabel;
    }

    const parseableDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? `${date}T12:00:00`
        : date;

    return dayjs(parseableDate).format('DD.MM.YYYY');
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

export function getUrlPathname(url: string): string {
    try {
        return new URL(url).pathname;
    } catch {
        return `/${url.split(/[?#]/, 1)[0].replace(/^\/+/, '')}`;
    }
}

export function getUrlSearchParam(url: string, name: string): string | null {
    const queryStart = url.indexOf('?');
    const hashStart = url.indexOf('#');

    if (queryStart === -1 || (hashStart !== -1 && hashStart < queryStart)) {
        return null;
    }

    const queryEnd = hashStart === -1 ? url.length : hashStart;

    return new URLSearchParams(url.slice(queryStart + 1, queryEnd)).get(name);
}
