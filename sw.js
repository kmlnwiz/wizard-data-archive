/**
 * Service Worker（PWA 用）
 *
 * - HTML とデータ（data/*.js）… ネットワーク優先。最新を取りに行き、圏外ならキャッシュを返す
 * - CSS / JS / 画像 / フォント … キャッシュを即返しつつ、裏で最新に差し替える（stale-while-revalidate）
 * - 外部のカード画像などは触らない（ブラウザの通常の動作に任せる）
 *
 * デプロイのたびに BUILD_ID がコミット ID に置き換わる（.github/workflows/pages.yml）。
 * sw.js の中身が変わるのでブラウザが新しい版としてインストールし、古いキャッシュは activate で削除される。
 * 開いている画面は js/pwa.js が読み込み直す。
 * キャッシュの方針を変えたら VERSION も上げる。
 */
const VERSION = 'v7';
const BUILD_ID = '__BUILD_ID__';
const CACHE = `wizard-data-${VERSION}-${BUILD_ID}`;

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
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            // ブラウザの HTTP キャッシュ（GitHub Pages は 10 分）を通さず、最新を取りに行く
            .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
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

// ページ遷移以外は HTTP キャッシュを使わずサーバーに確認する（変わっていなければ 304 で軽い）。
// ページ遷移のリクエストは作り直せないので、そのまま送る。
const fetchFresh = (request) => (request.mode === 'navigate' ? fetch(request) : fetch(request, { cache: 'no-cache' }));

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
        return await putCache(request, await fetchFresh(request));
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
    const update = fetchFresh(request).then((res) => putCache(request, res)).catch(() => cached);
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
