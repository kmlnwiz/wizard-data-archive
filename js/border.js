/**
 * プラチナムボーダー一覧ページ
 *
 * 状態は「表示する値（view）」「並べ替えの基準（sort）」「並び順（order）」の3つだけ。
 * どれかが変わったら render() で表を更新し、状態は URL にも残す（共有・再読み込みしても同じ表示になる）。
 *
 *   view  : 'pt'    … ボーダーのポイントそのまま
 *           'time'  … 所要時間＝ボーダー ÷ 最高時速。開催時間全体のうち何％を走る必要があるか
 *           'ratio' … 対1位比率＝その回の総合1位の Pt を 100% としたときの割合（overall_data.js の rank 1）
 *   sort  : 'event' … 開催順 / '2' '1' '0' … data.border の添字（100位・50位・10位）
 *   order : 'desc' | 'asc'
 *
 * 各セルのメーター（細い棒）は、所要時間表示では「必要時間 ÷ 開催時間」、それ以外は「対1位比率」。
 *
 * ソート時のカクつき対策：
 *   以前は並べ替えのたびに innerHTML で全行（ロゴ画像を含む）を作り直していたため、
 *   画像の再読み込み・再レイアウトで表がガタついていた。
 *   今は行の DOM を最初に一度だけ作り、並べ替えでは「既存の行を並べ直す」＋「文字とメーターだけ書き換える」。
 */
