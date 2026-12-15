/**
 * 全体デイリー1Pデータ 検索設定
 * 共通処理は search-core.js（DataSearch）を参照
 */
$(function () {
    const { filters } = DataSearch;

    // データ準備（data-ready.js）
    daily_data_arrange_ready();
    const data = dailyDataArray;

    // 開催年ボタン・魔道杯セレクト・ユーザー名候補を生成
    const years = _.uniq(data.map((r) => r.eventYear)).sort();
    DataSearch.renderYearButtons('#year-button', years);
    DataSearch.renderUserDatalist('#user-list', data);
    // データが存在する魔道杯だけを選択肢にする
    const eventIds = new Set(data.map((r) => r.eventId));
    const cups = cup_data.filter((c) => eventIds.has(c.eventId));

    /** 初記録の判定：記録の魔道杯・日程が現在の行と同じか */
    const isFirst = (record, row) => !!record && record.eventId === row.eventId && record.day === row.day;

    DataSearch.create({
        data,
        render: daily_data_output,
        pageSize: 40,

        // 年の選択に合わせて魔道杯の候補を絞る
        beforeSearch: () => {
            const selectedYears = $('#year-button input:checked').map((_, el) => el.value).get();
            DataSearch.renderCupSelect('#cup_search', cups, selectedYears);
        },

        fields: [
            { key: 'user', type: 'text', label: 'ユーザー', input: '#user_search', test: filters.userName },
            { key: 'pt', type: 'range', label: 'ポイント', unit: 'Pt', input: '#point_search', op: '#point_search_condition', test: filters.numberRange('point') },
            { key: 'rank', type: 'range', label: '順位', unit: '位', input: '#rank_search', op: '#rank_search_condition', test: filters.numberRange('rank') },
            { key: 'day', type: 'checks', label: '日程', input: '#day-search', test: filters.oneOf('day') },
            {
                key: 'first', type: 'checks', label: '初記録', input: '#first-search',
                test: (row, v) =>
                    (v.includes('1p') && isFirst(row.firstBoard, row)) ||
                    (v.includes('top') && isFirst(row.firstBoardTop, row)),
            },
            { key: 'y', type: 'checks', label: '開催年', input: '#year-button', test: filters.oneOf('eventYear') },
            { key: 'cup', type: 'select', label: '魔道杯', input: '#cup_search', test: (row, v) => String(row.eventId) === v },
        ],

        // 同じ値のときは新しい魔道杯・後の日程を先に表示
        sorts: {
            '': [['eventId', 'desc'], ['day', 'asc'], ['rank', 'asc']],
            'rank-asc': [['rank', 'asc'], ['eventId', 'desc'], ['day', 'desc']],
            'rank-desc': [['rank', 'desc'], ['eventId', 'desc'], ['day', 'desc']],
            'point-desc': [['point', 'desc'], ['eventId', 'desc'], ['day', 'desc']],
            'point-asc': [['point', 'asc'], ['eventId', 'desc'], ['day', 'desc']],
            'speed-desc': [['avgSpeed', 'desc'], ['eventId', 'desc'], ['day', 'desc']],
            'speed-asc': [['avgSpeed', 'asc'], ['eventId', 'desc'], ['day', 'desc']],
            'margin-desc': [['marginPoint.lower', 'desc'], ['eventId', 'desc'], ['day', 'desc']],
        },
        defaultSort: '',
    });
});
