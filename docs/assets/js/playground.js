/**
 * Playground 父页逻辑：
 * - 按 ?chart=<id> 载入共享示例，支持同一图表的多种形态示例切换；
 * - 「代码编辑 / 完整代码」页签切换；
 * - 运行：把源码 postMessage 给沙箱 iframe 执行，回报状态；
 * - 复制当前页签内容；主题由 theme.js 同步给沙箱帧。
 */
(function () {
    var examples = window.DOCS_EXAMPLES;
    if (!examples) return;

    var query = new URLSearchParams(location.search);
    var requested = query.get("chart");
    var requestedExample = Number(query.get("example"));
    var id = examples.items[requested] ? requested : examples.list[0];
    var ex = examples.items[id];
    var list = ex.examples && ex.examples.length ? ex.examples : [{ name: "示例", code: ex.code }];

    /* 兜底：把历史缓存/旧示例里指向 @vislite/chart 的相对路径说明符统一纠正为裸包名 */
    function normalizeImport(code) {
        return String(code || "").replace(/from\s*["'][^"']*@vislite\/chart["']/g, 'from "@vislite/chart"');
    }
    list.forEach(function (item) { item.code = normalizeImport(item.code); });

    var initialIndex = Number.isFinite(requestedExample) && requestedExample >= 0 && requestedExample < list.length
        ? requestedExample : 0;

    var codeInput = document.getElementById("pg-code");
    var fullPane = document.getElementById("pg-full");
    var pane = document.getElementById("pg-code-pane");
    var highlight = document.getElementById("pg-highlight");
    var sandbox = document.getElementById("pg-sandbox");
    var status = document.getElementById("pg-status");
    var statusText = document.getElementById("pg-status-text");
    var titleEl = document.getElementById("pg-title");
    var docLink = document.getElementById("pg-doc-link");
    var langLabel = document.querySelector(".pg-lang");

    var exampleIndex = 0;

    titleEl.textContent = ex.title;
    docLink.setAttribute("href", "./index.html#/" + ex.id);

    function escapeHtml(str) {
        return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
        });
    }

    function indent(text, spaces) {
        var pad = new Array(spaces + 1).join(" ");
        return String(text || "").split("\n").map(function (line) {
            return line ? pad + line : line;
        }).join("\n");
    }

    /* 把示例 JS 拆成 import 语句与其余脚本体 */
    function splitCode(code) {
        var imports = [];
        var importRe = /import\s*\{[^}]+\}\s*from\s*["'][^"']+["'];?/g;
        var body = String(code || "").replace(importRe, function (m) {
            imports.push(m);
            return "";
        }).replace(/^\n+|\n+$/g, "");
        return { imports: imports, body: body };
    }

    /* 生成可独立保存运行的单文件 HTML（挂载容器 + module 脚本） */
    function buildFullHtml(example) {
        var parts = splitCode(example.code);
        var scriptBody = parts.imports.join("\n") + (parts.body ? "\n\n" + parts.body : "");
        return [
            "<!DOCTYPE html>",
            '<html lang="zh-CN">',
            "<head>",
            '  <meta charset="UTF-8">',
            '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
            "  <title>" + escapeHtml(ex.title) + "</title>",
            "  <style>",
            "    html, body { margin: 0; height: 100%; }",
            "    #root { width: 100%; height: 100%; }",
            "  </style>",
            "</head>",
            "<body>",
            '  <div id="root"></div>',
            '  <script type="module">',
            indent(scriptBody, 4),
            "  </script>",
            "</body>",
            "</html>"
        ].join("\n");
    }

    /* 直接把纯文本写回 pre 并清掉着色缓存，避免上一轮生成的 span 被二次当文本解析 */
    function setBlockText(pre, text) {
        pre.textContent = text;
        pre.removeAttribute("data-code");
    }

    /* 交给 @oipage/shader 对面板内 pre[tag] 做语法着色（复用主题配色） */
    function paintPane() {
        if (window.paintDocsCode) window.paintDocsCode(pane);
        else if (window.Shader) window.Shader.shader(pane, {});
    }

    /* 编辑框原文同步到着色底层，并重绘着色与滚动位置 */
    function paintHighlight() {
        setBlockText(highlight, codeInput.value);
        paintPane();
        syncHighlightScroll();
    }

    function paintFull() {
        setBlockText(fullPane, buildFullHtml(list[exampleIndex]));
        paintPane();
    }

    function syncHighlightScroll() {
        highlight.scrollTop = codeInput.scrollTop;
        highlight.scrollLeft = codeInput.scrollLeft;
    }

    function applyExample(index) {
        exampleIndex = index;
        var code = list[index].code;
        codeInput.value = code;
        paintHighlight();
        paintFull();
    }

    applyExample(initialIndex);

    var tab = "edit";

    function setTab(name) {
        tab = name;
        document.querySelectorAll(".pg-tab").forEach(function (btn) {
            btn.classList.toggle("is-active", btn.dataset.tab === name);
        });
        codeInput.hidden = name !== "edit";
        highlight.hidden = name !== "edit";
        fullPane.hidden = name !== "full";
        if (langLabel) langLabel.textContent = name === "full" ? "HTML" : "JS";
        if (name === "full") paintFull();
        else paintHighlight();
    }

    document.querySelectorAll(".pg-tab").forEach(function (btn) {
        btn.addEventListener("click", function () { setTab(btn.dataset.tab); });
    });

    function currentCode() {
        return tab === "full" ? list[exampleIndex].code : codeInput.value;
    }

    function run() {
        var code = currentCode();
        status.classList.remove("is-error");
        statusText.textContent = "运行中…";
        sandbox.contentWindow.postMessage({ type: "pg-run", code: code }, "*");
    }

    document.getElementById("pg-run").addEventListener("click", run);

    codeInput.addEventListener("input", paintHighlight);
    codeInput.addEventListener("scroll", syncHighlightScroll);

    function currentText() {
        return tab === "edit" ? codeInput.value : buildFullHtml(list[exampleIndex]);
    }

    document.getElementById("pg-copy").addEventListener("click", function () {
        var text = currentText();
        var done = function () {
            statusText.textContent = "已复制";
            setTimeout(function () { statusText.textContent = "就绪"; }, 1200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, done);
        } else {
            done();
        }
    });

    window.addEventListener("message", function (event) {
        var data = event.data;
        if (!data || data.type !== "pg-result") return;
        if (data.ok) {
            status.classList.remove("is-error");
            statusText.textContent = data.message || "运行成功";
        } else {
            status.classList.add("is-error");
            statusText.textContent = data.message || "运行失败";
        }
    });

    sandbox.addEventListener("load", run);
})();
