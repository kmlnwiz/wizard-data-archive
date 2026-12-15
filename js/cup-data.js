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

function info() {
    let output_html = '';
    //HTML出力
    if (cup_data[cup_data.length - eventId].eventId >= 24) {
        output_html += `<div class="accordion" id="accordion">`;
        output_html += `<div class="accordion-item bg-film border-wiz">`;
        output_html += `<h2 class="accordion-header" id="headingOne">`;
        output_html += `<button class="accordion-button collapsed bg-wiz text-white bg-gradient" type="button" data-bs-toggle="collapse" data-bs-target="#collapse" aria-expanded="true" aria-controls="collapse">詳細</button>`;
        output_html += `</h2>`;

        output_html += `<div id="collapse" class="accordion-collapse collapse" aria-labelledby="headingOne" data-bs-parent="#accordion">`;
        output_html += `<div class="accordion-body row row-cols-md-2 row-cols-lg-3 g-0 p-2 pb-0">`;
        //
        output_html += `<div class="d-flex flex-column mt-0">`;
        output_html += `<div class="my-1 p-2 h-100 rounded d-flex flex-column">`;

        output_html += `<table class="table mb-0">`;
        output_html += `<thead>`;
        output_html += `<tr>
      <th colspan="2" class="text-center">クイズ形式</th>
      </tr>`;
        output_html += `</thead>`;
        output_html += `<tbody>`;
        if (cup_data[cup_data.length - eventId].data.eventQuiz[0] !== undefined) {
            output_html += `<tr>`;
            output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">クイズ形式1</td>`;
            output_html += `<td class="text-center fw-bold">${cup_data[cup_data.length - eventId].data.eventQuiz[0].toLocaleString()}</td>`;
            output_html += `</tr>`;
        };
        if (cup_data[cup_data.length - eventId].data.eventQuiz[1] !== undefined) {
            output_html += `<tr>`;
            output_html += `<td class="text-center fw-bold" scope="row">クイズ形式2</td>`;
            output_html += `<td class="text-center fw-bold">${cup_data[cup_data.length - eventId].data.eventQuiz[1].toLocaleString()}</td>`;
            output_html += `</tr>`;
        };
        if (cup_data[cup_data.length - eventId].data.eventQuiz[2] !== undefined) {
            output_html += `<tr>`;
            output_html += `<td class="text-center fw-bold" scope="row">クイズ形式3</td>`;
            output_html += `<td class="text-center fw-bold">${cup_data[cup_data.length - eventId].data.eventQuiz[2].toLocaleString()}</td>`;
            output_html += `</tr>`;
        };
        output_html += `</tbody>`;
        output_html += `</table>`;

        output_html += `</div>`;
        output_html += `</div>`;
        //
        //
        output_html += `<div class="d-flex flex-column mt-0">`;
        output_html += `<div class="my-1 p-2 h-100 rounded d-flex flex-column">`;

        output_html += `<table class="table mb-0">`;
        output_html += `<thead>`;

        output_html += `<tr>`;
        output_html += `<th colspan="2" class="text-center">ボーダー</th>`;
        output_html += `</tr>`;
        output_html += `</thead>`;
        output_html += `<tbody>`;
        output_html += `<tr>`;
        output_html += `<td class="fw-bold" scope="row">総合ボード1P（10位）</td>`;
        output_html += `<td class="text-end fw-bold">${cup_data[cup_data.length - eventId].data.border[0].toLocaleString()} Pt</td>`;
        output_html += `</tr>`;
        output_html += `<tr>`;
        output_html += `<td class="fw-bold" scope="row">総合ボード（50位）</td>`;
        output_html += `<td class="text-end fw-bold">${cup_data[cup_data.length - eventId].data.border[1].toLocaleString()} Pt</td>`;
        output_html += `</tr>`;
        output_html += `<tr>`;
        output_html += `<td class="fw-bold" scope="row">プラチナム（100位）</td>`;
        output_html += `<td class="text-end fw-bold">${cup_data[cup_data.length - eventId].data.border[2].toLocaleString()} Pt</td>`;
        output_html += `</tr>`;
        output_html += ` </tbody>`;
        output_html += `</table>`;

        output_html += `</div>`
        output_html += `</div>`
        //
        //
        output_html += `<div class="d-flex flex-column mt-0">`;
        output_html += `<div class="my-1 p-2 h-100 rounded d-flex flex-column">`;

        output_html += `<table class="table mb-0">`;
        output_html += `<thead>`;
        output_html += `<tr>`;
        output_html += `<th colspan="2" class="text-center">その他</th>`;
        output_html += `</tr>`;
        output_html += `</thead>`;
        output_html += `<tbody>`;
        output_html += `<tr>`;
        output_html += `<td class="fw-bold" scope="row">獲得ポイント</td>`;
        output_html += `<td class="text-end fw-bold">${cup_data[cup_data.length - eventId].data.getPoint !== undefined ? `${cup_data[cup_data.length - eventId].data.getPoint.toLocaleString()}` : ''} Pt</td>`;
        output_html += `</tr>`;
        output_html += `<tr>`;
        output_html += `<td class="fw-bold" scope="row">最高時速（持越有）</td>`;
        output_html += `<td class="text-end fw-bold">${cup_data[cup_data.length - eventId].data.maxSpeed !== undefined ? `${cup_data[cup_data.length - eventId].data.maxSpeed.toLocaleString()}` : ''} Pt</td>`;;
        output_html += `</tr>`;

        /* 推測ラップ計算 */
        if (cup_data[cup_data.length - eventId].data.maxSpeed !== undefined && cup_data[cup_data.length - eventId].data.getPoint !== undefined) {
            h_per_count = Math.floor(cup_data[cup_data.length - eventId].data.maxSpeed / cup_data[cup_data.length - eventId].data.getPoint);
            req_lap_max = Math.floor(3600 / (h_per_count - 1));
            req_lap_min = Math.ceil(3600 / (h_per_count));
            //console.log("1h", h_per_count);
            //console.log("最遅", req_lap_max, "最速", req_lap_min);
            cupLength = cup_data[cup_data.length - eventId].data.dayLength.reduce(function (sum, element) {
                return sum + element;
            });
            /* 推測ラップ・理論値計算 */
            point_mission = 0;
            if (cup_data[cup_data.length - eventId].eventId >= 39) {
                point_mission = 60000;
            };
            output_html += `<tr>`;
            output_html += `<td class="fw-bold" scope="row">推定最速ラップ</td>`;
            output_html += `<td class="text-end fw-bold">（${h_per_count}周）${Math.floor(req_lap_min / 60)}:${("00" + req_lap_min % 60).slice(-2)}～${Math.floor(req_lap_max / 60)}:${("00" + req_lap_max % 60).slice(-2)}</td>`;
            output_html += `</tr>`;
            /*output_html += `<tr>`;
            output_html += `<td class="fw-bold" scope="row">総合理論値（${cupLength}h）</td>`;
            output_html += `<td class="text-end fw-bold">${(Math.floor((3600 * cupLength) /req_lap_min)*cup_data[cup_data.length - eventId].data.getPoint + point_mission).toLocaleString()} Pt</td>`;
            output_html += `</tr>`;
            output_html += `<tr>`;
            output_html += `<td class="fw-bold" scope="row">デイリー理論値（${cup_data[cup_data.length - eventId].data.dayLength[1]}h）</td>`;
            output_html += `<td class="text-end fw-bold">${(Math.floor((3600 * cup_data[cup_data.length - eventId].data.dayLength[1]) /req_lap_min)*cup_data[cup_data.length - eventId].data.getPoint + point_mission).toLocaleString()} Pt</td>`;
            output_html += `</tr>`;*/
        };
        output_html += `</tbody>`;
        output_html += `</table>`;

        output_html += `</div>`;
        output_html += `</div>`;
        //


    } else {
        output_html += `<div class="accordion" id="accordion">`;
        output_html += `<div class="accordion-item">`;
        output_html += `<h2 class="accordion-header" id="headingOne">`;
        output_html += `<button class="accordion-button collapsed bg-wiz text-white bg-gradient text-muted disabled" type="button" data-bs-toggle="collapse" data-bs-target="#collapse" aria-expanded="true" aria-controls="collapse">詳細</button>`;
        output_html += `</h2>`;
        output_html += `</div>`;
        output_html += `</div>`;
    };

    output_html += `</div>`;


    output_html += `<div class="row g-0">`;

    const hasDailyData = daily_data.some(function (value) {
        return value.eventId == eventId;
    });

    output_html += `<div class="col-12 col-md-6 p-2">`;
    output_html += `<button class="btn btn-primary bg-gradient w-100 ${eventId < 24 ? 'd-none' : ''}" data-bs-toggle="modal" data-bs-target="#modal-overall-table" onClick="createImg_overall()">総合ボード　画像化</button>`;
    output_html += `</div>`;

    output_html += `<div class="col-12 col-md-6 p-2">`;
    output_html += `<button class="btn btn-primary bg-gradient w-100 ${eventId < 24 || !hasDailyData ? 'd-none' : ''}" data-bs-toggle="modal" data-bs-target="#modal-daily-table" onClick="createImg_daily()">全体デイリー　画像化</button>`;
    output_html += `</div>`;

    output_html += `</div>`;


    $('.Info_Area').html(output_html);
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
