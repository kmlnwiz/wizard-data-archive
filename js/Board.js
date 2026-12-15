/**
 * 総合ボード
 * カード・列組み・詳細モーダルの枠などの共通処理は board-common.js（BoardCommon）を参照。
 * ここには総合ボード固有の設定と、詳細モーダルの中身だけを置く。
 */

/** 詳細モーダルの中身（総合ボードの成績） */
const overall_detail_html = (modal) => {
    let html = '';

    //総合順位
    html += `<dt class="col-5 col-lg-3">総合順位</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1">`;
    html += BoardCommon.rankLabel(modal.rank, 3, 10);
    html += `</dd>`;

    //総合ポイント
    html += `<dt class="col-5 col-lg-3">総合ポイント</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.point.toLocaleString()}</span> Pt</dd>`;

    //平均時速
    html += `<dt class="col-5 col-lg-3">平均時速（${modal.cupLength}h）</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${toThousandDecimal(modal.avgSpeed)}</span> Pt/h</dd>`;
    html += `<hr class="m-1">`;

    //最高順位
    html += `<dt class="col-5 col-lg-3">最高順位</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1">`;
    html += BoardCommon.rankLabel(modal.bestRank, 3, 10);
    html += `<small class="">（${modal.bestRankCount}回）</small>`;
    html += `</dd>`;

    //平均順位
    let avgComparison = modal.avgRankPrev - modal.avgRank;
    isNaN(avgComparison) ? avgComparison = 0 : '';
    html += `<dt class="col-5 col-lg-3">平均順位</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.avgRank.toFixed(2)}</span> 位<small class="">（${avgComparison >= 0 ? `<i class="bi bi-arrow-up"></i>${avgComparison.toFixed(2)}` : `<i class="bi bi-arrow-down"></i>${Math.abs(avgComparison).toFixed(2)}`}位）</small></dd>`;

    //累計総合ポイント
    html += `<dt class="col-5 col-lg-3">累計総合ポイント</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${toJapNum(modal.sumPoint)}</span> Pt</dd>`;

    //平均総合ポイント
    html += `<dt class="col-5 col-lg-3">平均総合ポイント</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${toThousandDecimal(modal.avgPoint)}</span> Pt</dd>`;
    html += `<hr class="m-1">`;

    //総合ボード回数
    html += `<dt class="col-5 col-lg-3">総合ボード回数</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.BoardCount['total']}</span> 回</dd>`;

    //総合ボード1P回数
    html += `<dt class="col-5 col-lg-3 text-truncate">総合ボード1P回数</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.BoardCount1P}</span> 回<small class="">（${toPercent(modal.BoardCount1P / modal.BoardCount['total'], true)}）</small></dd>`;

    //継続中の総合ボード回数
    html += `<dt class="col-5 col-lg-3 text-truncate">継続中のボード連続回数</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.ContBoardCount}</span> 回<small class="">（最大${modal.bestContBoardCount.count}回）</small></dd>`;

    //継続中の総合ボード1P回数
    if (modal.rank <= 10) {
        html += `<dt class="col-5 col-lg-3 text-truncate">継続中のボード1P連続回数</dt>`;
        html += `<dd class="col-7 col-lg-9 my-1"><span class="h5">${modal.ContBoardCount1P}</span> 回<small class="">（最大${modal.bestContBoardCount1P.count}回）</small></dd>`;
    };
    html += `<hr class="m-1">`;

    //初総合ボード
    html += `<dt class="col-5 col-lg-3 text-truncate">初総合ボード</dt>`;
    html += `<dd class="col-7 col-lg-9 my-1"><span class="small">${modal.firstBoard.eventName}<span class="small-2">（${modal.firstBoard.eventYear}/${modal.firstBoard.eventImg.slice(2, 4)}）</span></span></dd>`;

    //初総合ボード1P
    if (modal.BoardCount1P) {
        html += `<dt class="col-5 col-lg-3 text-truncate">初総合ボード1P</dt>`;
        html += `<dd class="col-7 col-lg-9 my-1"><span class="small">${modal.firstBoard1P.eventName}<span class="small-2">（${modal.firstBoard1P.eventYear}/${modal.firstBoard1P.eventImg.slice(2, 4)}）</span></span></dd>`;
    };

    return html;
};

const OverallBoard = BoardCommon.register('overall', {
    title: '総合ボード',
    area: '.Board_Area',
    rowCols: 'row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 row-cols-xxl-5',
    medalMax: 3,   // 金銀銅の装飾を付ける順位
    redMax: 10,    // 赤字で表示する順位
    lastRank: 50,  // 最下位（下とのポイント差を出さない）
    dayTag: false,
    emptyText: '総合ボードデータが存在しません。',
    detail: overall_detail_html,
    footerLabel: () => '総合ボード',
});

// 既存の呼び出し名を維持
overall_board_build = OverallBoard.build;
overall_data_output = OverallBoard.output;
