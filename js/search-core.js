/**
 * 検索・絞り込み共通モジュール
 *
 * 総合ボード / 全体デイリーの検索ページで共通の処理をまとめたもの。
 * ページ側は「どの項目で」「どう絞り込むか」「どう並べるか」を設定として渡すだけで、
 *   - フォームの読み取り / 復元
 *   - 絞り込み・並べ替え
 *   - ページネーション
 *   - 適用中の条件チップ表示（個別解除）
 *   - URL への検索条件の保存（共有・リロードで復元）
 *   - 入力に応じた自動検索
 * を行う。
 */
const DataSearch = (() => {

    /* ================= 汎用ユーティリティ ================= */

    /** 全角/半角・大文字/小文字の揺れを吸収した比較用文字列 */
    const normalize = (str) => String(str ?? '').normalize('NFKC').toLowerCase().trim();

    /** 「A, B」「A、B」「A | B」「A[OR]B」を OR 条件の配列にする */
    const splitTerms = (str) => normalize(str)
        .split(/\s*(?:\[or\]|,|、|\|)\s*/)
        .filter(Boolean);

    const debounce = (fn, wait) => {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn(...args), wait);
        };
    };

    const escapeHtml = (str) => String(str).replace(/[&<>"'`]/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;',
    })[c]);

    /** 'marginPoint.lower' のようなパスで値を取り出す */
    const pick = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

    /**
     * 並べ替え用の比較関数を作る
     * @param {Array<[string, 'asc'|'desc']>} keys 優先順のキー
     */
    const sortBy = (keys) => (a, b) => {
        for (const [path, dir] of keys) {
            const x = pick(a, path);
            const y = pick(b, path);
            if (x === y) continue;
            const r = x > y ? 1 : -1;
            return dir === 'desc' ? -r : r;
        }
        return 0;
    };

    /** 数値の比較（以上/一致/以下） */
    const compare = (value, op, target) => {
        switch (op) {
            case 'ge': return value >= target;
            case 'le': return value <= target;
            default: return value === target;
        }
    };

    /* ================= 項目タイプ =================
     * 各タイプは次のメソッドを持つ
     *   read(field)         フォームから値を読む
     *   write(field, value) フォームに値を書き戻す
     *   isActive(value)     条件として有効か
     *   toParam / fromParam URL クエリとの相互変換
     *   chips(field, value) 適用中チップの [{text, clear}] 配列
     */
    const fieldTypes = {
        // テキスト入力（部分一致など）
        text: {
            read: (f) => $(f.input).val().trim(),
            write: (f, v) => $(f.input).val(v || ''),
            isActive: (v) => v !== '',
            toParam: (v) => v,
            fromParam: (s) => s,
            chips: (f, v) => [{ text: `${f.label}: ${v}`, clear: () => fieldTypes.text.write(f, '') }],
        },

        // 数値 + 条件（以上/一致/以下）
        range: {
            read: (f) => ({ num: $(f.input).val(), op: $(f.op).val() }),
            write: (f, v) => {
                $(f.input).val(v ? v.num : '');
                $(f.op).val(v && v.op ? v.op : 'eq');
            },
            isActive: (v) => v.num !== '' && !Number.isNaN(Number(v.num)),
            toParam: (v) => `${v.num}:${v.op}`,
            fromParam: (s) => {
                const [num, op = 'eq'] = s.split(':');
                return { num, op };
            },
            chips: (f, v) => {
                const opText = $(f.op).find(`option[value="${v.op}"]`).text();
                const num = Number(v.num).toLocaleString();
                return [{ text: `${f.label}: ${num}${f.unit || ''} ${opText}`, clear: () => fieldTypes.range.write(f, null) }];
            },
        },

        // チェックボックス群（OR 条件）
        checks: {
            read: (f) => $(f.input).find('input:checked').map((_, el) => el.value).get(),
            write: (f, v) => {
                $(f.input).find('input').each((_, el) => { el.checked = (v || []).includes(el.value); });
            },
            isActive: (v) => v.length > 0,
            toParam: (v) => v.join(','),
            fromParam: (s) => s.split(',').filter(Boolean),
            chips: (f, v) => v.map((val) => {
                const $input = $(f.input).find(`input[value="${val}"]`);
                return {
                    text: `${f.label}: ${$(`label[for="${$input.attr('id')}"]`).text()}`,
                    clear: () => $input.prop('checked', false),
                };
            }),
        },

        // セレクトボックス
        select: {
            read: (f) => $(f.input).val() || '',
            write: (f, v) => $(f.input).val(v || ''),
            isActive: (v) => v !== '',
            toParam: (v) => v,
            fromParam: (s) => s,
            chips: (f, v) => [{
                text: `${f.label}: ${$(f.input).find(`option[value="${v}"]`).text()}`,
                clear: () => fieldTypes.select.write(f, ''),
            }],
        },
    };

    /* ================= よく使う絞り込み条件 ================= */

    const filters = {
        /** ユーザー名（表示名・別名の部分一致、OR 指定可） */
        userName: (row, value) => {
            const terms = splitTerms(value);
            const name = normalize(`${row.alias}\n${row.userName}`);
            return terms.some((t) => name.includes(t));
        },
        /** 数値の範囲 */
        numberRange: (key) => (row, value) => compare(row[key], value.op, Number(value.num)),
        /** 値が選択肢のどれかに一致 */
        oneOf: (key) => (row, values) => values.includes(String(row[key])),
    };

    /* ================= UI 部品の生成 ================= */

    /** 開催年ボタンをデータに含まれる年から生成 */
    const renderYearButtons = (container, years) => {
        $(container).html(years.map((y) => `
            <input type="checkbox" value="${y}" class="btn-check" id="year-${y}" autocomplete="off">
            <label class="btn btn-outline-primary px-1" for="year-${y}">${y}年</label>
        `).join(''));
    };

    /** 魔道杯セレクトを年ごとの optgroup で生成 */
    const renderCupSelect = (select, cups, years = []) => {
        const current = $(select).val();
        const visible = years.length ? cups.filter((c) => years.includes(String(c.data.eventYear))) : cups;
        const groups = _.groupBy(visible, (c) => c.data.eventYear);
        const html = Object.keys(groups).sort((a, b) => b - a).map((year) => `
            <optgroup label="${year}年">
                ${groups[year].map((c) => `<option value="${c.eventId}">【${year}/${c.data.eventImg.slice(2, 4)}】${escapeHtml(c.data.eventName)}</option>`).join('')}
            </optgroup>
        `).join('');
        $(select).html(`<option value="">すべての魔道杯</option>${html}`);
        // 絞り込みで消えた魔道杯が選ばれていたら解除
        $(select).val(visible.some((c) => String(c.eventId) === current) ? current : '');
    };

    /** ユーザー名の入力候補（datalist） */
    const renderUserDatalist = (datalist, rows) => {
        const names = _.uniq(rows.flatMap((r) => [r.alias, r.userName]).filter(Boolean)).sort();
        $(datalist).html(names.map((n) => `<option value="${escapeHtml(n)}">`).join(''));
    };

    /* ================= 検索本体 ================= */

    /**
     * @param {object} config
     * @param {Array}    config.data       検索対象の配列
     * @param {Function} config.render     表示関数（1ページ分の配列を受け取る）
     * @param {number}   config.pageSize   1ページの件数
     * @param {Array}    config.fields     項目定義 {key, type, label, input, op?, test}
     * @param {object}   config.sorts      並べ替え定義 {value: [[path, dir], ...]}
     * @param {string}   config.defaultSort config.sorts のキー
     */
    const create = (config) => {
        const $form = $('#search-form');
        const $sort = $('#data_sort');
        const $results = $('#search-results');
        const fields = config.fields.map((f) => ({ ...f, type: fieldTypes[f.type] }));

        let result = [];
        let page = 1;

        /* ---------- 状態の読み書き ---------- */

        const readState = () => {
            const state = {};
            fields.forEach((f) => {
                const v = f.type.read(f);
                if (f.type.isActive(v)) state[f.key] = v;
            });
            return state;
        };

        const writeState = (state) => fields.forEach((f) => f.type.write(f, state[f.key]));

        const stateFromUrl = () => {
            const params = new URLSearchParams(location.search);
            const state = {};
            fields.forEach((f) => {
                if (params.has(f.key)) state[f.key] = f.type.fromParam(params.get(f.key));
            });
            return {
                state,
                sort: params.get('sort') || '',
                page: Math.max(1, parseInt(params.get('p'), 10) || 1),
            };
        };

        const saveUrl = (state) => {
            const params = new URLSearchParams();
            fields.forEach((f) => {
                if (state[f.key] !== undefined) params.set(f.key, f.type.toParam(state[f.key]));
            });
            if ($sort.val()) params.set('sort', $sort.val());
            if (page > 1) params.set('p', page);
            const qs = params.toString();
            history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
        };

        /* ---------- 絞り込み・並べ替え ---------- */

        const runFilter = (state) => {
            const active = fields.filter((f) => state[f.key] !== undefined);
            const rows = config.data.filter((row) => active.every((f) => f.test(row, state[f.key])));
            const sortKeys = config.sorts[$sort.val()] || config.sorts[config.defaultSort];
            return rows.sort(sortBy(sortKeys));
        };

        /* ---------- 表示 ---------- */

        const pageCount = () => Math.max(1, Math.ceil(result.length / config.pageSize));

        const renderPagination = () => {
            const total = pageCount();
            const options = Array.from({ length: total }, (_, i) => `<option value="${i + 1}"${i + 1 === page ? ' selected' : ''}>${i + 1} / ${total}</option>`).join('');
            const btn = (action, icon, label, disabled) => `
                <li class="page-item${disabled ? ' disabled' : ''}">
                    <button type="button" class="page-link bg-wiz bg-gradient border-wiz text-white px-3" data-page="${action}" aria-label="${label}"${disabled ? ' disabled' : ''}><i class="bi ${icon}"></i></button>
                </li>`;
            $('.js-pagination').html(`
                <ul class="pagination justify-content-center m-0">
                    ${btn('first', 'bi-chevron-bar-left', '最初のページ', page <= 1)}
                    ${btn('prev', 'bi-chevron-left', '前のページ', page <= 1)}
                    <li class="page-item active">
                        <select class="form-select page-link page-select bg-wiz-blue border-wiz text-white" aria-label="ページを選択"${result.length ? '' : ' disabled'}>${options}</select>
                    </li>
                    ${btn('next', 'bi-chevron-right', '次のページ', page >= total)}
                    ${btn('last', 'bi-chevron-bar-right', '最後のページ', page >= total)}
                </ul>`);
        };

        const renderSummary = () => {
            const start = result.length ? (page - 1) * config.pageSize + 1 : 0;
            const end = Math.min(page * config.pageSize, result.length);
            $('.count_info').text(result.length.toLocaleString());
            $('.count_info_range').text(result.length ? `${start.toLocaleString()}〜${end.toLocaleString()}件目を表示` : '');
        };

        const renderChips = (state) => {
            const chips = fields
                .filter((f) => state[f.key] !== undefined)
                .flatMap((f) => f.type.chips(f, state[f.key]));

            const $area = $('.search-chips').empty();
            chips.forEach((chip) => {
                $('<button type="button" class="btn btn-sm search-chip">')
                    .append($('<span>').text(chip.text))
                    .append('<span class="search-chip-x" aria-hidden="true">×</span>')
                    .attr('aria-label', `${chip.text} を解除`)
                    .on('click', () => {
                        chip.clear();
                        search();
                    })
                    .appendTo($area);
            });
            if (chips.length) {
                $('<button type="button" class="btn btn-sm btn-link search-chip-clear">すべて解除</button>')
                    .on('click', reset)
                    .appendTo($area);
            }
            $area.toggleClass('d-none', chips.length === 0);

            // アコーディオン見出しに適用中の件数を表示
            $('.search-active-count').text(chips.length || '').toggleClass('d-none', chips.length === 0);
        };

        /**
         * 検索結果の先頭へスクロール
         * スマホで検索エリアが上部に追従しているときは、その高さ分だけ手前で止める
         */
        const scrollToResults = () => {
            const $sticky = $('.search-sticky');
            const isSticky = $sticky.length > 0 && $sticky.css('position') === 'sticky';
            const $target = isSticky ? $('.js-pagination').first() : $results;
            if (!$target.length) return;
            const offset = (isSticky ? $sticky.outerHeight() : 0) + 8;
            window.scrollTo({ top: $target.offset().top - offset, behavior: 'smooth' });
        };

        const showPage = (n, { scroll = false } = {}) => {
            page = Math.min(Math.max(1, n), pageCount());
            config.render(result.slice((page - 1) * config.pageSize, page * config.pageSize));
            renderSummary();
            renderPagination();
            saveUrl(readState());
            if (scroll) scrollToResults();
        };

        /* ---------- 操作 ---------- */

        /** 現在のフォーム内容で検索して先頭ページ（または指定ページ）を表示 */
        const search = ({ toPage = 1 } = {}) => {
            if (config.beforeSearch) config.beforeSearch();
            const state = readState();
            result = runFilter(state);
            renderChips(state);
            showPage(toPage);
        };

        const reset = () => {
            writeState({});
            search();
        };

        /* ---------- イベント ---------- */

        const searchLater = debounce(() => search(), 300);

        $form.on('submit', (e) => {
            e.preventDefault();
            search();
            // 結果が見えるように検索パネルを閉じてから結果へ移動
            const panel = document.getElementById('search-panel');
            if (panel.classList.contains('show')) {
                panel.addEventListener('hidden.bs.collapse', scrollToResults, { once: true });
                bootstrap.Collapse.getOrCreateInstance(panel, { toggle: false }).hide();
            } else {
                scrollToResults();
            }
        });
        $form.on('reset', (e) => {
            e.preventDefault();
            reset();
        });
        // チェック・セレクトは即時、文字入力は少し待ってから自動検索
        $form.on('change', 'input[type="checkbox"], select', () => search());
        $form.on('input', 'input[type="text"], input[type="search"], input[type="number"]', searchLater);
        $sort.on('change', () => search());

        $(document).on('click', '.js-pagination [data-page]', function () {
            const target = {
                first: 1,
                prev: page - 1,
                next: page + 1,
                last: pageCount(),
            }[$(this).data('page')];
            showPage(target, { scroll: true });
        });
        $(document).on('change', '.js-pagination .page-select', function () {
            showPage(Number($(this).val()), { scroll: true });
        });

        /* ---------- 初期表示（URL の条件を復元） ---------- */

        const initial = stateFromUrl();
        writeState(initial.state);
        if (initial.sort && config.sorts[initial.sort]) $sort.val(initial.sort);
        if (config.beforeSearch) config.beforeSearch();
        // 年で魔道杯候補を絞った後に魔道杯を再設定する
        writeState(initial.state);
        search({ toPage: initial.page });

        return { search, reset };
    };

    return {
        create,
        filters,
        normalize,
        splitTerms,
        sortBy,
        renderYearButtons,
        renderCupSelect,
        renderUserDatalist,
    };
})();
