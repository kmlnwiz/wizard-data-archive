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
});

$(function () {
    $('.page-item').on("click", page_title);

    function page_title() {
        //console.log(Event_data[0].data.eventName)
        $('.Event_this_page').html(`魔道杯一覧（${eventYear}年開催）`);
    };

    // 不正な id で移動中のときは何もしない
    if (typeof eventYear === 'undefined') return;
    page_title();
    info();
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
                info();
            };
            break;
        case 1: //prev
            if (eventYear > 2013) {
                eventYear--;
                history.replaceState('', '', `?id=${eventYear}`);
                $('.current-pg').html(`${eventYear}年開催`);
                //console.log(eventYear);
                info();
            };
            break;
        case 2: //next
            if (eventYear < cup_data[0].data.eventYear) {
                eventYear++;
                history.replaceState('', '', `?id=${eventYear}`);
                $('.current-pg').html(`${eventYear}年開催`);
                //console.log(eventYear);
                info();
            };
            break;
        case 3: //last
            if (eventYear != cup_data[0].data.eventYear) {
                eventYear = cup_data[0].data.eventYear;
                history.replaceState('', '', `?id=${eventYear}`);
                $('.current-pg').html(`${eventYear}年開催`);
                //console.log(eventYear);
                info();
            };
            break;
        default:
            break;
    };
};

function info() {
    let output_html = '';
    //HTML出力

    $('.Info_Area_year').html(`<div class="p-2 m-0 border border-2 border-wiz rounded text-center fw-bold h4 heading-bar text-white">魔道杯一覧（${eventYear}年開催）</div>`);

    cd_filter = cup_data.filter(function (value) { //Cup_Data
        return value.data.eventYear == eventYear;
    });
    cd_filter = cd_filter.reverse(); //開催順ソート
    //console.log(cd_filter);

    if (cd_filter.length) {

        // 横長のコンパクトなカード（ロゴ左・回数/名前/期間を右）で、1画面に多く入るようにする
        output_html += `<div class="row row-cols-1 row-cols-md-2 row-cols-xl-3 row-cols-xxl-4 g-1">`;

        for (const cup of cd_filter) {
            const d = cup.data;
            output_html += `<div class="col">`;
            output_html += `<a href="cup-data.html?id=${cup.eventId}" class="cup-list cup-list-item border border-2 border-wiz rounded text-decoration-none text-white">`;
            output_html += `<img class="cup-list-logo" src="../img/logoImg/${d.eventImg}.png" alt="" loading="lazy" onselectstart="return false;" onmousedown="return false;">`;
            output_html += `<div class="cup-list-text">`;
            output_html += `<div class="cup-list-name"><span class="cup-list-no">第${cup.eventId}回</span>${_.escape(d.eventName)}</div>`;
            output_html += `<div class="cup-list-date"><i class="bi bi-calendar3 me-1"></i>${d.eventYear}年 ${d.eventDate[0]} ～ ${d.eventDate[1]}</div>`;
            output_html += `</div>`;
            output_html += `<i class="bi bi-chevron-right cup-list-arrow" aria-hidden="true"></i>`;
            output_html += `</a>`;
            output_html += `</div>`;
        };

        output_html += `</div>`;
    };

    $('.Info_Area').html(output_html);
};
