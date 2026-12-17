/* ================= 名前の連結（この端末だけ） =================
 * 改名などで名前が変わると、個人成績が別々の人として表示されてしまう。
 * 本人が「この名前も自分」と選んだ名前を、このブラウザの localStorage にだけ保存し、
 * 個人成績ページを開いたときに連結した名前の成績をまとめて表示する。
 * サーバーには何も送らないので、他の人の画面には影響しない。
 *
 * 保存形式: { "メインの名前": ["連結した名前", ...], ... }
 */
const UserLink = (() => {
    const KEY = 'wizard-data:user-links';

    /* ---------- 保存・読み込み ---------- */

    const load = () => {
        try {
            const obj = JSON.parse(localStorage.getItem(KEY) || '{}');
            return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {};
        } catch (e) {
            return {};
        }
    };

    const save = (links) => {
        // 空になったメインは消しておく
        Object.keys(links).forEach((k) => { if (!links[k] || !links[k].length) delete links[k]; });
        try {
            localStorage.setItem(KEY, JSON.stringify(links));
            return true;
        } catch (e) {
            alert('この端末に保存できませんでした（プライベートブラウズなどでは保存できないことがあります）');
            return false;
        }
    };

    /** main に連結されている名前の一覧 */
    const linkedOf = (main) => (load()[main] || []).slice();

    /** name を連結しているメインの名前（なければ null） */
    const ownerOf = (name) => {
        const links = load();
        return Object.keys(links).find((main) => main !== name && links[main].includes(name)) || null;
    };

    /** name を main に連結する。name 自身が別名を持っていれば、それもまとめて main に移す */
    const add = (main, name) => {
        if (!name || name === main) return false;
        const links = load();
        Object.keys(links).forEach((k) => { links[k] = links[k].filter((n) => n !== name); });
        const carried = links[name] || [];
        delete links[name];
        links[main] = _.uniq([...(links[main] || []), name, ...carried]).filter((n) => n !== main);
        return save(links);
    };

    const remove = (main, name) => {
        const links = load();
        links[main] = (links[main] || []).filter((n) => n !== name);
        return save(links);
    };

    /* ---------- データへの反映 ---------- */

    // 元データの各行の「名前」。data-ready.js と同じく alias が無ければ userName を使う
    const aliasOf = (row) => (row.alias ? row.alias : row.userName);

    const eachRow = (fn) => {
        [
            typeof overall_data !== 'undefined' ? overall_data : [],
            typeof daily_data !== 'undefined' ? daily_data : [],
            typeof deck_data !== 'undefined' ? deck_data : [],
        ].forEach((list, type) => list.forEach((cup) => (cup.data || []).forEach((row) => fn(row, type, cup))));
    };

    /**
     * 連結した名前の行の alias を main に付け替える（このページの読み込み中だけ・メモリ上だけ）。
     * 集計（data-ready.js）より前に呼ぶので、最高順位やボード回数なども合算した値になる。
     * 画面に出る名前（userName）はそのままなので、どの名前で取った成績かは各行で分かる。
     */
    const apply = (main) => {
        const set = new Set(linkedOf(main));
        if (!set.size) return 0;
        let count = 0;
        eachRow((row) => {
            const a = aliasOf(row);
            if (a && set.has(a)) {
                row.alias = main;
                count++;
            }
        });
        return count;
    };

    /* ---------- 名前の検索 ---------- */

    // 全角半角・大文字小文字・カタカナひらがなの違いを無視して比べる
    const normalize = (str) => String(str ?? '')
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
        .trim();

    let nameIndex = null;
    /** 名前ごとの件数と、出場した回（重なりチェック用）をまとめる。apply より前に作る */
    const buildIndex = () => {
        const index = new Map();
        eachRow((row, type, cup) => {
            const a = aliasOf(row);
            if (!a) return;
            if (!index.has(a)) {
                index.set(a, { name: a, key: normalize(a), names: new Set(), counts: [0, 0, 0], overall: new Set(), daily: new Set() });
            }
            const e = index.get(a);
            e.counts[type]++;
            if (row.userName && row.userName !== a) {
                e.names.add(row.userName);
                e.key += '\n' + normalize(row.userName);
            }
            if (type === 0) e.overall.add(cup.eventId);
            if (type === 1) e.daily.add(`${cup.eventId}-${row.day}`);
        });
        nameIndex = index;
    };

    /** main（と連結済みの名前）と同じ回に出ているか。同じ回に両方いれば別人の可能性が高い */
    const overlaps = (main, name) => {
        const target = nameIndex.get(name);
        if (!target) return false;
        return [main, ...linkedOf(main)].some((n) => {
            const e = nameIndex.get(n);
            if (!e) return false;
            return [...target.overall].some((id) => e.overall.has(id)) || [...target.daily].some((id) => e.daily.has(id));
        });
    };

    const search = (main, query) => {
        const q = normalize(query);
        if (!q) return [];
        const linked = new Set(linkedOf(main));
        return [...nameIndex.values()]
            .filter((e) => e.name !== main && !linked.has(e.name) && e.key.includes(q))
            .sort((a, b) => (normalize(a.name) === q ? -1 : 0) - (normalize(b.name) === q ? -1 : 0)
                || (b.counts[0] + b.counts[1] + b.counts[2]) - (a.counts[0] + a.counts[1] + a.counts[2]))
            .slice(0, 30);
    };

    /* ---------- 画面 ---------- */

    const countText = (e) => {
        if (!e) return 'データなし';
        const parts = [];
        if (e.counts[0]) parts.push(`総合${e.counts[0]}`);
        if (e.counts[1]) parts.push(`デイリー${e.counts[1]}`);
        if (e.counts[2]) parts.push(`デッキ${e.counts[2]}`);
        return parts.join('・') + '件';
    };

    const renderPanel = (area, main) => {
        const $area = $(area);
        if (!$area.length) return;

        const linked = linkedOf(main);
        const owner = ownerOf(main);
        const esc = _.escape;
        const userUrl = (n) => `user-result.html?user=${encodeURIComponent(n)}`;

        let html = '';
        // この名前が別の名前に連結されている場合は案内を出す
        if (owner) {
            html += `<div class="alert alert-info py-2 small mb-2">
                <i class="bi bi-link-45deg"></i> この名前は、この端末で「<a href="${userUrl(owner)}" class="fw-bold">${esc(owner)}</a>」に連結されています。
                <a href="${userUrl(owner)}">まとめた成績を見る</a>
            </div>`;
        }

        html += `<div class="accordion" id="user-link-acc">
            <div class="accordion-item bg-film border-wiz">
                <h2 class="accordion-header">
                    <button class="accordion-button collapsed bg-wiz bg-gradient text-white py-2" type="button" data-bs-toggle="collapse" data-bs-target="#user-link-body" aria-expanded="false" aria-controls="user-link-body">
                        <i class="bi bi-link-45deg me-2"></i>
                        <span>名前の連結${linked.length ? `<span class="badge bg-warning text-dark ms-2">${linked.length}件連結中</span>` : ''}</span>
                    </button>
                </h2>
                <div id="user-link-body" class="accordion-collapse collapse" data-bs-parent="#user-link-acc">
                    <div class="accordion-body">
                        <p class="small mb-2">
                            名前を変えた場合などに、別の名前の成績もこのページにまとめて表示できます。<br>
                            連結は<strong>この端末（ブラウザ）にだけ</strong>保存され、ほかの人の画面には反映されません。
                        </p>`;

        // 連結中の名前
        html += `<div class="mb-3">
            <div class="small text-muted mb-1">連結中の名前</div>`;
        if (linked.length) {
            html += `<ul class="list-group">` + linked.map((n) => {
                const e = nameIndex.get(n);
                return `<li class="list-group-item d-flex align-items-center gap-2 bg-transparent border-wiz">
                    <a href="${userUrl(n)}" class="text-break flex-grow-1">${esc(n)}</a>
                    <small class="text-muted text-nowrap">${countText(e)}</small>
                    <button type="button" class="btn btn-sm btn-outline-secondary user-link-remove" data-name="${esc(n)}">解除</button>
                </li>`;
            }).join('') + `</ul>`;
        } else {
            html += `<div class="small text-muted">まだありません</div>`;
        }
        html += `</div>`;

        // 名前の検索
        html += `<label class="small text-muted mb-1" for="user-link-q">連結する名前を探す</label>
            <input type="search" id="user-link-q" class="form-control form-control-sm mb-2" placeholder="名前の一部を入力" autocomplete="off">
            <ul class="list-group user-link-results"></ul>`;

        html += `</div></div></div></div>`;
        $area.html(html);

        const renderResults = () => {
            const results = search(main, $('#user-link-q').val());
            const q = $('#user-link-q').val().trim();
            if (!q) {
                $area.find('.user-link-results').html('');
                return;
            }
            if (!results.length) {
                $area.find('.user-link-results').html(`<li class="list-group-item bg-transparent text-muted border-wiz small">見つかりませんでした</li>`);
                return;
            }
            $area.find('.user-link-results').html(results.map((e) => {
                const other = ownerOf(e.name);
                const notes = [];
                if (e.names.size) notes.push(`表示名: ${[...e.names].map(esc).join(' / ')}`);
                if (other) notes.push(`「${esc(other)}」に連結中 → こちらに移します`);
                if (overlaps(main, e.name)) notes.push(`<span class="text-danger"><i class="bi bi-exclamation-triangle"></i> 同じ回に両方の名前があります（別の人かもしれません）</span>`);
                return `<li class="list-group-item d-flex align-items-center gap-2 bg-transparent border-wiz">
                    <div class="flex-grow-1 text-break">
                        <div>${esc(e.name)} <small class="text-muted text-nowrap">${countText(e)}</small></div>
                        ${notes.length ? `<div class="small text-muted">${notes.join('<br>')}</div>` : ''}
                    </div>
                    <button type="button" class="btn btn-sm btn-warning text-nowrap user-link-add" data-name="${esc(e.name)}"><i class="bi bi-plus-lg"></i> 連結</button>
                </li>`;
            }).join(''));
        };

        let timer;
        $area.on('input', '#user-link-q', () => {
            clearTimeout(timer);
            timer = setTimeout(renderResults, 150);
        });

        // 連結・解除したら、集計からやり直すため読み込み直す（開いたパネルの状態は引き継ぐ）
        const reload = () => {
            try { sessionStorage.setItem(KEY + ':open', '1'); } catch (e) { /* 保存できなくても動作に支障なし */ }
            location.reload();
        };
        $area.on('click', '.user-link-add', function () {
            const name = $(this).attr('data-name');
            if (overlaps(main, name) && !confirm(`「${name}」は同じ回に「${main}」と一緒に記録されています。\n別の人の可能性がありますが、連結しますか？`)) return;
            if (add(main, name)) reload();
        });
        $area.on('click', '.user-link-remove', function () {
            if (remove(main, $(this).attr('data-name'))) reload();
        });

        try {
            if (sessionStorage.getItem(KEY + ':open')) {
                sessionStorage.removeItem(KEY + ':open');
                $('#user-link-body').addClass('show');
                $area.find('.accordion-button').removeClass('collapsed').attr('aria-expanded', 'true');
            }
        } catch (e) { /* 何もしない */ }
    };

    /**
     * 個人成績ページの初期化。集計より前に呼ぶ。
     * @returns {string[]} 連結されている名前
     */
    const setup = (main) => {
        buildIndex(); // 付け替える前の、名前ごとの件数を控えておく
        apply(main);
        return linkedOf(main);
    };

    return { setup, renderPanel, linkedOf, ownerOf, add, remove };
})();
