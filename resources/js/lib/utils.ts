import type { InertiaLinkProps } from '@inertiajs/react';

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
