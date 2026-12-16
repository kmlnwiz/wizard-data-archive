/**
 * プラチナムボーダー一覧ページ
 *
 * 状態は「表示する値（view）」「並べ替えの基準（sort）」「並び順（order）」の3つだけ。
 * どれかが変わったら render() で表を描き直し、状態は URL にも残す（共有・再読み込みしても同じ表示になる）。
 *
 *   view  : 'pt'   … ボーダーのポイントそのまま
 *           'time' … ボーダー ÷ 最高時速 ＝ 最高効率で走り続けた場合の所要時間
 *   sort  : 'event' … 開催順 / '2' '1' '0' … data.border の添字（100位・50位・10位）
 *   order : 'desc' | 'asc'
 */
$(function () {

    // data.border の並びは [10位, 50位, 100位]。表の列は 100位 → 50位 → 10位 の順に並べる
    const COLUMNS = [2, 1, 0];
    const VIEWS = ['pt', 'time'];
    const SORTS = ['event', '0', '1', '2'];
    const ORDERS = ['desc', 'asc'];

    const cups = cup_data.filter(function (cup) {
        return cup.eventId >= 24 && cup.data && Array.isArray(cup.data.border) && cup.data.border.length >= 3;
    });

    const state = readState();

    // ---------- 値の取り出し ----------

    // 表に出す値。データが無い（0 や時速未登録）ときは null を返し、「—」表示・並べ替えでは常に末尾にする
    function valueOf(cup, idx) {
        const border = Number(cup.data.border[idx]) || 0;
        if (border <= 0) return null;
        if (state.view === 'pt') return border;
        const speed = Number(cup.data.maxSpeed) || 0;
        return speed > 0 ? border / speed : null;
    }

    function formatValue(value) {
        if (value === null) return '<span class="bdr-empty">—</span>';
        if (state.view === 'pt') return value.toLocaleString();
        return `${value.toFixed(2)}<span class="bdr-unit">時間</span>`;
    }

    // ---------- 並べ替え ----------

    function sortedCups() {
        const list = cups.slice();
        const dir = state.order === 'asc' ? 1 : -1;

        if (state.sort === 'event') {
            list.sort(function (a, b) { return (a.eventId - b.eventId) * dir; });
            return list;
        }

        const idx = Number(state.sort);
        list.sort(function (a, b) {
            const va = valueOf(a, idx);
            const vb = valueOf(b, idx);
            if (va === null && vb === null) return b.eventId - a.eventId;
            if (va === null) return 1;   // データなしは昇順・降順どちらでも下へ
            if (vb === null) return -1;
            return (va - vb) * dir || b.eventId - a.eventId;
        });
        return list;
    }

    // ---------- 描画 ----------

    function render() {
        const list = sortedCups();
        const sortIdx = state.sort === 'event' ? null : Number(state.sort);

        // 列ごとの最大値（セル内の棒グラフの長さの基準）
        const maxByCol = {};
        COLUMNS.forEach(function (idx) {
            maxByCol[idx] = list.reduce(function (max, cup) {
                const v = valueOf(cup, idx);
                return v !== null && v > max ? v : max;
            }, 0);
        });

        let rank = 0;
        const rows = list.map(function (cup) {
            const d = cup.data;

            // 左端の列：開催順なら開催回、それ以外は順位（データなしの回は「—」）
            let no;
            let top = 0;  // 並べ替え時の上位3件（行に色を付ける）
            if (sortIdx === null) {
                no = cup.eventId;
            } else if (valueOf(cup, sortIdx) === null) {
                no = '<span class="bdr-empty">—</span>';
            } else {
                rank++;
                no = rank;
                if (rank <= 3) top = rank;
            }

            const period = Array.isArray(d.eventDate) && d.eventDate[0]
                ? `${d.eventYear ? d.eventYear + '/' : ''}${String(d.eventDate[0]).split(' ')[0]}`
                : '';

            let html = `<tr class="${top ? 'bdr-top bdr-top' + top : ''}">`;
            html += `<td class="bdr-col-no">${no}</td>`;
            html += `<td class="bdr-col-cup"><a href="cup-data.html?id=${cup.eventId}" class="bdr-cup" title="${escapeHtml(d.eventName || '')}">`
                + `<img class="quiz-img" src="../img/logoImg/${d.eventImg}.png" alt="${escapeHtml(d.eventName || '')}" loading="lazy">`
                + `<span class="bdr-cup-text"><span class="bdr-cup-name">${escapeHtml(d.eventName || '')}</span>`
                + `<span class="bdr-cup-date">第${cup.eventId}回${period ? '・' + period + '〜' : ''}</span></span>`
                + `</a></td>`;

            COLUMNS.forEach(function (idx) {
                const v = valueOf(cup, idx);
                const ratio = v !== null && maxByCol[idx] > 0 ? Math.round(v / maxByCol[idx] * 1000) / 10 : 0;
                html += `<td class="bdr-col-val${idx === sortIdx ? ' bdr-active' : ''}">`
                    + `<span class="bdr-val">${formatValue(v)}</span>`
                    + `<span class="bdr-bar"><span style="width:${ratio}%"></span></span>`
                    + `</td>`;
            });

            html += `</tr>`;
            return html;
        });

        document.getElementById('data_table').innerHTML = rows.join('');
        updateControls(list.length);
        writeState();
    }

    // 操作パネル・見出しの見た目を現在の状態に合わせる
    function updateControls(count) {
        $(`input[name="border_view"][value="${state.view}"]`).prop('checked', true);
        $('#border_sort').val(state.sort);

        const asc = state.order === 'asc';
        $('#border_order')
            .find('i').attr('class', asc ? 'bi bi-sort-up' : 'bi bi-sort-down').end()
            .find('span').text(asc ? '昇順' : '降順');

        $('#border_table .bdr-no-label').text(state.sort === 'event' ? '回' : '順位');

        $('#border_table .bdr-sort').each(function () {
            const active = $(this).data('sort').toString() === state.sort;
            $(this).closest('th').toggleClass('bdr-active', active)
                .attr('aria-sort', active ? (asc ? 'ascending' : 'descending') : 'none');
            $(this).find('.bdr-sort-icon').attr('class', 'bi bdr-sort-icon ' + (active ? (asc ? 'bi-caret-up-fill' : 'bi-caret-down-fill') : 'bi-chevron-expand'));
        });

        let note = `全${count}回`;
        note += state.view === 'time'
            ? '・所要時間＝ボーダー ÷ 最高時速（最高効率で周回し続けた場合の目安）'
            : '・見出しをタップしても並べ替えできます';
        note += '・「—」はデータなし';
        $('#border_note').text(note);
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    // ---------- 状態と URL ----------

    function readState() {
        const params = new URLSearchParams(location.search);
        const pick = function (key, allowed, fallback) {
            const v = params.get(key);
            return allowed.indexOf(v) >= 0 ? v : fallback;
        };
        return {
            view: pick('view', VIEWS, 'pt'),
            sort: pick('sort', SORTS, 'event'),
            order: pick('order', ORDERS, 'desc'),
        };
    }

    // 初期状態（開催順・降順・Pt表示）のときはクエリを付けない
    function writeState() {
        const params = new URLSearchParams();
        if (state.view !== 'pt') params.set('view', state.view);
        if (state.sort !== 'event') params.set('sort', state.sort);
        if (state.order !== 'desc') params.set('order', state.order);
        const query = params.toString();
        history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + location.hash);
    }

    // ---------- イベント ----------

    $('input[name="border_view"]').on('change', function () {
        state.view = this.value;
        render();
    });

    // 基準を変えたら、まずは「大きい順（新しい順）」から見せる
    $('#border_sort').on('change', function () {
        state.sort = this.value;
        state.order = 'desc';
        render();
    });

    $('#border_order').on('click', function () {
        state.order = state.order === 'asc' ? 'desc' : 'asc';
        render();
    });

    // 見出しクリック：同じ列なら昇順⇔降順、別の列ならその列の降順へ
    $('#border_table').on('click', '.bdr-sort', function () {
        const sort = $(this).data('sort').toString();
        if (sort === state.sort) {
            state.order = state.order === 'asc' ? 'desc' : 'asc';
        } else {
            state.sort = sort;
            state.order = 'desc';
        }
        render();
    });

    render();
});
