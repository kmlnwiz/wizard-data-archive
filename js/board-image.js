/**
 * ボード画像出力
 *
 * 表示中のボード（総合ボード / 全体デイリー）を、端末に関係なく
 * PC表示のレイアウト（10件 × 最大5列）で PNG 画像にする。
 *
 * - 画像化には modern-screenshot を使用（ブラウザの描画をそのまま画像化するので、
 *   順位の金属文字など CSS の装飾も崩れない）
 * - 外部サイトのカード画像は「直接取得 → 画像プロキシ経由 → 代替画像」の順で取り込み、
 *   画像が欠けたり、キャンバスが汚染されて保存できなくなったりするのを防ぐ
 *
 * 使い方：ボード見出しのボタンに data-board-image="#出力先セレクタ" を付けるだけ
 */
const BoardImage = (() => {

    const COLUMN_WIDTH = 280; // PC表示（xxl）の1列の幅
    const ROWS_PER_COLUMN = 10;
    const MAX_COLUMNS = 5;

    // このスクリプトの場所を基準に代替画像のパスを決める
    const scriptUrl = document.currentScript ? document.currentScript.src : location.href;
    const FALLBACK_IMAGE = new URL('../img/materials/card_undefined.png', scriptUrl).href;

    // CORS に対応していない画像を取り込むための画像プロキシ
    const PROXIES = [
        (url) => `https://wsrv.nl/?url=${encodeURIComponent(url)}`,
    ];

    /* ---------- 画像の取り込み ---------- */

    const cache = new Map();

    const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });

    const fetchAsDataUrl = async (url) => {
        const res = await fetch(url, { mode: 'cors', cache: 'force-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        if (!blob.type.startsWith('image/')) throw new Error('not image');
        return blobToDataUrl(blob);
    };

    /** 外部画像を data URL にする（失敗したら次の手段へ） */
    const loadImage = (url) => {
        if (!cache.has(url)) {
            cache.set(url, (async () => {
                const candidates = [url, ...PROXIES.map((proxy) => proxy(url)), FALLBACK_IMAGE];
                for (const candidate of candidates) {
                    try {
                        return await fetchAsDataUrl(candidate);
                    } catch (e) {
                        // 次の候補へ
                    }
                }
                return false; // modern-screenshot 標準の取得処理に任せる
            })());
        }
        return cache.get(url);
    };

    /** modern-screenshot 用：同一オリジン・data URL は標準処理、外部だけ独自取得 */
    const fetchFn = (url) => {
        if (url.startsWith('data:') || new URL(url, location.href).origin === location.origin) {
            return Promise.resolve(false);
        }
        return loadImage(url);
    };

    /* ---------- フォントの埋め込み ----------
     * modern-screenshot は「文字として書かれたテキスト」から使用フォントを集めるため、
     * ::before / ::after で描くアイコン（bootstrap-icons）や順位数字のフォントは
     * 自動では画像に入らない。そこでフォントを data URL にして明示的に渡す。
     */
    const EMBED_FONTS = [
        { family: 'bootstrap-icons', url: '../css/fonts/bootstrap-icons.woff2', style: 'normal', weight: 'normal' },
        { family: 'RankDigits', url: '../css/fonts/rank-digits.woff2', style: 'italic', weight: '900' },
    ];

    let fontCssPromise = null;
    const getFontCss = () => {
        if (!fontCssPromise) {
            fontCssPromise = Promise.all(EMBED_FONTS.map(async (f) => {
                try {
                    const res = await fetch(new URL(f.url, scriptUrl).href);
                    const dataUrl = await blobToDataUrl(await res.blob());
                    return `@font-face{font-family:"${f.family}";font-style:${f.style};font-weight:${f.weight};src:url(${dataUrl}) format("woff2");}`;
                } catch (e) {
                    return '';
                }
            })).then((list) => list.join('\n'));
        }
        return fontCssPromise;
    };

    /* ---------- 出力用 DOM の組み立て ---------- */

    /** 表示中のデータから見出しを作る（1つの魔道杯ならその名前） */
    const buildTitle = (rows, fallback) => {
        const ids = _.uniq(rows.map((r) => r.eventId));
        if (ids.length === 1 && rows[0].eventName) {
            const r = rows[0];
            return `
                <img src="../img/logoImg/${r.eventImg}.png" alt="" class="board-export-logo">
                <div>
                    <div class="board-export-sub">${r.eventYear}/${r.eventImg.slice(2, 4)}　${fallback}</div>
                    <div class="board-export-name">${_.escape(r.eventName)}</div>
                </div>`;
        }
        return `<div class="board-export-name">${fallback}</div>`;
    };

    const buildStage = ($area) => {
        const rows = $area.data('rows') || [];
        const heading = $area.find('.heading-bar').first().clone().children().remove().end().text().trim();
        const $groups = $area.find('.row > .d-flex.flex-column');
        const columns = Math.min(MAX_COLUMNS, Math.max(1, $groups.length));

        const $stage = $(`
            <div class="board-export" style="width:${columns * COLUMN_WIDTH + 24}px">
                <div class="board-export-title">${buildTitle(rows, heading)}</div>
                <div class="board-export-grid" style="grid-template-columns:repeat(${columns}, 1fr)"></div>
                <div class="board-export-footer">魔道杯データ</div>
            </div>`);

        $groups.each((_, group) => {
            const $col = $(group).clone().removeClass('mt-0');
            // 遅延読み込みを解除して必ず描画させる
            $col.find('img').removeAttr('loading');
            $stage.find('.board-export-grid').append($col);
        });

        return $stage;
    };

    /* ---------- 結果表示用モーダル ---------- */

    const getModal = () => {
        let el = document.getElementById('board-image-modal');
        if (!el) {
            $('body').append(`
                <div class="modal fade" id="board-image-modal" tabindex="-1" aria-labelledby="board-image-modal-title" aria-hidden="true">
                    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-xl">
                        <div class="modal-content border-wiz bg-wiz text-white">
                            <div class="modal-header border-wiz p-2">
                                <h5 class="modal-title fw-bold" id="board-image-modal-title"><i class="bi bi-image me-2"></i>ボード画像</h5>
                                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="閉じる"></button>
                            </div>
                            <div class="modal-body text-center p-2">
                                <div class="board-image-loading py-5">
                                    <div class="spinner-border text-light mb-2" role="status"></div>
                                    <div>画像を作成しています…</div>
                                </div>
                                <div class="board-image-error alert alert-danger d-none mb-0"></div>
                                <img class="board-image-result img-fluid d-none rounded border border-wiz" alt="ボード画像">
                                <div class="board-image-hint small mt-2 d-none">スマホは画像を長押しして保存することもできます。</div>
                            </div>
                            <div class="modal-footer border-wiz p-2 justify-content-center">
                                <button type="button" class="btn btn-outline-light board-image-share d-none"><i class="bi bi-share me-1"></i>共有</button>
                                <a class="btn btn-success bg-gradient board-image-download disabled" download><i class="bi bi-download me-1"></i>保存</a>
                            </div>
                        </div>
                    </div>
                </div>`);
            el = document.getElementById('board-image-modal');
        }
        return el;
    };

    const setModalState = ($modal, state, payload) => {
        $modal.find('.board-image-loading').toggleClass('d-none', state !== 'loading');
        $modal.find('.board-image-error').toggleClass('d-none', state !== 'error').text(state === 'error' ? payload : '');
        $modal.find('.board-image-result, .board-image-hint').toggleClass('d-none', state !== 'done');
        $modal.find('.board-image-download').toggleClass('disabled', state !== 'done');
        $modal.find('.board-image-share').addClass('d-none');
    };

    const dataUrlToFile = async (dataUrl, filename) => {
        const blob = await (await fetch(dataUrl)).blob();
        return new File([blob], filename, { type: 'image/png' });
    };

    /* ---------- 出力 ---------- */

    let busy = false;

    const exportBoard = async (areaSelector) => {
        if (busy) return;
        const $area = $(areaSelector);
        if (!$area.find('.board-data').length) return;

        busy = true;
        const modalEl = getModal();
        const $modal = $(modalEl);
        setModalState($modal, 'loading');
        bootstrap.Modal.getOrCreateInstance(modalEl).show();

        const $stage = buildStage($area).appendTo('body');
        try {
            const dataUrl = await modernScreenshot.domToPng($stage[0], {
                scale: 2,
                fetchFn,
                font: { cssText: await getFontCss() },
                fetch: { placeholderImage: FALLBACK_IMAGE },
                // ボタン類は画像に含めない
                filter: (node) => !(node.classList && node.classList.contains('board-image-btn')),
            });

            const rows = $area.data('rows') || [];
            const ids = _.uniq(rows.map((r) => r.eventId));
            const filename = `${ids.length === 1 ? `cup${ids[0]}_` : ''}${areaSelector.replace(/\W/g, '').toLowerCase()}.png`;

            $modal.find('.board-image-result').attr('src', dataUrl);
            $modal.find('.board-image-download').attr({ href: dataUrl, download: filename });
            setModalState($modal, 'done');

            // 共有に対応した端末（主にスマホ）は共有ボタンも出す
            const file = await dataUrlToFile(dataUrl, filename);
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                $modal.find('.board-image-share').removeClass('d-none').off('click').on('click', () => {
                    navigator.share({ files: [file] }).catch(() => {});
                });
            }
        } catch (e) {
            console.error(e);
            setModalState($modal, 'error', '画像の作成に失敗しました。時間をおいて再度お試しください。');
        } finally {
            $stage.remove();
            busy = false;
        }
    };

    // 出力ボタン（ボードは何度も再描画されるのでイベント委譲）
    $(document).on('click', '[data-board-image]', function (e) {
        e.preventDefault();
        e.stopPropagation();
        exportBoard($(this).data('board-image'));
    });

    return { export: exportBoard, loadImage };
})();
