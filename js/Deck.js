/**
 * デッキ表示（魔道杯ページ・デッキページ・個人成績ページで共通）
 *
 * 高速化のポイント
 * 1. 精霊の詳細モーダルは「押したときに1つだけ」作る
 *    （以前は全精霊分を最初に作っていた：デッキ一覧ページでは約2,000個）
 * 2. 魔道杯がたくさんあるときは、最初は少しだけ描画し、
 *    画面の下に近づいたら続きを描画する（デッキ一覧ページなど）
 * 3. HTML は配列に貯めて最後に1回だけ結合・挿入する
 */
const DeckView = (() => {

    const FIRST_CHUNK = 6;   // 最初に描画する魔道杯の数
    const NEXT_CHUNK = 8;    // スクロールで追加する魔道杯の数
    const CARD_URL = (id, size = 'small', variant = 0) => `https://i-cf.quiz.colopl.jp/img/card/${size}/${id}_${variant}.png`;
    const FRAME_URL = (frame) => `https://i-cf.quiz.colopl.jp/img/pvnranking/frame/${frame}.png`;
    const NO_DRAG = 'onselectstart="return false;" onmousedown="return false;"';
    const esc = (s) => _.escape(String(s ?? ''));

    // 描画中の精霊情報（モーダルを作るときに参照する）
    let cards = [];
    // 描画のたびに増える番号（古い描画の続きが走らないようにする）
    let generation = 0;
    let observer = null;

    /*
     * 表示のしかた（案E：順位を大きく）
     *
     * 各デッキの左端に「何で入賞したか」を大きく出す。
     *   総合1〜3位       … 金・銀・銅の 1 / 2 / 3（下に「総合」）
     *   全体デイリーのみ … 青の日目（例：2、2・4、1〜4。下に「日目」）
     *   総合1P           … 1P
     *   全体デイリー表彰台 … 表彰台
     * 左端に出しきれない結果（例：総合1位＋デイリー2日目のデイリー分）だけを、名前の横にバッジで出す。
     *
     * data の result の番号：1〜3＝総合順位、4〜7＝1〜4日目のデイリー、8＝総合1P、9＝全体デイリー表彰台
     */

    const daysOf = (deck) => deck.result.filter((r) => r >= 4 && r <= 7).map((r) => r - 3).sort((a, b) => a - b);
    const topOf = (deck) => [1, 2, 3].find((r) => deck.result.includes(r));

    // 日目の表記：3日以上連続なら「1〜4」、それ以外は「2・4」「1・3・4」
    const daysLabel = (days) => (days.length >= 3 && days[days.length - 1] - days[0] === days.length - 1)
        ? `${days[0]}〜${days[days.length - 1]}`
        : days.join('・');

    /** 左端の欄。shows には、ここに出した結果の番号を入れて返す（バッジと重複させないため） */
    const rankCell = (deck) => {
        const top = topOf(deck);
        if (top) return { html: `<div class="dk-rank dk-r${top}">${top}<small>総合</small></div>`, shows: [1, 2, 3] };
        const days = daysOf(deck);
        if (days.length) {
            const label = daysLabel(days);
            // 文字数に応じて大きさを変え、欄の幅に1行で収める
            const size = label.length <= 1 ? '' : label.length <= 3 ? ' dk-multi' : ' dk-multi-long';
            return { html: `<div class="dk-rank dk-rd${size}">${label}<small>日目</small></div>`, shows: [4, 5, 6, 7] };
        }
        if (deck.result.includes(8)) return { html: `<div class="dk-rank dk-rp">1P<small>総合</small></div>`, shows: [8] };
        if (deck.result.includes(9)) return { html: `<div class="dk-rank dk-rp dk-sm">表彰台<small>全体D</small></div>`, shows: [9] };
        return { html: `<div class="dk-rank dk-rn">—</div>`, shows: [] };
    };

    /** 名前の横のバッジ（左端に出していない結果だけ） */
    const badges = (deck, shows) => {
        const out = [];
        const top = topOf(deck);
        if (top && !shows.includes(top)) out.push(`<span class="dk-tag dk-tag-${top}">総合${top}位</span>`);
        const days = daysOf(deck);
        if (days.length && !shows.includes(4)) out.push(`<span class="dk-tag dk-tag-day">デイリー ${daysLabel(days)}日目</span>`);
        if (deck.result.includes(8) && !shows.includes(8)) out.push(`<span class="dk-tag dk-tag-1p">総合1P</span>`);
        if (deck.result.includes(9) && !shows.includes(9)) out.push(`<span class="dk-tag dk-tag-podium">全体D表彰台</span>`);
        return out.join('');
    };

    /** 精霊1枚（押すと詳細） */
    const cardHtml = (deck, k) => {
        const id = deck.card[k];
        if (id === undefined) {
            return `<span class="dk-card">`
                + `<img src="../img/materials/card_undefined.png" alt="" loading="lazy">`
                + `<img src="../img/materials/frame_undefined.png" alt="" loading="lazy">`
                + `</span>`;
        }
        const index = cards.push({ id, frame: deck.frame[k], name: deck.cardName[k] }) - 1;
        // 元の判定と同じ（is_EX があり、その精霊が false でなければ EX）
        const isEx = deck.is_EX != undefined && deck.is_EX[k] != false;
        return `<span class="dk-card dk-card-open" data-deck-card="${index}" role="button" tabindex="0" aria-label="${esc(deck.cardName[k])}" title="${esc(deck.cardName[k])}">`
            + `<img src="${CARD_URL(id)}" ${NO_DRAG} alt="" loading="lazy">`
            + `<img src="${FRAME_URL(deck.frame[k])}" alt="" loading="lazy">`
            + (isEx ? `<img src="../img/materials/EX-AS.png" alt="EX-AS" loading="lazy">` : '')
            + `</span>`;
    };

    /** デッキ1つ（左端の結果 ＋ 名前・バッジ・難易度 ＋ 精霊5枚） */
    const deckHtml = (deck) => {
        const rank = rankCell(deck);
        const hasUser = deck.userName !== undefined && deck.userName !== '';
        const name = hasUser
            ? `<a href="user-result.html?user=${encodeURIComponent(deck.alias)}" class="dk-name ranking-name">${esc(deck.userName)}</a>`
            : `<span class="dk-name dk-name-none">掲載者なし</span>`;
        let html = `<div class="dk-deck">${rank.html}<div class="dk-body">`;
        html += `<div class="dk-meta">${name}${badges(deck, rank.shows)}<span class="dk-level">${deck.desc === undefined ? '覇級' : esc(deck.desc)}</span></div>`;
        html += `<div class="dk-cards">`;
        for (let k = 0; k < 5; k++) html += cardHtml(deck, k);
        html += `</div></div></div>`;
        return html;
    };

    /**
     * 並び順：見出しでは分けず「総合の入賞 → デイリーのみ（日目の順）→ 1P・表彰台」の順に1つの並びにする。
     * 同じ組の中は元データの順（sort は安定なので、同じ値どうしの順は崩れない）
     */
    const groupOf = (deck) => {
        if (topOf(deck) || !deck.userName) return 0;
        if (daysOf(deck).length) return 1;
        return 2;
    };
    const ordered = (decks) => decks.slice().sort((a, b) => {
        const ga = groupOf(a), gb = groupOf(b);
        if (ga !== gb) return ga - gb;
        return ga === 1 ? daysOf(a)[0] - daysOf(b)[0] : 0;
    });

    const deckGroupHtml = (decks) => `<div class="dk-grid">${ordered(decks).map(deckHtml).join('')}</div>`;

    /** 魔道杯1つ分（見出し ＋ デッキ一覧 ＋ 「もっと見る」） */
    const cupHtml = (cup) => {
        const out = [];
        const info = cup_data[cup_data.length - cup.eventId];
        const d = info ? info.data : {};
        const date = Array.isArray(d.eventDate) && d.eventDate[0] ? `・${d.eventYear}/${String(d.eventDate[0]).split(' ')[0]}〜` : '';
        out.push(`<a href="cup-data.html?id=${cup.eventId}" class="dk-cup">`
            + `<img src="../img/logoImg/${d.eventImg}.png" alt="" ${NO_DRAG} loading="lazy">`
            + `<span class="dk-cup-text"><span class="dk-cup-name">${esc(d.eventName)}</span>`
            + `<span class="dk-cup-date">第${cup.eventId}回${date}</span></span></a>`);

        let shown = cup.data.filter((x) => x.collapse !== true);
        let hidden = cup.data.filter((x) => x.collapse === true);
        if (!shown.length) {
            shown = hidden;
            hidden = [];
        }

        out.push(deckGroupHtml(shown));
        if (hidden.length) {
            // 総合1P・全体デイリー表彰台など。開いた中身はボタンの上に出し、ボタンは常に一番下に置く
            out.push(`<div class="collapse" id="deck${cup.eventId}"><div class="dk-more-body">${deckGroupHtml(hidden)}</div></div>`);
            out.push(`<button class="dk-more collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#deck${cup.eventId}" aria-expanded="false" aria-controls="deck${cup.eventId}">`
                + `<span class="dk-more-open">もっと見る（${hidden.length}件）<i class="bi bi-chevron-down ms-1"></i></span>`
                + `<span class="dk-more-close">閉じる<i class="bi bi-chevron-up ms-1"></i></span></button>`);
        }
        return out.join('');
    };

    /* ---------- 精霊の詳細モーダル（押したときに1つだけ作る） ---------- */

    const modalHtml = (card) => `
        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
            <div class="modal-content border-wiz bg-wiz text-white">
                <div class="modal-header border-wiz p-2">
                    <h5 class="modal-title" id="deck-card-modal-title">
                        <img class="p-0 m-0 position-absolute" src="${FRAME_URL(card.frame)}" style="height:42px; width:42px;" alt=""/>
                        <img class="p-0 m-0" src="${CARD_URL(card.id)}" style="height:42px; width:42px;" ${NO_DRAG} alt=""/>
                        <span class="ms-2 fw-bold small">${esc(card.name)}</span>
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="閉じる"></button>
                </div>
                <div class="modal-body">
                    <figure class="figure p-0 my-0 d-block">
                        <img class="mx-auto d-block deck-img" src="${CARD_URL(card.id, 'middle', 1)}" ${NO_DRAG} alt="${esc(card.name)}"/>
                    </figure>
                </div>
                <div class="modal-footer border-wiz p-1">
                    <a class="btn btn-success bg-gradient d-block my-2" href="https://www.google.co.jp/search?q=${encodeURIComponent(card.name)}" target="_blank" rel="noreferrer">検索する</a>
                    <button type="button" class="btn btn-secondary bg-gradient" data-bs-dismiss="modal">Close</button>
                </div>
            </div>
        </div>`;

    const openCard = (el) => {
        const card = cards[Number(el.getAttribute('data-deck-card'))];
        if (!card) return;
        let modal = document.getElementById('deck-card-modal');
        if (!modal) {
            $('body').append('<div class="modal fade" id="deck-card-modal" tabindex="-1" aria-labelledby="deck-card-modal-title" aria-hidden="true"></div>');
            modal = document.getElementById('deck-card-modal');
        }
        modal.innerHTML = modalHtml(card);
        bootstrap.Modal.getOrCreateInstance(modal).show();
    };

    $(document).on('click', '[data-deck-card]', function () {
        openCard(this);
    });
    $(document).on('keydown', '[data-deck-card]', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openCard(this);
        }
    });

    /* ---------- 描画 ---------- */

    const emptyHtml = `<div class="bg-film text-dark rounded align-items-center text-center mb-0 p-3">`
        + `<i class="bi bi-exclamation-triangle me-2 h3 fw-bold"></i><div>デッキデータが存在しません。</div></div>`;

    /**
     * デッキを .Deck_Area に描画する
     * @param {Array} list 魔道杯ごとのデッキデータ（deck_data の要素の配列）
     */
    const render = (list) => {
        generation++;
        const myGeneration = generation;
        cards = [];
        if (observer) {
            observer.disconnect();
            observer = null;
        }

        const $area = $('.Deck_Area');
        $('.Modal_Area_Deck').empty();
        const heading = `<div class="p-2 border border-2 border-wiz rounded text-center fw-bold h4 heading-bar text-white">デッキ</div>`;

        if (!list || !list.length) {
            $area.html(heading + emptyHtml);
            return;
        }

        let next = 0;
        const appendChunk = (size) => {
            const end = Math.min(list.length, next + size);
            const html = [];
            for (let i = next; i < end; i++) html.push(cupHtml(list[i]));
            next = end;
            $area.find('.deck-more').before(html.join(''));
            if (next >= list.length) $area.find('.deck-more').remove();
        };

        $area.html(`${heading}<div class="deck-more py-3 text-center text-white-50 small">読み込み中…</div>`);
        appendChunk(FIRST_CHUNK);

        // 残りは、画面の下に近づいたら追加で描画する
        if (next < list.length) {
            const sentinel = $area.find('.deck-more')[0];
            observer = new IntersectionObserver((entries) => {
                if (myGeneration !== generation || !entries.some((e) => e.isIntersecting)) return;
                appendChunk(NEXT_CHUNK);
                if (next >= list.length) {
                    observer.disconnect();
                    observer = null;
                } else {
                    // まだ画面下の近くにあれば続けて描画させる（監視し直すと判定がもう一度届く）
                    observer.unobserve(sentinel);
                    observer.observe(sentinel);
                }
            }, { rootMargin: '1200px 0px' });
            observer.observe(sentinel);
        }
    };

    return { render };
})();

// 既存ページからの呼び出し名（cup-data.js / user_result.js / deck_search*.js）
var deck_output = DeckView.render;
