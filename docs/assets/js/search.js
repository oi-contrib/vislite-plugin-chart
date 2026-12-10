/**
 * 文档搜索（⌘K / Ctrl+K）：
 * - 基于 DOCS_MANIFEST 的导航条目 + 图表清单，预取片段标题与正文建立本地索引；
 * - 弹窗内实时过滤，支持 ↑↓ 选择、Enter 打开、Esc 关闭；
 * - 索引页用 hash 路由跳转，示例广场页跳转到 index.html 对应路由。
 * 依赖：window.DOCS_MANIFEST（manifest.js）。
 */
(function () {
    var manifest = window.DOCS_MANIFEST;
    if (!manifest) return;

    var isGallery = /gallery\.html/.test(location.pathname);

    /* ------------------------------------------------------------ 索引构建 */

    var entries = [];   // 条目级结果
    var headings = [];  // 章节锚点结果（归到所属条目）
    var fileCache = {}; // file -> { text: string, headings: [{id, text}] }
    var indexReady = false;

    function normalize(str) {
        return String(str == null ? "" : str).toLowerCase().replace(/\s+/g, " ").trim();
    }

    function collectFiles() {
        var files = {};
        (manifest.groups || []).forEach(function (g) {
            (g.items || []).forEach(function (it) { if (it.file) files[it.file] = true; });
        });
        Object.keys(manifest.charts || {}).forEach(function (id) {
            var c = manifest.charts[id];
            if (c.file) files[c.file] = true;
        });
        return Object.keys(files);
    }

    function parseFile(html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var heads = [];
        doc.querySelectorAll("h2[id], h3[id]").forEach(function (h) {
            heads.push({ id: h.id, text: h.textContent.replace(/\s+/g, " ").trim() });
        });
        var text = (doc.body.textContent || "").replace(/\s+/g, " ").trim();
        return { text: text, headings: heads };
    }

    function loadFiles() {
        var files = collectFiles();
        return Promise.all(files.map(function (file) {
            return fetch(file, { cache: "no-cache" })
                .then(function (res) { return res.ok ? res.text() : ""; })
                .then(function (html) { fileCache[file] = html ? parseFile(html) : { text: "", headings: [] }; })
                .catch(function () { fileCache[file] = { text: "", headings: [] }; });
        }));
    }

    function buildEntries() {
        (manifest.groups || []).forEach(function (group) {
            (group.items || []).forEach(function (it) {
                var file = it.file;
                var frag = fileCache[file] || { text: "", headings: [] };
                entries.push({
                    id: it.id,
                    title: it.title,
                    hint: group.title,
                    anchor: it.anchor || null,
                    kind: group.title,
                    matchText: normalize(it.title + " " + frag.text)
                });
                frag.headings.forEach(function (h) {
                    headings.push({
                        id: it.id,
                        title: h.text,
                        hint: it.title,
                        anchor: h.id,
                        kind: group.title,
                        matchText: normalize(h.text + " " + it.title)
                    });
                });
            });
        });

        Object.keys(manifest.charts || {}).forEach(function (id) {
            var c = manifest.charts[id];
            var frag = fileCache[c.file] || { text: "", headings: [] };
            entries.push({
                id: c.id,
                title: c.title,
                hint: c.category,
                anchor: null,
                kind: "图表",
                matchText: normalize((c.title + " " + (c.short || "") + " " + (c.desc || "") + " " + (c.meta || "") + " " + frag.text))
            });
            frag.headings.forEach(function (h) {
                headings.push({
                    id: c.id,
                    title: h.text,
                    hint: c.title,
                    anchor: h.id,
                    kind: "图表",
                    matchText: normalize(h.text + " " + c.title)
                });
            });
        });
    }

    /* ------------------------------------------------------------ 匹配 */

    function tokenize(q) {
        return normalize(q).split(" ").filter(Boolean);
    }

    function score(item, tokens) {
        var hay = item.matchText;
        var titleHay = normalize(item.title);
        var hit = 0;
        for (var i = 0; i < tokens.length; i++) {
            var t = tokens[i];
            if (titleHay.indexOf(t) >= 0) hit += 2;
            else if (hay.indexOf(t) >= 0) hit += 1;
            else return -1;
        }
        return hit;
    }

    var GROUP_ORDER = ["图表", "开始使用", "指南", "API", "帮助"];

    function search(q) {
        var tokens = tokenize(q);
        // 空关键词只展示条目级结果；章节锚点在有关键词时才参与匹配
        var pool = tokens.length ? entries.concat(headings) : entries;
        var out = [];
        pool.forEach(function (item) {
            var s = score(item, tokens);
            if (s >= 0) out.push({ item: item, score: s });
        });
        out.sort(function (a, b) { return b.score - a.score; });
        return out.map(function (r) { return r.item; });
    }

    /* ------------------------------------------------------------ 弹窗 DOM */

    var overlay = null;
    var input = null;
    var listBox = null;
    var results = [];
    var activeIndex = 0;
    var openState = false;

    function buildDom() {
        overlay = document.createElement("div");
        overlay.className = "search-overlay";
        overlay.hidden = true;
        overlay.innerHTML =
            '<div class="search-panel" role="dialog" aria-label="搜索文档">' +
            '  <div class="search-box">' +
            '    <svg class="search-box-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
            '      <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" stroke-width="1.6"/>' +
            '      <path d="m12.8 12.8 4 4" stroke="currentColor" stroke-width="1.6"/>' +
            '    </svg>' +
            '    <input class="search-input" id="search-input" type="text" placeholder="搜索图表、配置项、指南与 API…" autocomplete="off" spellcheck="false">' +
            '    <button class="search-clear" type="button" aria-label="清空">×</button>' +
            '  </div>' +
            '  <div class="search-results" id="search-results"></div>' +
            '  <div class="search-foot"><span>↑↓ 选择</span><span>Enter 打开</span><span>Esc 关闭</span></div>' +
            '</div>';
        document.body.appendChild(overlay);

        input = overlay.querySelector(".search-input");
        listBox = overlay.querySelector(".search-results");

        input.addEventListener("input", function () { render(); });
        overlay.querySelector(".search-clear").addEventListener("click", function () {
            input.value = "";
            render();
            input.focus();
        });
        overlay.addEventListener("mousedown", function (e) {
            if (e.target === overlay) close();
        });
        listBox.addEventListener("click", function (e) {
            var row = e.target && e.target.closest ? e.target.closest(".search-item") : null;
            if (!row) return;
            var i = Number(row.getAttribute("data-index"));
            if (results[i]) openItem(results[i]);
        });
    }

    function hashFor(item) {
        var hash = "#/" + item.id;
        if (item.anchor) hash += "#" + item.anchor;
        return hash;
    }

    function openItem(item) {
        close();
        if (isGallery) {
            location.href = "./index.html" + hashFor(item);
        } else {
            location.hash = hashFor(item);
        }
    }

    function groupLabel(kind) { return kind || "其他"; }

    function render() {
        var q = input.value;
        var matched = search(q);
        activeIndex = 0;

        if (!matched.length) {
            listBox.innerHTML = '<div class="search-empty">没有找到匹配「' + escapeHtml(q) + '」的内容</div>';
            results = [];
            return;
        }

        // 按分组聚合，组内保持匹配排序；组标题只出现一次
        var groups = {};
        matched.forEach(function (item) {
            (groups[item.kind] = groups[item.kind] || []).push(item);
        });
        var kinds = GROUP_ORDER.filter(function (k) { return groups[k]; });
        Object.keys(groups).forEach(function (k) {
            if (kinds.indexOf(k) < 0) kinds.push(k);
        });

        results = [];
        var html = "";
        kinds.forEach(function (kind) {
            html += '<div class="search-group">' + escapeHtml(groupLabel(kind)) + "</div>";
            groups[kind].forEach(function (item) {
                var i = results.length;
                results.push(item);
                html +=
                    '<div class="search-item' + (i === activeIndex ? " is-active" : "") + '" data-index="' + i + '">' +
                    '  <div class="search-item-title">' + escapeHtml(item.title) + "</div>" +
                    '  <div class="search-item-hint">' + escapeHtml(item.hint || "") + "</div>" +
                    "</div>";
            });
        });
        listBox.innerHTML = html;
        scrollActiveIntoView();
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
        });
    }

    function moveActive(dir) {
        if (!results.length) return;
        activeIndex = (activeIndex + dir + results.length) % results.length;
        var rows = listBox.querySelectorAll(".search-item");
        rows.forEach(function (row, i) { row.classList.toggle("is-active", i === activeIndex); });
        scrollActiveIntoView();
    }

    function scrollActiveIntoView() {
        var row = listBox.querySelector(".search-item.is-active");
        if (row) row.scrollIntoView({ block: "nearest" });
    }

    function open() {
        if (!indexReady) {
            loadFiles().then(function () {
                buildEntries();
                indexReady = true;
                open();
            });
            return;
        }
        openState = true;
        overlay.hidden = false;
        document.body.classList.add("is-locked");
        input.value = "";
        render();
        setTimeout(function () { input.focus(); }, 30);
    }

    function close() {
        openState = false;
        overlay.hidden = true;
        document.body.classList.remove("is-locked");
    }

    function toggle() { openState ? close() : open(); }

    /* ------------------------------------------------------------ 事件绑定 */

    function ready(fn) {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
        else fn();
    }

    ready(function () {
        buildDom();

        var triggers = document.querySelectorAll(".header-search");
        triggers.forEach(function (btn) {
            btn.addEventListener("click", function (e) { e.preventDefault(); toggle(); });
        });

        document.addEventListener("keydown", function (e) {
            var mod = e.metaKey || e.ctrlKey;
            if (mod && (e.key === "k" || e.key === "K")) {
                e.preventDefault();
                toggle();
                return;
            }
            if (!openState) return;
            if (e.key === "Escape") { close(); }
            else if (e.key === "ArrowDown") { e.preventDefault(); moveActive(1); }
            else if (e.key === "ArrowUp") { e.preventDefault(); moveActive(-1); }
            else if (e.key === "Enter") { if (results[activeIndex]) openItem(results[activeIndex]); }
        });

        // 后台预取片段，加快首次打开
        loadFiles().then(function () {
            buildEntries();
            indexReady = true;
        });
    });
})();
