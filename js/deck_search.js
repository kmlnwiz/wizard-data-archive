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
    //console.log(page_id)

    // id は開催年（2013〜最新年）。未指定なら最新年、不正なら最新年へ移動
    const latestYear = cup_data[0].data.eventYear;
    if (page_id === null || page_id === '') {
        eventYear = latestYear;
    } else if (/^[0-9]{4}$/.test(page_id) && Number(page_id) >= 2013 && Number(page_id) <= latestYear) {
        eventYear = Number(page_id);
    } else {
        alert('不正なパラメータ');
        location.replace(`?id=${latestYear}`);
        return;
    }
    $('.current-pg').html(`${eventYear}年開催`);
    data_filter();
});

$(function () {
    $('.page-item').on("click", page_title);

    function page_title() {
        //console.log(Event_data[0].data.eventName)
        $('.Event_this_page').html(`魔道杯使用デッキ（${eventYear}年開催）`);
    };

    // 不正な id で移動中のときは何もしない
    if (typeof eventYear === 'undefined') return;
    page_title();
});

//ページ制御
$('.page-item').on("click", pagination);

function pagination() {
    //console.log($(this).val());

    switch ($(this).val()) {
        case 0: //first
            if (eventYear != 2013) {
                eventYear = 2013;
                history.replaceState('', '', `?id=${eventYear}`);
                $('.current-pg').html(`${eventYear}年開催`);
                //console.log(eventYear);
                data_filter();
            };
            break;
        case 1: //prev
            if (eventYear > 2013) {
                eventYear--;
                history.replaceState('', '', `?id=${eventYear}`);
                $('.current-pg').html(`${eventYear}年開催`);
                //console.log(eventYear);
                data_filter();
            };
            break;
        case 2: //next
            if (eventYear < cup_data[0].data.eventYear) {
                eventYear++;
                history.replaceState('', '', `?id=${eventYear}`);
                $('.current-pg').html(`${eventYear}年開催`);
                //console.log(eventYear);
                data_filter();
            };
            break;
        case 3: //last
            if (eventYear != cup_data[0].data.eventYear) {
                eventYear = cup_data[0].data.eventYear;
                history.replaceState('', '', `?id=${eventYear}`);
                $('.current-pg').html(`${eventYear}年開催`);
                //console.log(eventYear);
                data_filter();
            };
            break;
        default:
            break;
    };
};

//フィルター
// 開催年は最初に1回だけ求めておく（以前は年を切り替えるたびに全件を照合していた）
let deckPrepared = false;
const prepareDeckData = () => {
    if (deckPrepared || typeof deck_data === 'undefined') return;
    const yearById = new Map(cup_data.map((c) => [c.eventId, c.data.eventYear]));
    deck_data.forEach((cup) => {
        cup.eventYear = yearById.get(cup.eventId);
        cup.data.forEach((deck) => {
            // 未定義 alias に userName を代入
            if (!('alias' in deck)) deck.alias = deck.userName;
        });
    });
    deckPrepared = true;
};

data_filter = function () {
    prepareDeckData();
    deck_result = typeof deck_data === 'undefined' ? [] : deck_data.filter((cup) => cup.eventYear == eventYear);
    deck_output(deck_result);
};
