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
    user_param = getParam('user');

    function getParam(name, url) {
        if (!url) url = window.location.href;
        name = name.replace(/[\[\]]/g, "\\$&");
        var regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
            results = regex.exec(url);
        if (!results) return null;
        if (!results[2]) return '';
        return decodeURIComponent(results[2].replace(/\+/g, " "));
    };

    // 名前の照合は元の文字列で行い、画面に出すときだけエスケープする
    // （以前はエスケープ後の文字列で照合していたため、記号入りの名前が見つからなかった）
    if (user_param === null || user_param === '') {
        location.replace('../index.html');
        return;
    }
    user_param_html = _.escape(user_param);

    overall_page = 1;
    daily_page = 1;
    load_first = true;

    //データ準備
    overall_data_arrange_ready();
    // （以前はここで全データを丸ごと複製していたが、使っていないので削除）
    daily_data_arrange_ready();
    data_filter();
});

$(function () {

    function page_title() {
        $('.Event_this_page').html(`個人成績（${user_param_html}）`);
    };

    // ユーザー未指定でトップへ移動中のときは何もしない
    if (typeof user_param_html === 'undefined') return;
    $('.page-item').on("click", page_title);
    page_title();

});

//ページ制御
$('.overall .page-item').on("click", o_pagination);
$('.daily .page-item').on("click", d_pagination);


function o_pagination() {
    //console.log($(this).val());

    switch ($(this).val()) {
        case 0: //first
            if (overall_page > 1) {
                overall_page = 1;
                //console.log(overall_page);
                data_filter();
            };
            break;
        case 1: //prev
            if (overall_page > 1) {
                overall_page--;
                //console.log(overall_page);
                data_filter();
            };
            break;
        case 2: //next
            if (overall_page < overall_length) {
                overall_page++;
                //console.log(overall_page);
                data_filter();
            };
            break;
        case 3: //last
            if (overall_page < overall_length) {
                overall_page = overall_length;
                //console.log(overall_page);
                data_filter();
            };
            break;
        default:
            break;
    };

};

function d_pagination() {
    //console.log($(this).val());

    switch ($(this).val()) {
        case 0: //first
            if (daily_page > 1) {
                daily_page = 1;
                //console.log(daily_page);
                data_filter();
            };
            break;
        case 1: //prev
            if (daily_page > 1) {
                daily_page--;
                //console.log(daily_page);
                data_filter();
            };
            break;
        case 2: //next
            if (daily_page < daily_length) {
                daily_page++;
                //console.log(daily_page);
                data_filter();
            };
            break;
        case 3: //last
            if (daily_page < daily_length) {
                daily_page = daily_length;
                //console.log(daily_page);
                data_filter();
            };
            break;
        default:
            break;
    };

};

