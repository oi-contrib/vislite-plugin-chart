/**
 * 文档站主题：light / dark / 跟随系统（auto）。
 * 负责主题持久化、系统色跟随、代码着色重绘，并把解析后的主题同步给示例 iframe。
 */
(function () {
    var KEY = "chart-docs-theme";
    var mode = read();

    /* 代码着色配色（与 @oipage/shader 令牌对应） */
    var LIGHT = {
        text: "#24324a", annotation: "#7a8799", insign: "#5f6f86",
        key: "#0b5ed7", string: "#0b7a53", funName: "#155fc4", execName: "#0f766e",
        type: "#0e7490", tag: "#155fc4", node: "#155fc4", attrKey: "#9a5b00",
        attrValue: "#0b7a53", selector: "#155fc4", number: "#b45309", keyword: "#7135d6",
        command: "#155fc4", option: "#9a5b00", argument: "#0b7a53", variable: "#a21caf"
    };

    var DARK = {
        text: "#d7e1f0", annotation: "#72849c", insign: "#8b9bb4",
        key: "#79b8ff", string: "#7ee2b8", funName: "#79b8ff", execName: "#5eead4",
        type: "#67e8f9", tag: "#7dd3fc", node: "#7dd3fc", attrKey: "#fbbf24",
        attrValue: "#7ee2b8", selector: "#7dd3fc", number: "#fbbf24", keyword: "#c4b5fd",
        command: "#7dd3fc", option: "#fbbf24", argument: "#7ee2b8", variable: "#f0abfc"
    };

    function normalize(value) {
        return value === "light" || value === "dark" || value === "auto" ? value : "auto";
    }

    function read() {
        try {
            return normalize(localStorage.getItem(KEY));
        } catch (e) {
            return "auto";
        }
    }

    function systemDark() {
        try {
            return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
        } catch (e) {
            return false;
        }
    }

    function resolved(value) {
        value = normalize(value);
        return value === "dark" || (value === "auto" && systemDark()) ? "dark" : "light";
    }

    function paintCode(theme, scope) {
        scope = scope || document;
        var blocks = scope.querySelectorAll("pre[tag]");
        for (var i = 0; i < blocks.length; i++) {
            var block = blocks[i];
            if (!block.hasAttribute("data-code")) {
                block.setAttribute("data-code", block.textContent);
            } else {
                block.textContent = block.getAttribute("data-code");
            }
        }
        if (window.Shader) {
            window.Shader.shader(scope.querySelector("main") || scope.body || scope, {
                colors: theme === "dark" ? DARK : LIGHT
            });
        }
    }

    function paintButtons() {
        var buttons = document.querySelectorAll(".theme-switch button[data-theme]");
        for (var i = 0; i < buttons.length; i++) {
            var active = buttons[i].getAttribute("data-theme") === mode;
            if (active) buttons[i].setAttribute("active", "yes");
            else buttons[i].removeAttribute("active");
            buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
        }
    }

    function syncFrames() {
        var frames = document.querySelectorAll("iframe[data-chart-preview]");
        for (var i = 0; i < frames.length; i++) {
            var win = frames[i].contentWindow;
            if (!win) continue;
            win.__chartTheme = resolved(mode);
        }
    }

    function apply(value, save) {
        mode = normalize(value);
        if (save) {
            try { localStorage.setItem(KEY, mode); } catch (e) { }
        }
        var actual = resolved(mode);
        document.documentElement.setAttribute("data-theme", actual);
        document.documentElement.style.colorScheme = actual;
        paintButtons();
        paintCode(actual);
        syncFrames();
    }

    function bind() {
        var box = document.querySelector(".theme-switch");
        if (box) {
            box.addEventListener("click", function (event) {
                var button = event.target && event.target.closest ? event.target.closest("button[data-theme]") : null;
                if (!button) return;
                apply(button.getAttribute("data-theme"), true);
            });
        }
        paintButtons();
    }

    /* 提前写入根节点，避免初次渲染闪白 */
    apply(mode, false);

    if (window.matchMedia) {
        var media = window.matchMedia("(prefers-color-scheme: dark)");
        var onChange = function () {
            if (mode === "auto") apply(mode, false);
        };
        if (media.addEventListener) media.addEventListener("change", onChange);
        else if (media.addListener) media.addListener(onChange);
    }

    window.addEventListener("storage", function (event) {
        if (event.key === KEY) apply(event.newValue, false);
    });

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
    else bind();

    window.getDocsTheme = function () { return resolved(mode); };
    window.setDocsTheme = function (value) { apply(value, true); };
    /* 供 loader 在片段注入后，对指定容器重新执行代码着色 */
    window.paintDocsCode = function (scope) { paintCode(resolved(mode), scope || document); };
})();
