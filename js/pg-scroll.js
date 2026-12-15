/**
 * ページ内スクロール（フッターの ▲▼ ボタン・ページ内リンク・下部ページ送り）
 *
 * 以前は端末（スマホ / タブレット / PC）ごとに同じ処理を3回書いていたが、
 * 違いはスクロール速度だけだったので1つにまとめた。
 * スマホ・タブレットはなめらかに、PC は即座に移動する。
 */
$(function () {
    const isTouchDevice = /iPhone|iPad|Android/.test(navigator.userAgent);
    const behavior = isTouchDevice ? 'smooth' : 'auto';

    const scrollToY = (top) => window.scrollTo({ top: Math.max(0, top), behavior });

    // 上部に追従している要素の高さ（その分だけ手前で止める）
    const stickyOffset = () => ($('.search-sticky').length ? $('.search-sticky').outerHeight() : 0) + 8;

    // フッターの ▲ ▼
    $('#pg-scroll-top').on('click', () => scrollToY(0));
    $('#pg-scroll-bottom').on('click', () => scrollToY(document.documentElement.scrollHeight));

    // ページ内リンク
    $(document).on('click', 'a[href^="#"]:not([data-bs-toggle])', function (e) {
        const href = $(this).attr('href');
        const $target = href === '#' ? $('html') : $(href);
        if (!$target.length) return;
        e.preventDefault();
        scrollToY($target.offset().top);
    });

    // 下部のページ送りを押したら、上部のページ送りの位置まで戻る
    $(document).on('click', '.pagination-bottom .page-item:not(.disabled)', function () {
        const $target = $($(this).closest('[data-scroll-to]').data('scroll-to'));
        if ($target.length) scrollToY($target.offset().top - stickyOffset());
    });

});