function info() {

    od_user = overallDataArrayUser.filter(value => {
        return value.alias === user_param;
    });
    dd_user = dailyDataArrayUser.filter(value => {
        return value.alias === user_param;
    });
    //console.log(od_user, dd_user);

    let user_img = 'card_05302';
    if (od_user.length) {
        user_img = od_user[0].img !== 'card_05302' ? od_user[0].img : user_img;
    };
    if (dd_user.length && user_img === 'card_05302') {
        user_img = dd_user[0].img !== 'card_05302' ? dd_user[0].img : user_img;
    };
    //console.log(user_img)
    let output_html = '';
    //HTML出力
    output_html += `<div class="accordion" id="accordion">`;
    output_html += `<div class="accordion-item bg-film text-white border-wiz">`;
    output_html += `<h2 class="accordion-header" id="headingOne">`;
    output_html += `<button class="accordion-button collapsed bg-wiz bg-gradient text-white" type="button" data-bs-toggle="collapse" data-bs-target="#collapse" aria-expanded="true" aria-controls="collapse">`;

    //帯
    /*let od_color = 'white',
        dd_color = 'white';
    if (od_user.length && od_user[0].bestRank === 1) {
        od_color = 'purple';
    } else if (od_user.length && od_user[0].bestRank <= 10) {
        od_color = 'red';
    } else if (od_user.length && od_user[0].bestRank <= 25) {
        od_color = 'orange';
    } else if (od_user.length && od_user[0].bestRank <= 50) {
        od_color = 'yellow';
    };
    if (dd_user.length && dd_user[0].bestRank === 1) {
        dd_color = 'purple';
    } else if (dd_user.length && dd_user[0].bestRank <= 3) {
        dd_color = 'red';
    } else if (dd_user.length && dd_user[0].bestRank <= 6) {
        dd_color = 'orange';
    } else if (dd_user.length && dd_user[0].bestRank <= 10) {
        dd_color = 'yellow';
    };*/

    /*output_html += `<div class="bg-gradient rounded me-1" style="height:64px; width:0.5em; background-color:${od_color};"></div>`;
    output_html += `<div class="bg-gradient rounded me-1" style="height:64px; width:0.5em; background-color:${dd_color};"></div>`;*/

    output_html += `<img class="p-0 m-0 me-3 rounded" src="https://i-cf.quiz.colopl.jp/img/card/small/${user_img}_0.png" style="height: 64px; width: 64px;" onselectstart="return false;" onmousedown="return false;" loading="lazy"/>`;
    output_html += `<span class="fw-bold">${user_param_html} 成績</span>`;
    output_html += `</button>`;
    output_html += `</h2>`;

    output_html += `<div id="collapse" class="accordion-collapse collapse" aria-labelledby="headingOne" data-bs-parent="#accordion">
    <div class="accordion-body row row-cols-md-2 g-1">`;

    //
    output_html += `<div class="d-flex flex-column mt-0">`;
    output_html += `<div class="my-1 p-2 h-100 d-flex flex-column">`;
    output_html += `<table class="table table-sm">`;
    output_html += `<thead>`;
    output_html += `<tr>`;
    output_html += `<th colspan="4" class="text-center">魔道杯成績（総合）</th>`;
    output_html += `</tr>`;
    output_html += `</thead>`;
    output_html += `<tbody>`;

    if (od_user.length) {

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">最高順位</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${od_user[0].bestRank}位<small class="text-muted">（${od_user[0].bestRankCount}回）</small></td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">平均順位</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${od_user[0].avgRank.toFixed(2)}位</td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">累計総合ポイント</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${toJapNum(od_user[0].sumPoint)} Pt</td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">平均総合ポイント</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${toThousandDecimal(od_user[0].avgPoint)} Pt</td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">総合ボード回数</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${od_user[0].BoardCount['total']}回</td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">総合ボード1P回数</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${od_user[0].BoardCount1P}回</td>`;
        output_html += `</tr>`;


        if (od_user[0].eventId == cup_data[0].eventId) {
            output_html += `<tr class="align-middle">`;
            output_html += `<td class="fw-bold" scope="row" style="width:50%;">継続中のボード連続回数</td>`;
            output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${od_user[0].ContBoardCount}回</td>`;
            output_html += `</tr>`;
            output_html += `<tr class="align-middle">`;
            output_html += `<td class="fw-bold" scope="row" style="width:50%;">継続中のボード1P連続回数</td>`;
            output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${od_user[0].ContBoardCount1P}回</td>`;
            output_html += `</tr>`;
        };

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">総合ボード最大連続回数</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${od_user[0].bestContBoardCount.count}回</td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">総合ボード1P最大連続回数</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${od_user[0].bestContBoardCount1P.count}回</td>`;
        output_html += `</tr>`;


        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">初総合ボード</td>`;
        output_html += `<td class="text-center small" scope="row" style="width:50%;">${od_user[0].firstBoard.eventName}<span class="text-muted">（${od_user[0].firstBoard.eventYear}年）</span></td>`;
        output_html += `</tr>`;

        if (od_user.firstBoard1P) {
            output_html += `<tr class="align-middle">`;
            output_html += `<td class="fw-bold" scope="row" style="width:50%;">初総合ボード1P</td>`;
            output_html += `<td class="text-center small" scope="row" style="width:50%;">${od_user[0].firstBoard1P.eventName}<span class="text-muted">（${od_user[0].firstBoard1P.eventYear}年）</span></td>`;
            output_html += `</tr>`;
        };

        output_html += `</tbody>`;
        output_html += `</table>`;
        //獲得順位
        output_html += `<div class="row g-0 rounded overflow-hidden text-center text-muted">`;
        output_html += `<div class="py-1 border-bottom border-wiz bg-wiz text-white">総合ボード獲得順位（${od_user[0].rankFilled.length}/50）</div>`;
        pageFilled = {
            1: false,
            2: false,
            3: false,
            4: false,
            5: false
        };
        for (let i = 0; i < 5; i++) {
            let count = _.filter(od_user[0].rankFilled, function (num) {
                return num > i * 10 && num <= (i + 1) * 10;
            }).length;
            count == 10 ? pageFilled[i + 1] = true : '';
        };
        //console.log(pageFilled);
        for (let i = 0; i < 50; i++) {
            if (od_user[0].rankFilled.includes(i + 1)) {
                if (pageFilled[Math.ceil((i + 1) / 10)] === true) {
                    output_html += `<div class="py-1  bg-wiz-blue text-warning cyclerank" style="width:10%;">${i + 1}</div>`;
                } else {
                    output_html += `<div class="py-1  bg-wiz-blue text-white" style="width:10%;">${i + 1}</div>`;
                };
            } else {
                output_html += `<div class="py-1  bg-wiz" style="width:10%;">${i + 1}</div>`;
            };
        };
        output_html += `</div>`;


    } else {
        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold text-center" colspan="2">データがありません</td>`;
        output_html += `</tr>`;
        output_html += `</tbody>`;
        output_html += `</table>`;
    };

    output_html += `</div>`;
    output_html += `</div>`;
    //
    //
    output_html += `<div class="d-flex flex-column mt-0">`;
    output_html += `<div class="my-1 p-2 h-100 d-flex flex-column">`;
    output_html += `<table class="table table-sm">`;
    output_html += `<thead>`;
    output_html += `<tr>`;
    output_html += `<th colspan="4" class="text-center">魔道杯成績（デイリー）</th>`;
    output_html += `</tr>`;
    output_html += `</thead>`;
    output_html += `<tbody>`;

    if (dd_user.length) {
        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">最高順位</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${dd_user[0].bestRank}位<small class="text-muted">（${dd_user[0].bestRankCount}回）</small></td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">平均順位</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${dd_user[0].avgRank.toFixed(2)}位</td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">全D1P回数</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${dd_user[0].BoardCount}回</td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">全D1位回数</td>`;
        output_html += `<td class="text-center fw-bold" scope="row" style="width:50%;">${dd_user[0].BoardCountTop}回</td>`;
        output_html += `</tr>`;

        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold" scope="row" style="width:50%;">初全D1P</td>`;
        output_html += `<td class="text-center small" scope="row" style="width:50%;">${dd_user[0].firstBoard.eventName}<span class="text-muted">（${dd_user[0].firstBoard.eventYear}年）</span></td>`;
        output_html += `</tr>`;

        if (dd_user[0].firstBoardTop !== undefined) {
            output_html += `<tr class="align-middle">`;
            output_html += `<td class="fw-bold" scope="row" style="width:50%;">初全D1位</td>`;
            output_html += `<td class="text-center small" scope="row" style="width:50%;">${dd_user[0].firstBoardTop.eventName}<span class="text-muted">（${dd_user[0].firstBoardTop.eventYear}年）</span></td>`;
            output_html += `</tr>`;
        };

        output_html += `</tbody>`;
        output_html += `</table>`;
        //獲得順位
        let getRank = dd_user[0].rankFilled[0].length + dd_user[0].rankFilled[1].length + dd_user[0].rankFilled[2].length + dd_user[0].rankFilled[3].length;
        output_html += `<div class="row g-0 rounded overflow-hidden text-center text-muted">`;
        output_html += `<div class="py-1 border-bottom border-wiz bg-wiz text-white">全体デイリー獲得順位（${getRank}/40）</div>`;
        dayFilled = {
            1: dd_user[0].rankFilled[0].length === 10 ? true : false,
            2: dd_user[0].rankFilled[1].length === 10 ? true : false,
            3: dd_user[0].rankFilled[2].length === 10 ? true : false,
            4: dd_user[0].rankFilled[3].length === 10 ? true : false,
        };
        for (let i = 0; i < 4; i++) {
            if (dayFilled[i + 1] === true) {
                output_html += `<div class="py-1 bg-wiz-blue border-end border-wiz text-warning cyclerank" style="width:15%;">${i + 1}日目</div>`;
            } else {
                output_html += `<div class="py-1 bg-wiz border-end border-wiz text-white" style="width:15%;">${i + 1}日目</div>`;
            };
            for (let j = 0; j < 10; j++) {
                if (dd_user[0].rankFilled[i].includes(j + 1)) {
                    if (dayFilled[i + 1] === true) {
                        output_html += `<div class="py-1 bg-wiz-blue text-warning cyclerank" style="width:8.5%;">${j + 1}</div>`;
                    } else {
                        output_html += `<div class="py-1 bg-wiz-blue text-white" style="width:8.5%;">${j + 1}</div>`;
                    };
                } else {
                    output_html += `<div class="py-1  bg-wiz" style="width:8.5%;">${j + 1}</div>`;
                };
            };
        };

        output_html += `</div>`;


    } else {
        output_html += `<tr class="align-middle">`;
        output_html += `<td class="fw-bold text-center" colspan="2">データがありません</td>`;
        output_html += `</tr>`;
        output_html += `</tbody>`;
        output_html += `</table>`;
    };

    output_html += `</div>`;
    output_html += `</div>`;

    output_html += `</div>`

    $('.Info_Area').html(output_html);

}



