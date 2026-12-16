/**
 * デッキ一覧ページ：精霊名・掲載者名で絞り込み
 *
 * - 入力するとすぐ（少し待ってから）検索する
 * - Enter キーでページが再読み込みされてしまう不具合を修正
 * - 掲載者名はスペース区切りで複数語を指定でき、すべてを含むものに絞り込む
 */
$(function () {
    if (typeof deck_data === 'undefined') return;

    // 前処理（alias の補完、「もっと見る」に畳まない）
    deck_data.forEach((cup) => {
        cup.data.forEach((deck) => {
            if (!('alias' in deck)) deck.alias = deck.userName;
            delete deck.collapse;
        });
    });

    const terms = (text) => text.split(/\s+/).filter((t) => t !== '');

    const search = () => {
        const chara = $('#chara_name').val().trim();
        const users = terms($('#user_name').val());

        const matchDeck = (deck) => {
            if (chara && !deck.cardName.some((name) => name.includes(chara))) return false;
            if (users.length && !users.every((u) => (deck.alias || '').includes(u) || (deck.userName || '').includes(u))) return false;
            return true;
        };

        // 元データは書き換えず、条件に合うデッキだけを持つ魔道杯の一覧を作る
        deck_result = (chara || users.length)
            ? deck_data
                .map((cup) => ({ ...cup, data: cup.data.filter(matchDeck) }))
                .filter((cup) => cup.data.length)
            : deck_data;
        deck_output(deck_result);
    };

    search();

    $('form[name="form"]').on('submit', (e) => {
        e.preventDefault();
        search();
    });
    $('.search').on('click', (e) => {
        e.preventDefault();
        search();
    });
    $('#chara_name, #user_name').on('input', _.debounce(search, 300));
});
