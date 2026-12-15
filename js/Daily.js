/**
 * 全体デイリー
 * カード・列組み・詳細モーダルの枠などの共通処理は board-common.js（BoardCommon）を参照。
 * ここには全体デイリー固有の設定と、詳細モーダルの中身だけを置く。
 */

/** 詳細モーダルの中身（全体デイリーの成績） */
const daily_detail_html = (modal) => {
    let html = '';

    //デイリー順位
    html += `<dt class="col-5 col-lg-3">全体デイリー順位</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1">`;
    html += BoardCommon.rankLabel(modal.rank, 1, 3);
    html += `</dd>`;

    //デイリーポイント
    html += `<dt class="col-5 col-lg-3">デイリーポイント</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.point.toLocaleString()}</span> Pt</dd>`;

    //平均時速
    html += `<dt class="col-5 col-lg-3">平均時速</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${toThousandDecimal(modal.avgSpeed)}</span> Pt/h</dd>`;
    html += `<hr class="m-1">`;

    //最高順位
    html += `<dt class="col-5 col-lg-3">最高順位</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1">`;
    html += BoardCommon.rankLabel(modal.bestRank, 1, 3);
    html += `<small class="">（${modal.bestRankCount}回）</small>`;
    html += `</dd>`;

    //平均順位
    let avgComparison = modal.avgRankPrev - modal.avgRank;
    isNaN(avgComparison) ? avgComparison = 0 : '';
    html += `<dt class="col-5 col-lg-3">平均順位</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.avgRank.toFixed(2)}</span> 位<small class="">（${avgComparison >= 0 ? `<i class="bi bi-arrow-up"></i>${avgComparison.toFixed(2)}` : `<i class="bi bi-arrow-down"></i>${Math.abs(avgComparison).toFixed(2)}`}位）</small></dd>`;
    html += `<hr class="m-1">`;

    //全10回数
    html += `<dt class="col-5 col-lg-3">全体D10位入賞回数</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.BoardCount}</span> 回</dd>`;

    //全1回数
    html += `<dt class="col-5 col-lg-3 text-truncate">全体D1位回数</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.BoardCountTop}</span> 回<small class="">（${toPercent(modal.BoardCountTop / modal.BoardCount, true)}）</small></dd>`;
    html += `<hr class="m-1">`;

    //初全10
    html += `<dt class="col-5 col-lg-3 text-truncate">初全体D10位入賞</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="small">${modal.firstBoard.eventName}<span class="small-2">（${modal.firstBoard.eventYear}/${modal.firstBoard.eventImg.slice(2, 4)} ${modal.firstBoard.day}日目）</span></span></dd>`;

    //初全1
    if (modal.BoardCountTop !== 0) {
        html += `<dt class="col-5 col-lg-3 text-truncate">初全体D1位</dt>`;
        html += `<dd class="col-7 col-lg-9 my-1"><span class="small">${modal.firstBoardTop.eventName}<span class="small-2">（${modal.firstBoardTop.eventYear}/${modal.firstBoardTop.eventImg.slice(2, 4)} ${modal.firstBoardTop.day}日目）</span></span></dd>`;
    };

    return html;
};

const DailyBoard = BoardCommon.register('daily', {
    title: '全体デイリー',
    area: '.Daily_Area',
    rowCols: 'row-cols-sm-2 row-cols-lg-3 row-cols-xl-4',
    medalMax: 1,   // 金銀銅の装飾を付ける順位
    redMax: 3,     // 赤字で表示する順位
    lastRank: 10,  // 最下位（下とのポイント差を出さない）
    dayTag: true,
    emptyText: '全体デイリーデータが存在しません。',
    detail: daily_detail_html,
    footerLabel: (row) => `全体デイリー${row.day}日目`,
});

// 既存の呼び出し名を維持
daily_board_build = DailyBoard.build;
daily_data_output = DailyBoard.output;