//フィルター
data_filter = function () {

    //デッキデータ：このユーザーのデッキだけを持つ魔道杯に絞り込む
    // （以前は全件を何重にもループしていたので、1回のループにまとめた）
    deck_result = [];
    if (typeof deck_data !== 'undefined') {
        const yearById = new Map(cup_data.map((c) => [c.eventId, c.data.eventYear]));
        deck_data.forEach((cup) => {
            cup.eventYear = yearById.get(cup.eventId);
            cup.data.forEach((deck) => {
                if (!('alias' in deck)) deck.alias = deck.userName; // 未定義 alias に userName を代入
            });
        });
        deck_result = deck_data
            .map((cup) => ({ ...cup, data: cup.data.filter((deck) => deck.alias === user_param) }))
            .filter((cup) => cup.data.length);
    }

    deck_output(deck_result);


    //総合データ
    overallDataArray = overallDataArray.filter(function (value) {
        return value.alias == user_param;
    });
    overall_length = Math.ceil(overallDataArray.length / 50);

    $('.overall .count_info').html(overallDataArray.length);
    $('.overall .count_info_start').html(overallDataArray.length > 0 ? (overall_page - 1) * 50 + 1 : 0);
    $('.overall .count_info_end').html(overallDataArray.length >= overall_page * 50 ? overall_page * 50 : overallDataArray.length);
    overall = overallDataArray.slice((overall_page - 1) * 50, overall_page * 50);

    //console.log("総合", overall_result);


    //デイリーデータ
    dailyDataArray = dailyDataArray.filter(function (value) {
        return value.alias == user_param;
    });
    daily_length = Math.ceil(dailyDataArray.length / 40);

    $('.daily .count_info').html(dailyDataArray.length);
    $('.daily .count_info_start').html(dailyDataArray.length > 0 ? (daily_page - 1) * 40 + 1 : 0);
    $('.daily .count_info_end').html(dailyDataArray.length >= daily_page * 40 ? daily_page * 40 : dailyDataArray.length);
    daily = dailyDataArray.slice((daily_page - 1) * 40, daily_page * 40);

    //console.log("デイリー", daily_result);

    $('.overall .current-pg').html(`${overall.length > 0 ? overall_page : '0'} / ${overall_length}`);
    $('.daily .current-pg').html(`${daily_length > 0 ? daily_page : '0'} / ${daily_length}`);
    if (load_first === true) {
        info();
    };
    overall_data_output(overall);
    daily_data_output(daily);
};

