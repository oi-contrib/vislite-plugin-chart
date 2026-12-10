/**
 * 悬浮提示：自包含 DOM 实现，不依赖外部样式库。
 * 坐标为相对挂载容器的坐标，内部换算为视口坐标并做边界翻转。
 */

let sharedEl = null;
let styleInjected = false;

function injectStyle() {
    if (styleInjected || typeof document === "undefined") return;
    styleInjected = true;
    const style = document.createElement("style");
    style.setAttribute("data-vislite-chart-tooltip", "");
    style.textContent = [
        ".vc-tooltip{position:fixed;z-index:99999;pointer-events:none;border-radius:6px;padding:10px 12px;font:13px/1.6 sans-serif;box-shadow:0 2px 12px rgb(0 0 0 / 20%);border:1px solid transparent;transition:opacity .15s linear;white-space:nowrap;}",
        ".vc-tooltip[data-theme=light]{background:#fff;color:#334155;border-color:#e2e8f0;}",
        ".vc-tooltip[data-theme=dark]{background:#1e2530;color:#e2e8f0;border-color:#334155;}",
        ".vc-tooltip .vc-title{font-size:12px;font-weight:600;margin-bottom:4px;opacity:.85;}",
        ".vc-tooltip .vc-item{display:flex;align-items:center;gap:6px;}",
        ".vc-tooltip .vc-dot{width:9px;height:9px;border-radius:50%;display:inline-block;}",
        ".vc-tooltip .vc-label{padding-right:10px;}",
        ".vc-tooltip .vc-value{font-weight:700;margin-left:auto;}"
    ].join("");
    document.head.appendChild(style);
}

function resolveTheme(theme) {
    if (theme === "auto") {
        if (typeof window !== "undefined" && window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: dark)").matches) {
            return "dark";
        }
        return "light";
    }
    return theme === "dark" ? "dark" : "light";
}

function ensureEl(theme) {
    if (!sharedEl) {
        injectStyle();
        sharedEl = document.createElement("div");
        sharedEl.className = "vc-tooltip";
        sharedEl.style.display = "none";
        document.body.appendChild(sharedEl);
    }
    sharedEl.setAttribute("data-theme", resolveTheme(theme));
    return sharedEl;
}

export default class Tooltip {
    /**
     * @param {HTMLElement} container 图表挂载容器
     * @param {"light"|"dark"} [theme]
     */
    constructor(container, theme) {
        this.container = container;
        this.theme = resolveTheme(theme);
    }

    setTheme(theme) {
        this.theme = resolveTheme(theme);
    }

    /**
     * 显示提示。
     * @param {number} x 相对容器横坐标
     * @param {number} y 相对容器纵坐标
     * @param {string} [title]
     * @param {Array<{ label: string, value: string|number, color: string }>} items
     */
    show(x, y, title, items) {
        if (!this.container) return;
        const el = ensureEl(this.theme);
        const rect = this.container.getBoundingClientRect();
        let left = rect.left + x;
        let top = rect.top + y;

        const W = 200;
        const H = 120;
        const gap = 12;
        if (left + W > window.innerWidth) left = left - W - gap;
        if (top + H > window.innerHeight) top = top - H - gap;
        left += gap;
        top += gap;

        let html = "";
        if (title) html += `<div class="vc-title">${escapeHtml(title)}</div>`;
        for (const item of items || []) {
            html += `<div class="vc-item">` +
                `<span class="vc-dot" style="background:${item.color || "#999"}"></span>` +
                `<span class="vc-label">${escapeHtml(item.label)}</span>` +
                `<span class="vc-value">${escapeHtml(String(item.value))}</span>` +
                `</div>`;
        }
        el.innerHTML = html;
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
        el.style.display = "block";
    }

    hide() {
        if (sharedEl) sharedEl.style.display = "none";
    }
}

function escapeHtml(text) {
    return String(text == null ? "" : text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}
