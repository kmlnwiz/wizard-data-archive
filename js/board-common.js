/**
 * ボード表示の共通処理（総合ボード / 全体デイリー）
 *
 * カード1枚の HTML・10件ずつの列組み・見出し・詳細モーダルの枠は
 * 総合とデイリーでほぼ同じなので、ここにまとめている。
 * Board.js / Daily.js は「違うところ」（設定値と詳細モーダルの中身）だけを持つ。
 *
 * 詳細モーダルは、以前はボード描画のたびに全件分（最大50個）作っていたが、
 * カードを押したときに1件分だけ作るようにした（描画が軽くなる）。
 */
const BoardCommon = (() => {

    const ROWS_PER_COLUMN = 10;
    const cardImg = (id) => `https://i-cf.quiz.colopl.jp/img/card/small/${id}_0.png`;
    const NO_DRAG = 'onselectstart="return false;" onmousedown="return false;"';

    /** 表示用の HTML エスケープ（ユーザー名などに記号が入っていても崩れないように） */
    const esc = (str) => _.escape(String(str ?? ''));

    /* ---------- カード ---------- */

    /** カード左側：上位はカード画像 + 金銀銅の数字、それ以外は順位の数字 */
    const rankArea = (row, kind) => {
        if (row.rank <= kind.medalMax) {
            const grandslam = row.isGrandslam && row.rank === 1;
            const img = `<img class="p-0 m-0${grandslam ? '' : ` board-data-img bd-data-img-rank${row.rank}`}" src="${cardImg(row.img)}" style="height:62px; width:62px;" ${NO_DRAG} loading="lazy" alt=""/>`;
            const inner = grandslam
                ? `<div class="grandslam p-0 m-0 board-data-img bd-data-img-rank${row.rank}" style="height:62px; width:62px;">${img}</div>`
                : img;
            return `<div style="height:62px; width:62px;">${inner}</div><div class="bd-data-rank${row.rank}"></div>`;
        }
        const cls = row.rank <= kind.redMax ? 'bd-data-rank-top10' : 'bd-data-rank';
        return `<div class="text-center ${cls}" style="height:64px; width:64px; font-size:2.5em;">${row.rank}</div>`;
    };

    /** 上下とのポイント差（2マスの格子に入れるので、桁数が違っても位置が揃う） */
    const marginItem = (icon, value, hidden) =>
        `<span class="bd-margin-item${hidden ? ' invisible' : ''}"><i class="bi ${icon}"></i>${value.toLocaleString()} Pt</span>`;

    /** カード下段：ポイント差 ⇄ 平均時速（CSS でクロスフェード、画像出力では平均時速のみ） */
    const bottomInfo = (row, kind) => {
        if (row.userName === '') return '<div class="bd-info-swap"></div>';
        return `<div class="bd-info-swap">`
            + `<div class="bd-info-margin">`
            + marginItem('bi-caret-up', row.marginPoint.higher, row.rank === 1)
            + marginItem('bi-caret-down', row.marginPoint.lower, row.rank === kind.lastRank)
            + `</div>`
            + `<div class="bd-info-speed"><i class="bi bi-speedometer2 me-1"></i>${toThousandDecimal(row.avgSpeed)} Pt/h</div>`
            + `</div>`;
    };

    /**
     * カード1枚
     * 右側は「名前 / ポイント / 下段（情報＋ロゴ）」の3段を flex で組み、
     * 各段は1行に固定（はみ出す分は省略）する。
     * → 画面幅やフォントの違い（スマホ・画像化）でロゴが折り返して崩れることがない。
     */
    const card = (row, index, kind) => {
        const known = row.userName !== '';
        const attrs = known ? ` data-detail="${index}" role="button" tabindex="0" aria-label="${esc(row.userName)} の詳細"` : '';
        return `<div class="mb-1 border border-wiz border-1 board-data rounded d-flex flex-row p-0${known ? '' : ' board-data-unknown'}"${attrs}>`
            + rankArea(row, kind)
            + `<div class="bd-data-body">`
            + `<div class="bd-data-top">`
            + `<span class="bd-data-username fw-bold">${known ? esc(row.userName) : 'unknown'}</span>`
            + (kind.dayTag ? `<span class="px-1 small border-bottom border-start border-wiz bg-dark bd-data-day">${row.day}日目</span>` : '')
            + `</div>`
            + `<div class="fw-bold pe-2 text-end bd-data-point border-bottom border-wiz">${row.point !== 0 ? row.point.toLocaleString() : ''} Pt</div>`
            + `<div class="small fw-bold bd-data-bottom-info">`
            + bottomInfo(row, kind)
            + `<img class="bd-data-logo" src="../img/logoImg/${row.eventImg}.png" width="57" height="22" alt="" loading="lazy">`
            + `</div>`
            + `</div>`
            + `</div>`;
    };

    /* ---------- ボード全体 ---------- */

    /**
     * 見出し（右端に画像化ボタン）
     * ページ側で BoardImage.setMenu() が登録されていれば、並び順などを選べるメニューにする
     */
    const heading = (kind, hasRows) => {
        let button = '';
        if (hasRows && typeof BoardImage !== 'undefined') {
            const menu = BoardImage.getMenu(kind.area);
            const label = `<i class="bi bi-image"></i><span class="ms-1">画像保存</span>`;
            button = menu
                ? `<div class="dropdown board-image-dd">`
                    + `<button type="button" class="btn btn-sm board-image-btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="ボードを画像で保存">${label}</button>`
                    + `<ul class="dropdown-menu dropdown-menu-end board-image-menu">`
                    + (menu.header ? `<li><h6 class="dropdown-header">${menu.header}</h6></li>` : '')
                    + menu.items.map((item, i) => `<li><button type="button" class="dropdown-item" data-board-image-menu="${kind.area}" data-index="${i}"><i class="bi ${item.icon || 'bi-image'} me-2"></i>${item.label}</button></li>`).join('')
                    + `</ul></div>`
                : `<button type="button" class="btn btn-sm board-image-btn" data-board-image="${kind.area}" title="画像で保存" aria-label="ボードを画像で保存">${label}</button>`;
        }
        return `<div class="p-2 border border-2 border-wiz rounded text-center fw-bold h4 heading-bar text-white position-relative">${kind.title}${button}</div>`;
    };

    /**
     * ボードの HTML を作る（10件ずつ縦に並べた列を、画面幅に応じて横に並べる）
     * 画像出力は同じ HTML を使うので、見た目は常に一致する
     */
    const build = (rows, kind) => {
        let html = heading(kind, rows.length > 0);
        if (!rows.length) {
            return html + `<div class="bg-film text-dark rounded text-center mb-0 p-3"><i class="bi bi-exclamation-triangle me-2 h3 fw-bold"></i><div>${kind.emptyText}</div></div>`;
        }
        html += `<div class="board-panel"><div class="row ${kind.rowCols} g-1">`;
        _.chunk(rows, ROWS_PER_COLUMN).forEach((column, c) => {
            html += `<div class="d-flex flex-column mt-0">`;
            column.forEach((row, r) => { html += card(row, c * ROWS_PER_COLUMN + r, kind); });
            html += `</div>`;
        });
        return html + `</div></div>`;
    };

    /* ---------- 詳細モーダル（押したときに1件分だけ作る） ---------- */

    const kinds = {};

    const modalHtml = (row, kind) => `
        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
            <div class="modal-content border-wiz bg-wiz text-white">
                <div class="modal-header border-wiz p-2">
                    <h5 class="modal-title" id="board-detail-title">
                        <img class="p-0 m-0 board-data-img rounded" src="${cardImg(row.img)}" style="height:42px; width:42px;" ${NO_DRAG} alt=""/>
                        <span class="ms-2 fw-bold">${esc(row.userName)}</span>
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="閉じる"></button>
                </div>
                <div class="modal-body">
                    <dl class="row m-0 align-items-center">${kind.detail(row)}</dl>
                </div>
                <div class="modal-footer border-wiz p-1">
                    <small class="mx-auto fw-bold">
                        <a href="cup-data.html?id=${row.eventId}"><img class="quiz-img" src="../img/logoImg/${row.eventImg}.png" style="height:2rem;" alt=""></a>
                        ${kind.footerLabel(row)}
                    </small>
                    <a class="btn btn-success bg-gradient me-2" href="user-result.html?user=${encodeURIComponent(row.alias)}">個人成績</a>
                    <button type="button" class="btn btn-secondary bg-gradient" data-bs-dismiss="modal">Close</button>
                </div>
            </div>
        </div>`;

    const getDetailModal = () => {
        let el = document.getElementById('board-detail-modal');
        if (!el) {
            $('body').append('<div class="modal fade" id="board-detail-modal" tabindex="-1" aria-labelledby="board-detail-title" aria-hidden="true"></div>');
            el = document.getElementById('board-detail-modal');
        }
        return el;
    };

    const openDetail = (cardEl) => {
        const $area = $(cardEl).closest('[data-board-kind]');
        const kind = kinds[$area.attr('data-board-kind')];
        const row = ($area.data('rows') || [])[Number($(cardEl).attr('data-detail'))];
        if (!kind || !row) return;
        const el = getDetailModal();
        el.innerHTML = modalHtml(row, kind);
        bootstrap.Modal.getOrCreateInstance(el).show();
    };

    $(document).on('click', '[data-board-kind] .board-data[data-detail]', function () {
        openDetail(this);
    });
    $(document).on('keydown', '[data-board-kind] .board-data[data-detail]', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openDetail(this);
        }
    });

    /** 詳細モーダル内の順位表示（上位は装飾付き） */
    const rankLabel = (rank, medalMax, redMax) => {
        if (rank <= medalMax) return `<span class="h6 modal-rank${rank}">${rank}</span> 位`;
        if (rank <= redMax) return `<span class="h6 modal-rank-top10 fw-bold">${rank}</span> 位`;
        return `<span class="h5">${rank}</span> 位`;
    };

    /**
     * ボードの種類を登録して、作成・表示用の関数を返す
     * @param {string} name 種類名
     * @param {object} kind 設定（title, area, rowCols, medalMax, redMax, lastRank, dayTag, emptyText, detail, footerLabel）
     */
    const register = (name, kind) => {
        kinds[name] = kind;
        return {
            build: (rows) => ({ html: build(rows, kind) }),
            output: (rows) => {
                $(kind.area).attr('data-board-kind', name).html(build(rows, kind)).data('rows', rows);
            },
        };
    };

    return { register, rankLabel, esc };
})();
