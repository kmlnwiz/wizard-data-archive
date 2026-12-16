/**
 * PWA：Service Worker の登録（全ページの <head> で読み込み）
 * sw.js はサイトのルートに置き、このファイル（js/pwa.js）から見た相対位置で登録する。
 * → GitHub Pages のサブパス公開でも、ページの階層に関係なく正しい場所を指す。
 */
(() => {
    if (!('serviceWorker' in navigator)) return;
    const swUrl = new URL('../sw.js', document.currentScript.src);
    window.addEventListener('load', () => {
        navigator.serviceWorker.register(swUrl).catch(() => { /* 非対応環境では何もしない */ });
    });
})();
