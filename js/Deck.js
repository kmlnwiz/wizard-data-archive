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

    // 結果タグ（result の番号 → 表示名）
    const RESULT_TAGS = [[1, '総合1位'], [2, '総合2位'], [3, '総合3位'], [4, '1日目'], [5, '2日目'], [6, '3日目'], [7, '4日目']];
    const RESULT_TAGS_1P = [[8, '総合1P'], [9, '全体D表彰台']];

    const rowColsClass = (count) => {
        if (count <= 1) return 'row g-1';
        if (count <= 2) return 'row row-cols-md-2 g-1';
        if (count <= 3) return 'row row-cols-md-2 row-cols-xl-3 g-1';
        return 'row row-cols-md-2 row-cols-xl-3 row-cols-xxl-4 g-1';
    };

    /** 精霊1枚（押すと詳細） */
    const cardHtml = (deck, k) => {
        const id = deck.card[k];
        if (id === undefined) {
            return `<div class="m-1 p-0 d-inline-block">`
                + `<img class="deck-data-img position-absolute" src="../img/materials/frame_undefined.png" alt="" loading="lazy"/>`
                + `<img class="deck-data-img" src="../img/materials/card_undefined.png" alt="" loading="lazy"/>`
                + `</div>`;
        }
        const index = cards.push({ id, frame: deck.frame[k], name: deck.cardName[k] }) - 1;
        const open = `data-deck-card="${index}" role="button" tabindex="0" aria-label="${esc(deck.cardName[k])}"`;
        // 元の判定と同じ（is_EX があり、その精霊が false でなければ EX）
        const isEx = deck.is_EX != undefined && deck.is_EX[k] != false;
        if (isEx) {
            return `<div class="m-1 p-0 d-inline-block">`
                + `<img class="deck-data-img-exas position-absolute" src="../img/materials/EX-AS.png" ${open} alt="" loading="lazy"/>`
                + `<img class="deck-data-img-frame-ex position-absolute" src="${FRAME_URL(deck.frame[k])}" alt="" loading="lazy">`
                + `<img class="deck-data-img-card-ex" src="${CARD_URL(id)}" ${NO_DRAG} alt="" loading="lazy"/>`
                + `</div>`;
        }
        return `<div class="m-1 p-0 d-inline-block">`
            + `<img class="deck-data-img-frame position-absolute" src="${FRAME_URL(deck.frame[k])}" ${open} alt="" loading="lazy">`
            + `<img class="deck-data-img-card" src="${CARD_URL(id)}" ${NO_DRAG} alt="" loading="lazy"/>`
            + `</div>`;
    };

    const resultTags = (deck) => {
        const tags = (deck.result.includes(8) || deck.result.includes(9)) ? RESULT_TAGS_1P : RESULT_TAGS;
        return tags.map(([no, label], i) => {
            const on = deck.result.includes(no);
            return `<div class="col m-0 p-0 small-2 border-wiz border-top${i ? ' border-start' : ''} ${on ? 'bg-wiz-blue' : 'text-muted'}">${label}</div>`;
        }).join('');
    };

    /** デッキ1つ（精霊5枚 + 掲載者 + 結果タグ） */
    const deckHtml = (deck) => {
        const out = [];
        out.push(`<div class="d-flex flex-column mt-0">`);
        out.push(`<div class="my-1 p-0 h-100 border border-wiz border-1 deck-data rounded d-flex flex-column overflow-hidden">`);
        out.push(`<div class="mx-auto">`);
        for (let k = 0; k < 5; k++) out.push(cardHtml(deck, k));
        out.push(`</div>`);

        out.push(`<div class="container-fluid border-top border-2 border-wiz p-0">`);
        out.push(`<div class="row m-0 fw-bold text-center">`);
        out.push(`<div class="col m-0 p-0">${deck.desc === undefined ? '覇級' : esc(deck.desc)}</div>`);
        const hasUser = deck.userName !== undefined && deck.userName !== '';
        if (hasUser) {
            out.push(`<div class="col m-0 p-0 border-start border-wiz text-truncate">`
                + `<a href="user-result.html?user=${encodeURIComponent(deck.alias)}" class="text-white text-decoration-none ranking-name">${esc(deck.userName)}</a>`
                + `</div>`);
        }
        out.push(`</div>`);
        if (hasUser) {
            out.push(`<div class="row m-0 p-0 fw-bold text-center">${resultTags(deck)}</div>`);
        }
        out.push(`</div>`);
        out.push(`</div>`);
        out.push(`</div>`);
        return out.join('');
    };

    const deckGroupHtml = (decks) => `<div class="${rowColsClass(decks.length)}">${decks.map(deckHtml).join('')}</div>`;

    /** 魔道杯1つ分（ロゴ + デッキ一覧 + 「もっと見る」） */
    const cupHtml = (cup, isFirst) => {
        const out = [];
        if (!isFirst) out.push(`<hr>`);
        const info = cup_data[cup_data.length - cup.eventId];
        const logo = info ? info.data.eventImg : '';
        out.push(`<a href="cup-data.html?id=${cup.eventId}" class="mt-3 mb-1 p-2 border border-2 border-wiz cup-list rounded d-flex flex-row text-decoration-none text-dark">`
            + `<img class="mx-auto d-block deck-data-logoImg" src="../img/logoImg/${logo}.png" alt="${info ? esc(info.data.eventName) : ''}" ${NO_DRAG} loading="lazy"/>`
            + `</a>`);

        let shown = cup.data.filter((x) => x.collapse !== true);
        let hidden = cup.data.filter((x) => x.collapse === true);
        if (!shown.length) {
            shown = hidden;
            hidden = [];
        }

        out.push(deckGroupHtml(shown));
        if (hidden.length) {
            // 総合4位~10位、全体表彰台
            out.push(`<button class="btn btn-primary bg-gradient w-100 mb-1" type="button" data-bs-toggle="collapse" data-bs-target="#deck${cup.eventId}" aria-expanded="false" aria-controls="deck${cup.eventId}">もっと見る</button>`);
            out.push(`<div class="collapse" id="deck${cup.eventId}">${deckGroupHtml(hidden)}</div>`);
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
            for (let i = next; i < end; i++) html.push(cupHtml(list[i], i === 0));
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
