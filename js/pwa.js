/**
 * PWA：Service Worker の登録と、新しい版の反映（全ページの <head> で読み込み）
 * sw.js はサイトのルートに置き、このファイル（js/pwa.js）から見た相対位置で登録する。
 * → GitHub Pages のサブパス公開でも、ページの階層に関係なく正しい場所を指す。
 *
 * 新しい版の反映:
 *   デプロイのたびに sw.js の中身が変わる（.github/workflows/pages.yml）。
 *   - ページを開いたとき・アプリに戻ってきたとき … sw.js を確認し、新しい版ならその場で読み込み直す
 *   - 表示中（5 分ごとに確認）… 見ている途中で画面が飛ばないよう読み込み直さない
 *     （次にページを開いたときには新しい版になっている）
 */
(() => {
    if (!('serviceWorker' in navigator)) return;
    const swUrl = new URL('../sw.js', document.currentScript.src);
    const CHECK_INTERVAL_MS = 5 * 60 * 1000;
    // 開いた・戻ってきた直後とみなす時間。この間に新しい版へ切り替わったら読み込み直す
    const RELOAD_WINDOW_MS = 15 * 1000;

    // すでに古い SW が画面を制御していたときだけ読み込み直す（初回インストール時は読み込み直さない）
    const hadController = Boolean(navigator.serviceWorker.controller);
    let shownAt = Date.now();
    let reloading = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return;
        const justShown = Date.now() - shownAt < RELOAD_WINDOW_MS;
        if (document.visibilityState === 'hidden' || justShown) {
            reloading = true;
            window.location.reload();
        }
    });

    window.addEventListener('load', () => {
        // updateViaCache: 'none' … sw.js 自体をブラウザの HTTP キャッシュから読まず、毎回サーバーに確認する
        navigator.serviceWorker.register(swUrl, { updateViaCache: 'none' }).then((reg) => {
            const checkUpdate = () => reg.update().catch(() => { /* オフラインなど */ });

            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState !== 'visible') return;
                shownAt = Date.now();
                checkUpdate();
            });
            // ブラウザの「戻る」でキャッシュから復元されたときも、戻ってきたのと同じ扱い
            window.addEventListener('pageshow', (e) => {
                if (!e.persisted) return;
                shownAt = Date.now();
                checkUpdate();
            });
            window.setInterval(() => {
                if (document.visibilityState === 'visible') checkUpdate();
            }, CHECK_INTERVAL_MS);
        }).catch(() => { /* 非対応環境では何もしない */ });
    });
})();
