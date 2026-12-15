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
        { family: 'RankDigits', url: '../css/fonts/rank-digits.woff2', style: 'italic', weight: '800' },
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

    /**
     * 画像化用の舞台を組む
     * @param {jQuery} $area  ボード（.row > .d-flex.flex-column が10件ずつの列）を含む要素
     * @param {string} [titleHtml] 見出し（省略時は表示中のデータから自動で作る）
     */
    const buildStage = ($area, titleHtml) => {
        const rows = $area.data('rows') || [];
        const heading = $area.find('.heading-bar').first().clone().children().remove().end().text().trim();
        const $groups = $area.find('.row > .d-flex.flex-column');
        const columns = Math.min(MAX_COLUMNS, Math.max(1, $groups.length));

        const $stage = $(`
            <div class="board-export board-panel" style="width:${columns * COLUMN_WIDTH + 24}px">
                <div class="board-export-title">${titleHtml || buildTitle(rows, heading)}</div>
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
                                    <div>画像を作成しています… <span class="board-image-progress"></span></div>
                                </div>
                                <div class="board-image-error alert alert-danger d-none mb-0"></div>
                                <div class="board-image-results d-none"></div>
                                <div class="board-image-hint small mt-2 d-none">スマホは画像を長押しして保存することもできます。</div>
                            </div>
                            <div class="modal-footer border-wiz p-2 justify-content-center">
                                <button type="button" class="btn btn-outline-light board-image-share d-none"><i class="bi bi-share me-1"></i>共有</button>
                                <button type="button" class="btn btn-success bg-gradient board-image-download" disabled><i class="bi bi-download me-1"></i><span>保存</span></button>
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
        $modal.find('.board-image-results, .board-image-hint').toggleClass('d-none', state !== 'done');
        $modal.find('.board-image-download').prop('disabled', state !== 'done');
        $modal.find('.board-image-share').addClass('d-none');
        if (state === 'loading') $modal.find('.board-image-results').empty();
    };

    const dataUrlToFile = async (dataUrl, filename) => {
        const blob = await (await fetch(dataUrl)).blob();
        return new File([blob], filename, { type: 'image/png' });
    };

    const download = (dataUrl, filename) => {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
    };

    /* ---------- 出力 ---------- */

    const capture = async ($stage) => modernScreenshot.domToPng($stage[0], {
        scale: 2,
        backgroundColor: '#000',   // 角や余白も含めて背景を黒で塗る
        fetchFn,
        font: { cssText: await getFontCss() },
        fetch: { placeholderImage: FALLBACK_IMAGE },
        // ボタン類は画像に含めない
        filter: (node) => !(node.classList && node.classList.contains('board-image-btn')),
    });

    let busy = false;

    /**
     * 複数枚の画像を作ってモーダルに表示する
     * @param {Array<{$area: jQuery, title?: string, filename: string}>} jobs 1枚ごとの設定
     */
    const run = async (jobs) => {
        if (busy || !jobs.length) return;
        busy = true;
        const modalEl = getModal();
        const $modal = $(modalEl);
        setModalState($modal, 'loading');
        bootstrap.Modal.getOrCreateInstance(modalEl).show();

        const results = [];
        try {
            for (const [i, job] of jobs.entries()) {
                $modal.find('.board-image-progress').text(jobs.length > 1 ? `（${i + 1} / ${jobs.length}）` : '');
                const $stage = buildStage(job.$area, job.title).appendTo('body');
                try {
                    results.push({ dataUrl: await capture($stage), filename: job.filename });
                } finally {
                    $stage.remove();
                }
            }

            // 結果を表示（複数枚なら番号付きで並べ、1枚ずつ保存もできる）
            const $results = $modal.find('.board-image-results');
            results.forEach((r, i) => {
                const $fig = $('<figure class="mb-3">');
                if (results.length > 1) {
                    $fig.append(`<figcaption class="small mb-1">${i + 1} / ${results.length}</figcaption>`);
                }
                $fig.append($('<img class="img-fluid rounded border border-wiz" alt="ボード画像">').attr('src', r.dataUrl));
                if (results.length > 1) {
                    $('<button type="button" class="btn btn-sm btn-outline-light mt-1"><i class="bi bi-download me-1"></i>この画像を保存</button>')
                        .on('click', () => download(r.dataUrl, r.filename))
                        .appendTo($fig);
                }
                $results.append($fig);
            });
            $modal.find('.board-image-download span').text(results.length > 1 ? `すべて保存（${results.length}枚）` : '保存');
            $modal.find('.board-image-download').off('click').on('click', () => {
                results.forEach((r, i) => setTimeout(() => download(r.dataUrl, r.filename), i * 400));
            });
            setModalState($modal, 'done');

            // 共有に対応した端末（主にスマホ）は共有ボタンも出す
            const files = await Promise.all(results.map((r) => dataUrlToFile(r.dataUrl, r.filename)));
            if (navigator.canShare && navigator.canShare({ files })) {
                $modal.find('.board-image-share').removeClass('d-none').off('click').on('click', () => {
                    navigator.share({ files }).catch(() => {});
                });
            }
        } catch (e) {
            console.error(e);
            setModalState($modal, 'error', '画像の作成に失敗しました。時間をおいて再度お試しください。');
        } finally {
            busy = false;
        }
    };

    /** 画面に表示中のボードを1枚の画像にする */
    const exportBoard = (areaSelector) => {
        const $area = $(areaSelector);
        if (!$area.find('.board-data').length) return;
        const rows = $area.data('rows') || [];
        const ids = _.uniq(rows.map((r) => r.eventId));
        const filename = `${ids.length === 1 ? `cup${ids[0]}_` : ''}${areaSelector.replace(/\W/g, '').toLowerCase()}.png`;
        return run([{ $area, filename }]);
    };

    /**
     * 任意のデータを 50件（10件 × 5列）ずつの画像にする（個人成績など）
     * @param {object}   opts
     * @param {Array}    opts.rows     ボードに並べるデータ
     * @param {Function} opts.build    ボードの HTML を作る関数（overall_board_build など）
     * @param {string}   opts.title    見出し
     * @param {string}   [opts.icon]   見出しに付けるカード画像のID
     * @param {string}   opts.filename ファイル名（拡張子なし）
     */
    const exportRows = ({ rows, build, title, icon, filename }) => {
        const perImage = ROWS_PER_COLUMN * MAX_COLUMNS;
        const chunks = _.chunk(rows, perImage);
        const jobs = chunks.map((chunk, i) => {
            const $area = $('<div>').html(build(chunk).html).data('rows', chunk);
            const from = i * perImage + 1;
            const to = from + chunk.length - 1;
            const titleHtml = `
                ${icon ? `<img src="https://i-cf.quiz.colopl.jp/img/card/small/${icon}_0.png" alt="" class="board-export-icon">` : ''}
                <div>
                    <div class="board-export-sub">全${rows.length}件中 ${from}〜${to}件目${chunks.length > 1 ? `（${i + 1}/${chunks.length}枚目）` : ''}</div>
                    <div class="board-export-name">${_.escape(title)}</div>
                </div>`;
            return { $area, title: titleHtml, filename: `${filename}${chunks.length > 1 ? `_${i + 1}` : ''}.png` };
        });
        return run(jobs);
    };

    /* ---------- ページごとの画像化メニュー ----------
     * 例：個人成績ページでは「表示中の1ページ分」ではなく「全件」を、
     *     並び順を選んで画像化したいので、見出しのボタンをメニューにする。
     *     setMenu(エリア, { header, items: [{ label, icon, run }] })
     */
    const menus = {};
    const setMenu = (areaSelector, menu) => { menus[areaSelector] = menu; };
    const getMenu = (areaSelector) => menus[areaSelector];

    // 出力ボタン（ボードは何度も再描画されるのでイベント委譲）
    $(document).on('click', '[data-board-image]', function (e) {
        e.preventDefault();
        e.stopPropagation();
        exportBoard($(this).data('board-image'));
    });
    $(document).on('click', '[data-board-image-menu]', function (e) {
        e.preventDefault();
        const menu = menus[$(this).data('board-image-menu')];
        const item = menu && menu.items[Number($(this).data('index'))];
        if (item) item.run();
    });

    return { export: exportBoard, exportRows, loadImage, setMenu, getMenu };
})();