$(function () {

    // data.border の並びは [10位, 50位, 100位]。表の列は 100位 → 50位 → 10位 の順に並べる
    const COLUMNS = [2, 1, 0];
    const VIEWS = ['pt', 'time', 'ratio'];
    const SORTS = ['event', '0', '1', '2'];
    const ORDERS = ['desc', 'asc'];

    const cups = cup_data.filter(function (cup) {
        return cup.eventId >= 24 && cup.data && Array.isArray(cup.data.border) && cup.data.border.length >= 3;
    });

    const state = readState();

    // ---------- 値の前計算（データは変わらないので最初に一度だけ） ----------

    // eventId → その回の総合1位の Pt（＝対1位比率の分母）。overall_data が無い・読めない回は登録しない
    const firstById = {};
    (typeof overall_data !== 'undefined' ? overall_data : []).forEach(function (overall) {
        const first = (overall.data || []).find(function (row) { return row.rank === 1; });
        const point = first ? Number(first.point) || 0 : 0;
        if (point > 0) firstById[overall.eventId] = point;
    });

    // cup.eventId → { idx → { pt, hours, total, timeRate, topRate } }。データが無い項目は null
    const metrics = {};
    cups.forEach(function (cup) {
        const d = cup.data;
        const speed = Number(d.maxSpeed) || 0;
        const total = Array.isArray(d.dayLength)
            ? d.dayLength.reduce(function (s, h) { return s + (Number(h) || 0); }, 0)
            : 0;
        const first = firstById[cup.eventId] || 0;
        const m = {};
        COLUMNS.forEach(function (idx) {
            const pt = Number(d.border[idx]) || 0;
            if (pt <= 0) { m[idx] = null; return; }
            const hours = speed > 0 ? pt / speed : null;
            m[idx] = {
                pt: pt,
                hours: hours,
                total: total > 0 ? total : null,
                timeRate: hours !== null && total > 0 ? hours / total : null,
                topRate: first > 0 ? pt / first : null,
            };
        });
        metrics[cup.eventId] = m;
    });

    // 並べ替えに使う値（＝表示中の主な値）。データなしは null
    function sortValue(cup, idx) {
        const m = metrics[cup.eventId][idx];
        if (!m) return null;
        if (state.view === 'time') return m.timeRate;
        if (state.view === 'ratio') return m.topRate;
        return m.pt;
    }

    // メーターの長さ（0〜1）。所要時間表示は「必要時間 ÷ 開催時間」、それ以外はその回の1位に対する比率
    function meterValue(m) {
        if (!m) return 0;
        const v = state.view === 'time' ? m.timeRate : m.topRate;
        return v === null ? 0 : Math.min(1, Math.max(0, v));
    }

    const EMPTY = '<span class="bdr-empty">—</span>';

    // セルの上段（大きい数字）と下段（補足）の HTML
    function cellHtml(m) {
        if (!m) return { main: EMPTY, sub: '' };
        if (state.view === 'time') {
            if (m.hours === null) return { main: EMPTY, sub: '' };
            return {
                main: `${m.hours.toFixed(2)}<span class="bdr-unit">時間</span>`,
                sub: m.timeRate !== null ? `${pct(m.timeRate)}<span class="bdr-sub-total">／${m.total}h</span>` : '',
            };
        }
        if (state.view === 'ratio') {
            return {
                main: m.topRate !== null ? `${(m.topRate * 100).toFixed(1)}<span class="bdr-unit">%</span>` : EMPTY,
                sub: '',
            };
        }
        return { main: m.pt.toLocaleString(), sub: '' };
    }

    function pct(rate) {
        return `${(rate * 100).toFixed(1)}%`;
    }

    // ---------- 行の DOM を一度だけ作る ----------

    const tbody = document.getElementById('data_table');
    const rowsById = {};

    cups.forEach(function (cup) {
        const d = cup.data;
        const name = escapeHtml(d.eventName || '');
        const period = Array.isArray(d.eventDate) && d.eventDate[0]
            ? `${d.eventYear ? d.eventYear + '/' : ''}${String(d.eventDate[0]).split(' ')[0]}`
            : '';

        const tr = document.createElement('tr');
        let html = `<td class="bdr-col-no"></td>`;
        html += `<td class="bdr-col-cup"><a href="cup-data.html?id=${cup.eventId}" class="bdr-cup" title="${name}">`
            + `<img class="quiz-img" src="../img/logoImg/${d.eventImg}.png" alt="${name}" loading="lazy">`
            + `<span class="bdr-cup-text"><span class="bdr-cup-name">${name}</span>`
            + `<span class="bdr-cup-date">第${cup.eventId}回${period ? '・' + period + '〜' : ''}</span></span>`
            + `</a></td>`;
        COLUMNS.forEach(function () {
            html += `<td class="bdr-col-val"><span class="bdr-val"></span><span class="bdr-sub"></span>`
                + `<span class="bdr-bar"><span></span></span></td>`;
        });
        tr.innerHTML = html;

        const valTds = tr.querySelectorAll('.bdr-col-val');
        rowsById[cup.eventId] = {
            tr: tr,
            no: tr.querySelector('.bdr-col-no'),
            cells: COLUMNS.map(function (idx, i) {
                return {
                    idx: idx,
                    td: valTds[i],
                    val: valTds[i].querySelector('.bdr-val'),
                    sub: valTds[i].querySelector('.bdr-sub'),
                    bar: valTds[i].querySelector('.bdr-bar > span'),
                };
            }),
        };
    });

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
            const va = sortValue(a, idx);
            const vb = sortValue(b, idx);
            if (va === null && vb === null) return b.eventId - a.eventId;
            if (va === null) return 1;   // データなしは昇順・降順どちらでも下へ
            if (vb === null) return -1;
            return (va - vb) * dir || b.eventId - a.eventId;
        });
        return list;
    }

    // ---------- 描画 ----------

    // 前回書き込んだ内容と同じなら DOM に触らない（不要な再描画を避ける）
    function setHtml(el, html) {
        if (el.__html !== html) {
            el.innerHTML = html;
            el.__html = html;
        }
    }

    function render() {
        const list = sortedCups();
        const sortIdx = state.sort === 'event' ? null : Number(state.sort);
        const fragment = document.createDocumentFragment();

        let rank = 0;
        list.forEach(function (cup) {
            const row = rowsById[cup.eventId];

            // 左端の列：開催順なら開催回、それ以外は順位（データなしの回は「—」）
            let top = 0;  // 並べ替え時の上位3件（行に色を付ける）
            if (sortIdx === null) {
                setHtml(row.no, String(cup.eventId));
            } else if (sortValue(cup, sortIdx) === null) {
                setHtml(row.no, EMPTY);
            } else {
                rank++;
                setHtml(row.no, String(rank));
                if (rank <= 3) top = rank;
            }
            row.tr.className = top ? 'bdr-top bdr-top' + top : '';

            row.cells.forEach(function (c) {
                const m = metrics[cup.eventId][c.idx];
                const h = cellHtml(m);
                setHtml(c.val, h.main);
                setHtml(c.sub, h.sub);
                c.sub.hidden = !h.sub;
                c.td.classList.toggle('bdr-active', c.idx === sortIdx);
                // 幅ではなく transform で伸縮させる（レイアウト計算が起きず、アニメーションも滑らか）
                c.bar.style.transform = `scaleX(${meterValue(m)})`;
                c.bar.classList.toggle('bdr-bar-over', state.view === 'time' && m && m.timeRate !== null && m.timeRate > 1);
            });

            // 既存の行を移動するだけ（作り直さないので画像も再読み込みされない）
            fragment.appendChild(row.tr);
        });

        tbody.appendChild(fragment);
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
        if (state.view === 'time') {
            note += '・所要時間＝ボーダー ÷ 最高時速（最高効率で周回し続けた場合の目安）'
                + '・下段とメーターは開催時間全体に対する割合（並べ替えもこの割合）';
        } else if (state.view === 'ratio') {
            note += '・対1位比率＝その回の総合1位のPtを100%とした割合（メーターも同じ）';
        } else {
            note += '・メーターはその回の総合1位に対する割合・見出しをタップしても並べ替えできます';
        }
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
