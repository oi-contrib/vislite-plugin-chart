/**
 * 广场页原型交互：
 * - 从共享示例数据源（DOCS_EXAMPLES）按“用例”逐张铺开卡片，一个图表的多种形态各占一卡；
 * - 左侧分类筛选按卡片所属图表分类过滤；
 * - 文档详情页的目录折叠、代码复制、TOC 高亮已由 loader.js 接管，此处只服务示例广场。
 */
(function () {
    function ready(fn) {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
        else fn();
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
        });
    }

    ready(function () {
        var examples = window.DOCS_EXAMPLES;
        var grid = document.getElementById("example-grid");
        var filtersBox = document.getElementById("gallery-filters");
        var countEl = document.getElementById("gallery-count");
        if (!examples || !grid) return;

        // 展开为用例级卡片
        var cards = [];
        examples.list.forEach(function (id) {
            var item = examples.items[id];
            if (!item) return;
            var list = item.examples && item.examples.length ? item.examples : [{ name: item.title, code: item.code }];
            list.forEach(function (example, i) {
                cards.push({
                    chartId: id,
                    index: i,
                    name: example.name || item.title,
                    cls: item.Class,
                    category: item.category,
                    title: item.title,
                    thumb: "./assets/thumbs/" + id + "-" + i + ".webp?v=1.2.7",
                    href: "./playground.html?chart=" + id + "&example=" + i
                });
            });
        });

        function cardHtml(card) {
            return (
                '<article class="example-card" data-category="' + escapeHtml(card.category) + '">' +
                    '<a class="example-title-link" href="' + card.href + '" target="_blank" rel="noopener noreferrer" aria-label="' + escapeHtml(card.name) + '"></a>' +
                    '<div class="example-thumb">' +
                        '<img class="example-thumb-img" src="' + card.thumb + '" alt="' + escapeHtml(card.name) + '">' +
                        '<div class="example-thumb-link"><span>打开示例</span></div>' +
                    '</div>' +
                    '<div class="example-body">' +
                        '<div class="example-name">' + escapeHtml(card.name) + ' <span class="class-tag">' + escapeHtml(card.cls) + '</span></div>' +
                        '<div class="example-meta">' + escapeHtml(card.category) + ' · ' + escapeHtml(card.title) + '</div>' +
                    '</div>' +
                '</article>'
            );
        }

        grid.innerHTML = cards.map(cardHtml).join("");

        // 分类计数
        var buttons = filtersBox ? Array.prototype.slice.call(filtersBox.querySelectorAll(".gallery-filter")) : [];
        function refreshCounts() {
            buttons.forEach(function (btn) {
                var cat = btn.getAttribute("data-category");
                var n = cat === "all" ? cards.length : cards.filter(function (c) { return c.category === cat; }).length;
                var count = btn.querySelector(".filter-count");
                if (count) count.textContent = n;
            });
            if (countEl) countEl.textContent = cards.length + " 个可运行示例 · 2D Canvas 与 WebGL 双内核";
        }

        function applyFilter(cat) {
            Array.prototype.slice.call(grid.querySelectorAll(".example-card")).forEach(function (card) {
                var show = cat === "all" || card.getAttribute("data-category") === cat;
                card.style.display = show ? "" : "none";
            });
        }

        buttons.forEach(function (btn) {
            btn.addEventListener("click", function () {
                buttons.forEach(function (b) { b.classList.remove("is-active"); });
                btn.classList.add("is-active");
                applyFilter(btn.getAttribute("data-category"));
            });
        });

        refreshCounts();
        applyFilter("all");
    });
})();
