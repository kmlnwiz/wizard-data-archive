/**
 * サイト全体の表示補助（footer.html から全ページで読み込み）
 *
 * - 横幅の広い表をスマホで切れないよう、横スクロールできる枠で自動的に包む
 *   （表は後から JS で描画されるものも多いので、DOM の変化を監視して都度処理する）
 */
(() => {
    const wrapTables = (root) => {
        root.querySelectorAll('table.table').forEach((table) => {
            const parent = table.parentElement;
            if (!parent || parent.classList.contains('table-scroll') || parent.classList.contains('table-responsive')) return;
            const wrapper = document.createElement('div');
            wrapper.className = 'table-scroll';
            parent.insertBefore(wrapper, table);
            wrapper.appendChild(table);
        });
    };

    let scheduled = false;
    const schedule = () => {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
            scheduled = false;
            wrapTables(document);
        });
    };

    wrapTables(document);
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
})();
