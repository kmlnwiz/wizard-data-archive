/**
 * Service Worker（PWA 用）
 *
 * - HTML とデータ（data/*.js）… ネットワーク優先。最新を取りに行き、圏外ならキャッシュを返す
 * - CSS / JS / 画像 / フォント … キャッシュを即返しつつ、裏で最新に差し替える（stale-while-revalidate）
 * - 外部のカード画像などは触らない（ブラウザの通常の動作に任せる）
 *
 * 内容を大きく変えたら VERSION を上げると、古いキャッシュが削除される。
 */
const VERSION = 'v1';
const CACHE = `wizard-data-${VERSION}`;

// インストール時に最低限オフラインで開けるようにしておくファイル
const PRECACHE = [
    './',
    './index.html',
    './manifest.webmanifest',
    './css/bootstrap.css',
    './css/bootstrap-icons.min.css',
    './css/custom.css',
    './js/bootstrap.bundle.min.js',
    './js/jquery-3.6.0.slim.min.js',
    './js/common.js',
    './js/home.js',
    './img/materials/Loading.gif',
    './img/icons/icon-192.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => cache.addAll(PRECACHE))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k.startsWith('wizard-data-') && k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

const putCache = async (request, response) => {
    if (response && response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
    }
    return response;
};

// ネットワーク優先（失敗したらキャッシュ）
const networkFirst = async (request) => {
    try {
        return await putCache(request, await fetch(request));
    } catch (e) {
        const cached = await caches.match(request, { ignoreSearch: request.mode === 'navigate' });
        if (cached) return cached;
        if (request.mode === 'navigate') return caches.match('./index.html');
        throw e;
    }
};

// キャッシュ優先＋裏で更新
const staleWhileRevalidate = async (request, event) => {
    const cached = await caches.match(request);
    const update = fetch(request).then((res) => putCache(request, res)).catch(() => cached);
    if (cached) {
        event.waitUntil(update);
        return cached;
    }
    return update;
};

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.includes('/data/')) {
        event.respondWith(networkFirst(request));
    } else {
        event.respondWith(staleWhileRevalidate(request, event));
    }
});