/* ================= 個人成績の画像化 =================
 * ボード見出しの「画像保存」を押すとメニューが開き、並び順を選んで「全件」を画像化する。
 * （ページ送りで見えている分だけでなく、このユーザーの全成績を 50件ずつの画像にする）
 * 画像化の処理は board-image.js（BoardImage.exportRows）に共通化している。
 */
const userBoardImage = (isOverall, byRank) => {
    const source = isOverall ? overallDataArray : dailyDataArray;
    const rows = byRank
        ? _.orderBy(source, isOverall ? ['rank', 'eventId'] : ['rank', 'eventId', 'day'], ['asc', 'desc', 'asc'])
        : source;
    const name = user_param;
    BoardImage.exportRows({
        rows,
        build: isOverall ? overall_board_build : daily_board_build,
        title: `${name} さんの${isOverall ? '総合ボード' : '全体デイリー'}成績`,
        icon: rows.length ? rows[0].img : '',
        filename: `${isOverall ? 'overall' : 'daily'}_${name}${byRank ? '_rank' : ''}`,
    });
};

[['.Board_Area', true], ['.Daily_Area', false]].forEach(([area, isOverall]) => {
    BoardImage.setMenu(area, {
        get header() {
            const count = (isOverall ? overallDataArray : dailyDataArray).length;
            return `全${count.toLocaleString()}件を画像化（50件ごとに1枚）`;
        },
        items: [
            { label: '新しい魔道杯順', icon: 'bi-calendar3', run: () => userBoardImage(isOverall, false) },
            { label: '順位が高い順', icon: 'bi-trophy', run: () => userBoardImage(isOverall, true) },
        ],
    });
});
