const VERSION = 'homind-offline-v3';
const ASSETS = `${VERSION}-assets`;
const PAGES = `${VERSION}-pages`;
const META = `${VERSION}-meta`;
const READ_PATHS = /^\/(dashboard|statistics|expenses|cars|documents|supplies|routines|maintenance|things|places|settings|invitations)(\/|$)/;
const USER_KEY = '/offline-user';
let generation = 0;

function pageCacheKey(request) {
    const only = request.headers.get('X-Inertia-Partial-Data');
    const except = request.headers.get('X-Inertia-Partial-Except');
    if (!only && !except) return request;

    const url = new URL(request.url);
    url.searchParams.set('__offline_only', only || '');
    url.searchParams.set('__offline_except', except || '');
    return new Request(url, { headers: { 'X-Inertia': 'true' } });
}

async function clearPages() {
    generation += 1;
    await caches.delete(PAGES);
}

async function clearPrivateData() {
    await clearPages();
    await caches.delete(META);
}

async function rememberUser(userId) {
    const meta = await caches.open(META);
    const previous = await meta.match(USER_KEY);
    if (previous && await previous.text() !== userId) {
        await caches.delete(PAGES);
    }
    await meta.put(USER_KEY, new Response(userId));
}

async function cacheHtmlPage(url, expectedUserId) {
    const startedAt = generation;
    const request = new Request(url, { headers: { Accept: 'text/html' } });
    const response = await fetch(request);
    const userId = response.headers.get('X-Offline-User-ID');
    if (startedAt !== generation || !response.ok || response.redirected || !userId ||
        (expectedUserId && userId !== expectedUserId)) return;

    await rememberUser(userId);
    if (startedAt !== generation) return;
    await (await caches.open(PAGES)).put(request, response);
}

async function unavailable(request) {
    if (request.mode === 'navigate') {
        return await caches.match('/offline.html');
    }
    return new Response(JSON.stringify({
        component: 'offline',
        props: {},
        url: new URL(request.url).pathname,
        version: request.headers.get('X-Inertia-Version') || '',
    }), {
        headers: { 'Content-Type': 'application/json', 'X-Inertia': 'true' },
    });
}

async function reportOffline(clientId) {
    if (!clientId) return;
    const client = await self.clients.get(clientId);
    client?.postMessage('offline-data');
}

async function reportOnline(clientId) {
    if (!clientId) return;
    const client = await self.clients.get(clientId);
    client?.postMessage('online-data');
}

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(ASSETS);
        await cache.add('/offline.html');
        const manifestResponse = await fetch('/build/manifest.json');
        if (!manifestResponse.ok) {
            throw new Error('Nie udało się pobrać manifestu Vite.');
        }
        const manifest = await manifestResponse.json();
        const files = new Set();
        for (const entry of Object.values(manifest)) {
            if (entry.file && /\.(js|css)$/.test(entry.file)) files.add(`/build/${entry.file}`);
            for (const css of entry.css || []) files.add(`/build/${css}`);
        }
        const assetFiles = [...files];
        for (let index = 0; index < assetFiles.length; index += 8) {
            await Promise.all(assetFiles.slice(index, index + 8).map((file) => cache.add(file)));
        }
        try {
            await cacheHtmlPage('/dashboard');
            const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
            for (const client of clients) {
                const url = new URL(client.url);
                if (url.origin === self.location.origin && READ_PATHS.test(url.pathname)) {
                    await cacheHtmlPage(url.pathname + url.search);
                }
            }
        } catch {
            // The worker can still install when the dashboard is unavailable.
        }
        await self.skipWaiting();
    })());
});
self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) {
            if (name.startsWith('homind-offline-') && ![ASSETS, PAGES, META].includes(name)) {
                await caches.delete(name);
            }
        }
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if ((url.pathname === '/logout' && request.method === 'POST') ||
        (url.pathname === '/settings/profile' && request.method === 'DELETE')) {
        event.respondWith((async () => {
            await clearPrivateData();
            return fetch(request);
        })());
        return;
    }

    if (request.method === 'POST' &&
        (url.pathname === '/households' || /^\/settings\/households\/\d+\/(activate|leave)$/.test(url.pathname)) ||
        (request.method === 'DELETE' && /^\/settings\/households\/\d+$/.test(url.pathname))) {
        event.respondWith((async () => {
            await clearPages();
            return fetch(request);
        })());
        return;
    }

    if (request.method !== 'GET') return;

    if (/^\/(login|register|logout)(\/|$)/.test(url.pathname)) {
        event.waitUntil(clearPrivateData());
        return;
    }

    if (url.pathname.startsWith('/build/') || url.pathname.startsWith('/icons/') ||
        url.pathname === '/apple-touch-icon.png' || url.pathname === '/manifest.webmanifest') {
        event.respondWith((async () => {
            const cache = await caches.open(ASSETS);
            const cached = await cache.match(request);
            if (cached) return cached;
            const response = await fetch(request);
            if (response.ok) await cache.put(request, response.clone());
            return response;
        })());
        return;
    }

    if (!READ_PATHS.test(url.pathname) || /\/documents\/\d+\/attachments\/\d+\/download$/.test(url.pathname) ||
        (request.mode !== 'navigate' && request.headers.get('X-Inertia') !== 'true')) return;

    event.respondWith((async () => {
        const startedAt = generation;
        let response;
        try {
            response = await fetch(request);
            await reportOnline(event.clientId).catch(() => {});
        } catch {
            const cache = await caches.open(PAGES);
            await reportOffline(event.clientId).catch(() => {});
            return await cache.match(pageCacheKey(request)) ||
                await cache.match(request) || await unavailable(request);
        }

        if (response.redirected && new URL(response.url).pathname === '/login') {
            await clearPrivateData();
        }

        try {
            const userId = response.headers.get('X-Offline-User-ID');
            const isPartial = request.headers.has('X-Inertia-Partial-Data') ||
                request.headers.has('X-Inertia-Partial-Except');
            if (startedAt === generation && response.ok && !response.redirected && userId) {
                await rememberUser(userId);
                if (startedAt !== generation) return response;
                const cache = await caches.open(PAGES);
                await cache.put(pageCacheKey(request), response.clone());
                if (!isPartial && request.headers.get('X-Inertia') === 'true') {
                    event.waitUntil(cacheHtmlPage(url.pathname + url.search, userId).catch(() => {}));
                }
            }
        } catch {
            // A full cache must not prevent an online page from opening.
        }
        return response;
    })());
});
