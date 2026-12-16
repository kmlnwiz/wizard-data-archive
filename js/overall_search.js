/**
 * 総合ボードデータ 検索設定
 * 共通処理は search-core.js（DataSearch）を参照
 */
$(function () {
    const { filters } = DataSearch;

    // データ準備（data-ready.js）
    overall_data_arrange_ready();
    const data = overallDataArray;

    // 開催年ボタン・魔道杯セレクト・ユーザー名候補を生成
    const years = _.uniq(data.map((r) => r.eventYear)).sort();
    DataSearch.renderYearButtons('#year-button', years);
    DataSearch.renderUserDatalist('#user-list', data);
    // データが存在する魔道杯だけを選択肢にする
    const eventIds = new Set(data.map((r) => r.eventId));
    const cups = cup_data.filter((c) => eventIds.has(c.eventId));

    /** ポイント調整：ゾロ目（例 7777777） */
    const isZorome = (num) => /^(\d)\1+$/.test(String(num));
    /** ポイント調整：ラウンドナンバー（50万の倍数） */
    const isRoundNumber = (num) => num !== 0 && num % 500000 === 0;

    DataSearch.create({
        data,
        render: overall_data_output,
        pageSize: 50,

        // 年の選択に合わせて魔道杯の候補を絞る
        beforeSearch: () => {
            const selectedYears = $('#year-button input:checked').map((_, el) => el.value).get();
            DataSearch.renderCupSelect('#cup_search', cups, selectedYears);
        },

        fields: [
            { key: 'user', type: 'text', label: 'ユーザー', input: '#user_search', test: filters.userName },
            { key: 'pt', type: 'range', label: 'ポイント', unit: 'Pt', input: '#point_search', op: '#point_search_condition', test: filters.numberRange('point') },
            {
                key: 'adj', type: 'checks', label: 'ポイント調整', input: '#point-adjust-search',
                test: (row, v) => (v.includes('zorome') && isZorome(row.point)) || (v.includes('round') && isRoundNumber(row.point)),
            },
            { key: 'rank', type: 'range', label: '順位', unit: '位', input: '#rank_search', op: '#rank_search_condition', test: filters.numberRange('rank') },
            {
                // 1P = 1〜10位, 2P = 11〜20位 ...
                key: 'pg', type: 'checks', label: 'ページ', input: '#rankpage-search',
                test: (row, v) => v.includes(String(Math.ceil(row.rank / 10))),
            },
            {
                key: 'first', type: 'checks', label: '初記録', input: '#first-search',
                test: (row, v) =>
                    (v.includes('board') && row.firstBoard && row.firstBoard.eventId === row.eventId) ||
                    (v.includes('1p') && row.firstBoard1P && row.firstBoard1P.eventId === row.eventId),
            },
            { key: 'y', type: 'checks', label: '開催年', input: '#year-button', test: filters.oneOf('eventYear') },
            { key: 'cup', type: 'select', label: '魔道杯', input: '#cup_search', test: (row, v) => String(row.eventId) === v },
        ],

        // 同じ値のときは新しい魔道杯を先に表示
        sorts: {
            '': [['eventId', 'desc'], ['rank', 'asc']],
            'rank-asc': [['rank', 'asc'], ['eventId', 'desc']],
            'rank-desc': [['rank', 'desc'], ['eventId', 'desc']],
            'point-desc': [['point', 'desc'], ['eventId', 'desc']],
            'point-asc': [['point', 'asc'], ['eventId', 'desc']],
            'speed-desc': [['avgSpeed', 'desc'], ['eventId', 'desc']],
            'margin-desc': [['marginPoint.lower', 'desc'], ['eventId', 'desc']],
        },
        defaultSort: '',
    });
});
