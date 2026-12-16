function escapeHtml(data) {
    //data = data.replace(/&/g, '&amp;');
    data = data.replace(/>/g, '&gt;');
    data = data.replace(/</g, '&lt;');
    data = data.replace(/"/g, '&quot;');
    data = data.replace(/'/g, '&#x27;');
    data = data.replace(/`/g, '&#x60;');
    return data;
};

$(function () {
    page_id = getParam('id');

    function getParam(name, url) {
        if (!url) url = window.location.href;
        name = name.replace(/[\[\]]/g, "\\$&");
        var regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
            results = regex.exec(url);
        if (!results) return null;
        if (!results[2]) return '';
        return decodeURIComponent(results[2].replace(/\+/g, " "));
    };

    // id は 1〜最新回 の整数のみ受け付ける（未指定なら最新回、不正なら最新回へ移動）
    const latestId = cup_data[0].eventId;
    if (page_id === null || page_id === '') {
        eventId = latestId;
    } else if (/^[0-9]{1,3}$/.test(page_id) && Number(page_id) >= 1 && Number(page_id) <= cup_data.length) {
        eventId = Number(page_id);
    } else {
        alert('不正なパラメータ');
        location.replace(`?id=${latestId}`);
        return;
    }
    event_first = 1;
    event_last = cup_data.length;
    $('.current-pg').html(`${eventId} / ${event_last}`);

    //データ準備
    overall_data_arrange_ready();
    overall_result = overallDataArray;
    daily_data_arrange_ready();
    daily_result = dailyDataArray;
    data_filter();
});

$(function () {

    function page_Img() {
        titleLogo = `<div class="p-2 bg-wiz border border-2 border-wiz rounded text-center text-white">`;
        titleLogo += `<img class="mx-auto d-block bd-data-logoImg" src="../img/logoImg/${cup_data[cup_data.length - eventId].data.eventImg}.png" onselectstart="return false;" onmousedown="return false;" />`;
        titleLogo += `<div class="mt-2 event-date fw-bold">【第${cup_data[cup_data.length - eventId].eventId}回】${cup_data[cup_data.length - eventId].data.eventYear}年　${cup_data[cup_data.length - eventId].data.eventDate[0]} ～ ${cup_data[cup_data.length - eventId].data.eventDate[1]}</div>`;
        titleLogo += `</div>`
        $('.bd-logoImg').html(titleLogo);
    };

    function page_title() {
        $('.cup-list-link').html(`<a href="cup-list.html?id=${cup_data[cup_data.length - eventId].data.eventYear}">魔道杯一覧（${cup_data[cup_data.length - eventId].data.eventYear}年開催）</a>`);
        //console.log(Event_data[0].data.eventName)
        $('.Event_this_page').html(`第${eventId}回`);
    }

    // 不正な id で移動中のときは何もしない
    if (typeof eventId === 'undefined') return;

    $('.page-item').on("click", page_title);
    $('.page-item').on("click", page_Img);
    $('.page-item').on("click", info);
    page_title();
    page_Img();
    info();
});

//ページ制御
$('.page-item').on("click", pagination);

function pagination() {
    //console.log($(this).val());

    switch ($(this).val()) {
        case 0: //first
            if (eventId > event_first) {
                eventId = event_first;
                history.replaceState('', '', `?id=${eventId}`);
                $('.current-pg').html(`${eventId} / ${event_last}`);
                //console.log(eventId);
                data_filter();
            };
            break;
        case 1: //prev
            if (eventId > event_first) {
                eventId--;
                history.replaceState('', '', `?id=${eventId}`);
                $('.current-pg').html(`${eventId} / ${event_last}`);
                //console.log(eventId);
                data_filter();
            };
            break;
        case 2: //next
            if (eventId < event_last) {
                eventId++;
                history.replaceState('', '', `?id=${eventId}`);
                $('.current-pg').html(`${eventId} / ${event_last}`);
                //console.log(eventId);
                data_filter();
            };
            break;
        case 3: //last
            if (eventId < event_last) {
                eventId = event_last;
                history.replaceState('', '', `?id=${eventId}`);
                $('.current-pg').html(`${eventId} / ${event_last}`);
                //console.log(eventId);
                data_filter();
            };
            break;
        default:
            break;
    };
};

/**
 * 「詳細」アコーディオン（クイズ形式・ボーダー・その他）
 *
 * 3つのカードを並べる（スマホは縦1列、タブレット2列、PC3列）。
 * 値が無い項目は「—」。ページ送りで描き直しても、開いていたら開いたままにする。
 */
function info() {
    const cup = cup_data[cup_data.length - eventId];
    const d = cup.data;
    const wasOpen = $('#cup-detail-panel').hasClass('show');

    const num = function (v) { return typeof v === 'number' && v > 0; };
    const EMPTY = '<span class="cd-empty">—</span>';
    const pt = function (v) { return num(v) ? `${v.toLocaleString()}<span class="cd-unit">Pt</span>` : EMPTY; };

    // 1行分：左に項目名、右に値。sub があれば値の下に小さく補足
    const row = function (label, value, sub) {
        return `<div class="cd-row"><dt>${label}</dt>`
            + `<dd><span class="cd-val">${value}</span>${sub ? `<span class="cd-sub">${sub}</span>` : ''}</dd></div>`;
    };
    const card = function (icon, title, body, extra) {
        return `<section class="cd-card"><h3 class="cd-card-title"><i class="bi ${icon}"></i>${title}${extra || ''}</h3>${body}</section>`;
    };

    let html = '';

    if (cup.eventId >= 24 && Array.isArray(d.border)) {
        const quizzes = Array.isArray(d.eventQuiz) ? d.eventQuiz.filter(function (q) { return q; }) : [];
        const hours = Array.isArray(d.dayLength) ? d.dayLength.reduce(function (s, h) { return s + h; }, 0) : 0;
        const firstRow = (typeof overall_data !== 'undefined' ? overall_data : [])
            .filter(function (o) { return o.eventId === cup.eventId; })
            .map(function (o) { return (o.data || []).find(function (r) { return r.rank === 1; }); })[0];
        const first = firstRow ? Number(firstRow.point) || 0 : 0;

        // 見出しにも主な情報を出しておく（閉じたままでもクイズ形式がわかる）
        const summary = quizzes.length ? `<span class="cd-summary">${quizzes.map(escapeHtml).join('・')}</span>` : '';

        // --- クイズ形式 ---
        const quizBody = quizzes.length
            ? `<div class="cd-quiz">${quizzes.map(function (q, i) {
                return `<span class="cd-quiz-item">${quizzes.length > 1 ? `<small>${i + 1}</small>` : ''}${escapeHtml(q)}</span>`;
            }).join('')}</div>`
            : `<div class="cd-quiz">${EMPTY}</div>`;

        // --- ボーダー（data.border は [10位, 50位, 100位]）。補足に所要時間と対1位比率 ---
        const borderRow = function (label, value) {
            const subs = [];
            if (num(value) && num(d.maxSpeed)) subs.push(`所要 ${(value / d.maxSpeed).toFixed(2)}h`);
            if (num(value) && first > 0) subs.push(`対1位 ${(value / first * 100).toFixed(1)}%`);
            return row(label, pt(value), subs.join('・'));
        };
        const borderBody = `<dl class="cd-list">`
            + borderRow('総合1P<small>10位</small>', d.border[0])
            + borderRow('総合ボード<small>50位</small>', d.border[1])
            + borderRow('プラチナム<small>100位</small>', d.border[2])
            + `</dl>`;
        const borderLink = `<a class="cd-card-link" href="border-data.html">一覧<i class="bi bi-chevron-right"></i></a>`;

        // --- その他 ---
        let lap = EMPTY;
        let lapSub = '';
        if (num(d.maxSpeed) && num(d.getPoint)) {
            // 1時間に回れる周回数から、1周あたりのラップ（分:秒）の範囲を推定する
            const perHour = Math.floor(d.maxSpeed / d.getPoint);
            const lapMax = Math.floor(3600 / (perHour - 1));
            const lapMin = Math.ceil(3600 / perHour);
            const mmss = function (sec) { return `${Math.floor(sec / 60)}:${('0' + sec % 60).slice(-2)}`; };
            lap = `${mmss(lapMin)}〜${mmss(lapMax)}`;
            lapSub = `1時間あたり ${perHour}周`;
        }
        const otherBody = `<dl class="cd-list">`
            + row('開催時間', hours > 0 ? `${hours}<span class="cd-unit">時間</span>` : EMPTY,
                Array.isArray(d.dayLength) && d.dayLength.length > 1 ? d.dayLength.map(function (h) { return h + 'h'; }).join(' / ') : '')
            + row('獲得ポイント', pt(d.getPoint), num(d.getPoint) ? '1周あたり' : '')
            + row('最高時速', pt(d.maxSpeed), num(d.maxSpeed) ? '持ち越しあり' : '')
            + row('推定最速ラップ', lap, lapSub)
            + `</dl>`;

        html += `<div class="accordion cd-accordion" id="cup-detail">`
            + `<div class="accordion-item bg-wiz border-wiz">`
            + `<h2 class="accordion-header" id="cup-detail-heading">`
            + `<button class="accordion-button bg-wiz bg-gradient text-white${wasOpen ? '' : ' collapsed'}" type="button" data-bs-toggle="collapse" data-bs-target="#cup-detail-panel" aria-expanded="${wasOpen}" aria-controls="cup-detail-panel">`
            + `<i class="bi bi-info-circle me-2"></i>詳細${summary}</button>`
            + `</h2>`
            + `<div id="cup-detail-panel" class="accordion-collapse collapse${wasOpen ? ' show' : ''}" aria-labelledby="cup-detail-heading">`
            + `<div class="accordion-body cd-body">`
            + card('bi-patch-question', 'クイズ形式', quizBody)
            + card('bi-trophy', 'ボーダー', borderBody, borderLink)
            + card('bi-speedometer2', 'その他', otherBody)
            + `</div></div></div></div>`;
    } else {
        // 第23回以前は詳細データなし：開けない見出しだけ出す
        html += `<div class="accordion cd-accordion">`
            + `<div class="accordion-item bg-wiz border-wiz">`
            + `<h2 class="accordion-header">`
            + `<button class="accordion-button collapsed bg-wiz bg-gradient text-white disabled cd-disabled" type="button" disabled>`
            + `<i class="bi bi-info-circle me-2"></i>詳細<span class="cd-summary">データなし</span></button>`
            + `</h2></div></div>`;
    }

    $('.Info_Area').html(html);
};

//フィルター
data_filter = function () {
    //総合データ
    /* 状況に応じて変更 */
    overall = overall_result.filter(function (value) {
        return value.eventId == eventId;
    });

    //console.log("総合", overall);


    //デイリーデータ
    /* 状況に応じて変更 */
    daily = daily_result.filter(function (value) {
        return value.eventId == eventId;
    });
    daily = _.orderBy(daily, ['eventId', 'day'], ['desc', 'asc']);

    //console.log("デイリー", daily);


    //デッキデータ
    //未定義aliasにuserNameを代入
    if (deck_data != undefined) {
        deck_data.forEach((element) => {
            element.data.forEach((define) => {
                const check = 'alias' in define; {
                    if (check) { } else {
                        define.alias = define.userName;
                    };
                };
            });
        });

        /* 状況に応じて変更 */
        deck_result = deck_data.filter(function (value) {
            return value.eventId == eventId;
        });
        //console.log("デッキ", deck_result);
    };

    const output1 = function () {
        return new Promise(function (resolve, reject) {
            overall_data_output(overall)
            resolve()
        });
    };
    const output2 = function () {
        return new Promise(function (resolve, reject) {
            daily_data_output(daily)
            resolve()
        });
    };

    deck_output(deck_result);

    output1();
    output2();
};
