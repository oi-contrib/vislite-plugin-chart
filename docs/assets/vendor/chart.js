/*!
 * @vislite/chart v2.0.0
 * git+https://github.com/oi-contrib/vislite-plugin-chart.git
 */
(function (global, factory) {
    typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports, require('@vislite/canvas'), require('vislite'), require('@vislite/renderer3d')) :
    typeof define === 'function' && define.amd ? define(['exports', '@vislite/canvas', 'vislite', '@vislite/renderer3d'], factory) :
    (global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.Chart = {}, global.Canvas, global.VISLite, global.VISLiteRenderer3D));
})(this, (function (exports, Canvas, vislite, renderer3d) { 'use strict';

    /**
     * 直角坐标系元素：数值网格 + 左侧刻度 + 底部类目轴。
     * 属性：x, y, width, height, categories, ticks, lineColor, textColor
     */
    function registerCoordinate() {
        Canvas.defineElement("ui-coordinate", function (attr) {
            const painter = this.painter;
            const lineColor = attr.lineColor || "#d8dee8";
            const textColor = attr.textColor || "#8a94a6";
            const ticks = attr.ticks || [];
            const categories = attr.categories || [];
            const { x, y, width, height } = attr;

            painter.config({
                strokeStyle: lineColor,
                fillStyle: textColor,
                fontSize: 11,
                lineWidth: 1,
                textAlign: "center",
                textBaseline: "top"
            });

            // 数值网格与左侧刻度
            if (ticks.length > 1) {
                const splitH = height / (ticks.length - 1);
                painter.config({ textAlign: "right", textBaseline: "middle" });
                for (let i = 0; i < ticks.length; i++) {
                    const ty = y + height - splitH * i;
                    if (i !== 0) {
                        painter.beginPath().moveTo(x, ty).lineTo(x + width, ty).stroke();
                    }
                    painter.fillText(formatTick(ticks[i]), x - 8, ty);
                }
            }

            // 底部类目标签与刻度短线
            if (categories.length > 0) {
                const splitW = width / categories.length;
                painter.config({ textAlign: "center", textBaseline: "top" });
                for (let i = 0; i < categories.length; i++) {
                    const cx = x + splitW * (i + 0.5);
                    painter.fillText(String(categories[i]), cx, y + height + 8);
                    painter.beginPath().moveTo(x + splitW * i, y + height).lineTo(x + splitW * i, y + height + 5).stroke();
                }
            }

            // 主轴基线
            painter.config({ strokeStyle: lineColor });
            painter.beginPath().moveTo(x, y + height).lineTo(x + width, y + height).stroke();
        }, {
            x: { type: "number" },
            y: { type: "number" },
            width: { type: "number" },
            height: { type: "number" },
            categories: { default: [] },
            ticks: { default: [] },
            lineColor: { default: "#d8dee8" },
            textColor: { default: "#8a94a6" }
        });
    }

    function formatTick(v) {
        const num = Number(v);
        if (!isFinite(num)) return String(v);
        return Math.abs(num) >= 1000 ? num.toLocaleString("en-US") : String(Math.round(num * 100) / 100);
    }

    /**
     * 折线 / 多边形 / 面积元素注册。
     */
    function registerLine() {
        // 折线元素：points 为 [[x, y], ...]；描边样式由 config 提供。
        Canvas.defineElement("ui-line", function (attr) {
            const points = attr.line || [];
            if (points.length < 2) return;
            const painter = this.painter;
            painter.beginPath();
            painter.moveTo(points[0][0], points[0][1]);
            for (let i = 1; i < points.length; i++) {
                painter.lineTo(points[i][0], points[i][1]);
            }
            painter.stroke();
        }, { line: { default: [] } });

        // 通用闭合多边形元素：points 为 [[x, y], ...]，自动首尾闭合填充。
        Canvas.defineElement("ui-polygon", function (attr) {
            const points = attr.points || [];
            if (points.length < 3) return;
            const painter = this.painter;
            painter.beginPath();
            painter.moveTo(points[0][0], points[0][1]);
            for (let i = 1; i < points.length; i++) {
                painter.lineTo(points[i][0], points[i][1]);
            }
            painter.closePath();
            painter.fill();
        }, { points: { default: [] } });

        // 面积填充元素：闭合多边形，points 为 [[x, y], ...]（不含底边闭合点）。
        Canvas.defineElement("ui-area", function (attr) {
            const points = attr.points || [];
            if (points.length < 3) return;
            const painter = this.painter;
            const baseY = attr.baseY;
            painter.beginPath();
            painter.moveTo(points[0][0], points[0][1]);
            for (let i = 1; i < points.length; i++) {
                painter.lineTo(points[i][0], points[i][1]);
            }
            painter.lineTo(points[points.length - 1][0], baseY);
            painter.lineTo(points[0][0], baseY);
            painter.closePath();
            painter.fill();
        }, {
            points: { default: [] },
            baseY: { type: "number", default: 0 }
        });
    }

    /**
     * 饼图引导线标签元素。
     * 属性：cx, cy, deg, r, label, hidden, textColor
     */
    function registerPieLabel() {
        Canvas.defineElement("ui-pie-label", function (attr) {
            if (attr.hidden) return;
            const painter = this.painter;
            const textColor = attr.textColor || "#8a94a6";
            const llp = attr.r * 0.005;

            const p1 = vislite.rotate(attr.cx, attr.cy, attr.deg, attr.cx + attr.r, attr.cy);
            const p2 = vislite.rotate(attr.cx, attr.cy, attr.deg, attr.cx + attr.r + 15 * llp, attr.cy);
            const flag = p1[0] > attr.cx ? 1 : -1;

            painter.config({ lineWidth: 1.5 * llp, strokeStyle: textColor });
            painter.beginPath().moveTo(p1[0], p1[1]).lineTo(p2[0], p2[1]).lineTo(p2[0] + flag * 15 * llp, p2[1]).stroke();

            painter.config({
                fillStyle: textColor,
                textAlign: flag === 1 ? "left" : "right",
                fontSize: Math.max(10, attr.r * 0.08),
                fontWeight: 400,
                textBaseline: "middle"
            });
            painter.fillText(attr.label, p2[0] + flag * 20 * llp, p2[1]);
        }, {
            cx: { type: "number" },
            cy: { type: "number" },
            deg: { type: "number" },
            r: { type: "number" },
            label: { default: "" },
            hidden: { default: false },
            textColor: { default: "#8a94a6" }
        });
    }

    /**
     * 漏斗梯形段元素：上宽 topW、下宽 bottomW、高度 height，水平居中于 cx。
     */
    function registerFunnel() {
        Canvas.defineElement("ui-funnel-segment", function (attr) {
            const painter = this.painter;
            const { cx, y, topW, bottomW, height } = attr;
            painter.beginPath();
            painter.moveTo(cx - topW / 2, y);
            painter.lineTo(cx + topW / 2, y);
            painter.lineTo(cx + bottomW / 2, y + height);
            painter.lineTo(cx - bottomW / 2, y + height);
            painter.closePath();
            painter.fill();
        }, {
            cx: { type: "number", default: 0 },
            y: { type: "number", default: 0 },
            topW: { type: "number", default: 0 },
            bottomW: { type: "number", default: 0 },
            height: { type: "number", default: 0 }
        });
    }

    /**
     * 注册全部自定义图形元素。入口显式调用，保证注册代码进入打包产物。
     */
    function registerElements() {
        registerCoordinate();
        registerLine();
        registerPieLabel();
        registerFunnel();
    }

    /**
     * 轻量事件总线：on / off / emit。
     */
    class EventEmitter {
        constructor() {
            this._listeners = Object.create(null);
        }

        /**
         * 绑定事件。
         * @param {string} event 事件名：click / hover / legendselectchanged 等
         * @param {(payload: object) => void} cb
         * @returns {this}
         */
        on(event, cb) {
            if (typeof cb !== "function") return this;
            (this._listeners[event] || (this._listeners[event] = [])).push(cb);
            return this;
        }

        /**
         * 解绑事件；不传回调时解绑该事件全部监听。
         * @param {string} event
         * @param {(payload: object) => void} [cb]
         * @returns {this}
         */
        off(event, cb) {
            if (!this._listeners[event]) return this;
            if (!cb) {
                delete this._listeners[event];
                return this;
            }
            this._listeners[event] = this._listeners[event].filter((fn) => fn !== cb);
            return this;
        }

        /**
         * 触发事件。
         * @param {string} event
         * @param {object} payload
         * @returns {this}
         */
        emit(event, payload) {
            const handlers = this._listeners[event];
            if (!handlers) return this;
            for (const cb of handlers.slice()) {
                try {
                    cb(payload);
                } catch (err) {
                    console.error("[@vislite/chart] 事件回调执行异常：", err);
                }
            }
            return this;
        }
    }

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

    class Tooltip {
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

    /**
     * 配置合并：普通对象深合并，数组与基本类型直接覆盖。
     * @param {object} defaults 默认配置
     * @param {object} [option] 用户配置
     * @returns {object} 合并后的新对象
     */
    function mergeOption(defaults, option) {
        const out = Object.assign({}, defaults);
        if (!option || typeof option !== "object") return out;

        for (const key of Object.keys(option)) {
            const value = option[key];
            if (
                value && typeof value === "object" && !Array.isArray(value) &&
                out[key] && typeof out[key] === "object" && !Array.isArray(out[key])
            ) {
                out[key] = mergeOption(out[key], value);
            } else if (value !== undefined) {
                out[key] = value;
            }
        }
        return out;
    }

    /**
     * 数据归一化。
     * 支持两种入参形态：
     *  1. 单系列数值数组：`[120, 200, 150]`
     *  2. 多系列对象数组：`[{ name, value: number[], color? }]`
     *  3. 兼容饼/漏斗等单项格式：`[{ name, value: number }]`（value 为单值）
     *
     * @param {any} raw 原始 data
     * @param {any[]} [categories] 类目轴标签（xAxis.value）
     * @returns {{ categories: any[], single: boolean, series: Array<{ name: string, color: string|null, value: number[] }> }}
     */
    function normalizeData(raw, categories) {
        const list = Array.isArray(raw) ? raw : [];
        const empty = { categories: categories || [], single: false, series: [] };
        if (!list.length) return empty;

        // 形态 1：单系列数值数组
        if (typeof list[0] === "number") {
            return {
                categories: categories || [],
                single: true,
                series: [{ name: "系列1", color: null, value: list.map(Number) }]
            };
        }

        // 形态 2 / 3：对象数组
        const series = list.map((item, i) => {
            if (item && typeof item === "object") {
                const value = Array.isArray(item.value)
                    ? item.value.map(Number)
                    : [Number(item.value)];
                return {
                    name: item.name || ("系列" + (i + 1)),
                    color: item.color || null,
                    type: item.type || null,
                    value
                };
            }
            return { name: "系列" + (i + 1), color: null, value: [Number(item)] };
        });

        return { categories: categories || [], single: false, series };
    }

    /**
     * 收集所有数值，用于计算数值域。
     * @param {Array<{ value: number[] }>} series
     * @returns {number[]}
     */
    function collectValues(series) {
        const out = [];
        for (const s of series) {
            for (const v of s.value) {
                if (isFinite(v)) out.push(v);
            }
        }
        return out;
    }

    /**
     * 内置循环色板。
     */
    const DEFAULT_COLORS = [
        "#4c9be8",
        "#3fc1c9",
        "#f5a623",
        "#9b8cf2",
        "#5ac86b",
        "#ef6f6c"
    ];

    /**
     * 按数量循环取色；未传自定义色板时使用内置色板。
     * @param {number} count 颜色数量
     * @param {string[]} [custom] 自定义色板
     * @returns {string[]}
     */
    function loopColors(count, custom) {
        const palette = Array.isArray(custom) && custom.length ? custom : DEFAULT_COLORS;
        return Array.from({ length: Math.max(0, count) }, (_, i) => palette[i % palette.length]);
    }

    /**
     * 取单个系列颜色：优先系列自带色，其次按序号循环色板。
     * @param {number} index 系列序号
     * @param {string[]} palette 色板
     * @param {string} [own] 系列自带颜色
     */
    function seriesColor(index, palette, own) {
        return own || palette[index % palette.length];
    }

    /**
     * 解析颜色为 RGB 数组；无法解析返回 null。
     * @param {string} color
     * @returns {[number, number, number] | null}
     */
    function parseRgb(color) {
        const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color || "");
        if (m) {
            let hex = m[1];
            if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
            return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
        }
        const rgb = /^rgba?\(([^)]+)\)$/.exec(color || "");
        if (rgb) {
            const p = rgb[1].split(/[\s,]+/).filter(Boolean).map(Number);
            return [p[0], p[1], p[2]];
        }
        return null;
    }

    /**
     * 两色线性插值，返回 rgb() 字符串。
     * @param {string} c1 起始色
     * @param {string} c2 结束色
     * @param {number} t 0~1
     */
    function interpolateColor(c1, c2, t) {
        const a = parseRgb(c1) || [232, 241, 251];
        const b = parseRgb(c2) || [27, 116, 184];
        const k = Math.min(1, Math.max(0, t));
        const r = Math.round(a[0] + (b[0] - a[0]) * k);
        const g = Math.round(a[1] + (b[1] - a[1]) * k);
        const bl = Math.round(a[2] + (b[2] - a[2]) * k);
        return `rgb(${r}, ${g}, ${bl})`;
    }

    /**
     * 向白色方向提亮颜色；t 为混入白色的比例 0~1，0 不变、1 纯白。
     * 用于悬浮高亮：仅命中元素略微变亮，未命中元素保持原色。
     * @param {string} color
     * @param {number} [t=0.2]
     * @returns {string} rgb() 字符串；解析失败原样返回
     */
    function lightenColor(color, t = 0.2) {
        const rgb = parseRgb(color);
        if (!rgb) return color;
        const k = Math.min(1, Math.max(0, Number(t) || 0));
        const r = Math.round(rgb[0] + (255 - rgb[0]) * k);
        const g = Math.round(rgb[1] + (255 - rgb[1]) * k);
        const b = Math.round(rgb[2] + (255 - rgb[2]) * k);
        return `rgb(${r}, ${g}, ${b})`;
    }

    /**
     * 给颜色追加透明度；支持 #rgb / #rrggbb / rgb(a) 与命名色兜底。
     * @param {string} color
     * @param {number} alpha 0~1
     * @returns {string}
     */
    function withAlpha(color, alpha) {
        const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color || "");
        if (m) {
            let hex = m[1];
            if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
            const r = parseInt(hex.slice(0, 2), 16);
            const g = parseInt(hex.slice(2, 4), 16);
            const b = parseInt(hex.slice(4, 6), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
        const rgb = /^rgba?\(([^)]+)\)$/.exec(color || "");
        if (rgb) {
            const parts = rgb[1].split(/[\s,]+/).filter(Boolean);
            return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`;
        }
        return color;
    }

    /**
     * 2D 图表基类：统一配置合并、数据归一化、事件总线、悬浮提示、尺寸自适应与销毁。
     * 子类需提供 buildModel()，并在构造时调用 initCanvas(template)。
     */
    class ChartBase {
        /**
         * 图表专属默认配置，子类覆盖。
         */
        static defaultOption = {};

        constructor(option) {
            if (!option || !option.el) {
                throw new Error("@vislite/chart: option.el 必须是一个挂载容器 HTMLElement");
            }

            const BaseDefault = {
                el: null,
                data: [],
                colors: [],
                legend: { show: true, top: "auto", left: "auto", data: [] },
                tooltip: { show: true, formatter: null },
                title: { text: "", subtext: "", top: 0, left: 0, color: "" },
                animation: { show: false, duration: 500 },
                theme: "light",
                textStyle: {},
                backgroundColor: null,
                xAxis: { value: [] }
            };

            const ClsDefault = this.constructor.defaultOption || {};
            this.option = mergeOption(mergeOption(BaseDefault, ClsDefault), option);

            this.emitter = new EventEmitter();
            this.tooltip = new Tooltip(this.option.el, this.option.theme);
            this.canvas = null;
            this._resizeTimer = null;
            this._hidden = new Set();

            this._normalize();
        }

        /* ---------------------------------------------------------- 数据与配置 */

        _normalize() {
            const categories = (this.option.xAxis && this.option.xAxis.value) || [];
            this.dataset = normalizeData(this.option.data, categories);
            this.palette = loopColors(this.dataset.series.length || 1, this.option.colors);
        }

        /**
         * 取系列颜色：优先系列自带色，其次循环色板。
         * @param {number} seriesIndex
         * @param {string} [own]
         */
        colorOf(seriesIndex, own) {
            return seriesColor(seriesIndex, this.palette, own);
        }

        /* ---------------------------------------------------------- 图例 legend */

        /** 图例开关：option.legend.show !== false 时启用。 */
        legendEnabled() {
            return !this.option.legend || this.option.legend.show !== false;
        }

        /** 该系列是否被图例点击隐藏。 */
        isHidden(seriesIndex) {
            return this._hidden.has(seriesIndex);
        }

        /**
         * 生成图例模型（含横向布局坐标），随 buildModel 一起提交给画布。
         * 单系列不展示图例；隐藏项置灰。
         * @returns {Array<object>}
         */
        buildLegendModel() {
            if (!this.legendEnabled()) return [];
            const series = this.dataset.series || [];

            const W = this.canvas ? this.canvas.width : 0;
            const dark = this.option.theme === "dark";
            const textColor = dark ? "#c9d2e0" : "#333";
            const muted = dark ? "#6b7688" : "#9aa4b2";

            const fontSize = 11;
            const sw = 12, gap = 6, itemGap = 18, padX = 12;
            const y = 10;

            const items = series.map((s, si) => {
                const name = s.name || ("系列" + (si + 1));
                const color = this.colorOf(si, s.color);
                const hidden = this._hidden.has(si);
                return {
                    legend: true,
                    index: si,
                    name,
                    color,
                    hidden,
                    labelW: estimateTextWidth(name, fontSize),
                    textColor: hidden ? muted : textColor
                };
            });

            let totalW = padX;
            items.forEach((it, i) => {
                totalW += sw + gap + it.labelW + (i < items.length - 1 ? itemGap : 0);
            });
            const alignCenter = this.option.legend && this.option.legend.left === "center";
            let x = alignCenter && W > totalW ? (W - totalW) / 2 : padX;

            items.forEach((it) => {
                it.x = x;
                it.y = y;
                it.textX = x + sw + gap;
                // 整行命中热区（色标 + 文字），主画布透明，region 侧照常记录
                it.hotX = x - 4;
                it.hotY = y - 2;
                it.hotW = sw + gap + it.labelW + 8;
                it.hotH = 16;
                x += sw + gap + it.labelW + itemGap;
            });
            return items;
        }

        /**
         * 切换某系列的显隐状态，触发 legendselectchanged 并重绘。
         * @param {number} seriesIndex
         * @returns {this}
         */
        toggleLegend(seriesIndex) {
            if (this._hidden.has(seriesIndex)) {
                this._hidden.delete(seriesIndex);
            } else {
                this._hidden.add(seriesIndex);
            }
            const selected = {};
            (this.dataset.series || []).forEach((s, i) => {
                selected[s.name] = !this._hidden.has(i);
            });
            this.emitter.emit("legendselectchanged", {
                type: "legendselectchanged",
                seriesIndex,
                seriesName: (this.dataset.series[seriesIndex] || {}).name,
                selected
            });
            this.render();
            return this;
        }

        /**
         * 图例模板片段：色标（可命中点击）+ 名称。子类把它并入自身 template。
         * @returns {Array<object>}
         */
        legendTemplate() {
            return [
                {
                    // 视觉色标
                    for: (t) => t.data.legend,
                    name: "rect",
                    attr: {
                        type: "fill",
                        x: (t) => t.$value.x,
                        y: (t) => t.$value.y,
                        width: 12,
                        height: 12
                    },
                    config: {
                        fillStyle: (t) => t.$value.hidden ? "#b9c1cf" : t.$value.color
                    }
                },
                {
                    for: (t) => t.data.legend,
                    name: "text",
                    attr: {
                        type: "fill",
                        text: (t) => t.$value.name,
                        x: (t) => t.$value.textX,
                        y: (t) => t.$value.y + 6
                    },
                    config: {
                        fillStyle: (t) => t.$value.textColor,
                        fontSize: 11,
                        textAlign: "left",
                        textBaseline: "middle"
                    }
                },
                {
                    // 整行透明热区：置于最上层负责命中点击；主画布不可见，region 侧用编码色记录
                    for: (t) => t.data.legend,
                    name: "rect",
                    attr: {
                        type: "fill",
                        x: (t) => t.$value.hotX,
                        y: (t) => t.$value.hotY,
                        width: (t) => t.$value.hotW,
                        height: (t) => t.$value.hotH
                    },
                    config: { fillStyle: "rgba(0,0,0,0)" },
                    event: {
                        click: (ev) => this.toggleLegend(ev.$value.index)
                    }
                }
            ];
        }

        /** 子类实现：依据当前 option / dataset 计算画布数据模型。 */
        buildModel() {
            return {};
        }

        /** 子类可覆盖：补充事件载荷的 name / value / color。 */
        fillPayload(payload, /* event */) {
            return payload;
        }

        /**
         * 元素级事件钩子：挂到可命中模板项的 `event` 字段，
         * 由 canvas 模板引擎在命中时带上 $index / $value 回传。
         */
        _hitEvent() {
            return {
                mousemove: (event) => this.handleHover(event),
                click: (event) => this.handleClick(event)
            };
        }

        /* ---------------------------------------------------------- 画布初始化 */

        initCanvas(template) {
            // 仅显式开启 animation.show 时走补间动画；默认直出终态，避免 iframe / 嵌入环境
            // 下 rAF 被节流导致终态未提交而白屏。
            const duration = (this.option.animation && this.option.animation.show === true)
                ? (this.option.animation.duration || 500)
                : 0;

            this.canvas = new Canvas({
                el: this.option.el,
                time: duration,
                data: this.initialData(),
                lifecycle: {
                    resized: () => this.scheduleResize()
                },
                onError: (info) => { this._lastError = info; },
                template,
                event: {
                    mousemove: (event) => this.handleHover(event),
                    click: (event) => this.handleClick(event)
                }
            });
            return this.canvas;
        }

        /** 初始空数据模型，子类可覆盖。 */
        initialData() {
            return {};
        }

        /* ---------------------------------------------------------- 渲染 */

        render() {
            if (!this.canvas) return this;
            const model = this.buildModel() || {};
            model.legend = this.buildLegendModel();
            this.canvas.setData(model);
            return this;
        }

        scheduleResize() {
            if (this._resizeTimer) clearTimeout(this._resizeTimer);
            this._resizeTimer = setTimeout(() => this.render(), 50);
        }

        /* ---------------------------------------------------------- 事件处理 */

        resolvePayload(event, type) {
            const value = event.$value || {};
            const payload = {
                type,
                seriesIndex: Number.isInteger(value.seriesIndex) ? value.seriesIndex : 0,
                dataIndex: Number.isInteger(value.dataIndex) ? value.dataIndex : (Number.isInteger(event.$index) ? event.$index : -1),
                elementIndex: Number.isInteger(event.$index) ? event.$index : -1,
                name: value.name != null ? value.name : "",
                value: value.value != null ? value.value : null,
                color: value.color || "",
                origin: event
            };
            return this.fillPayload(payload, event) || payload;
        }

        handleHover(event) {
            // 图例项不参与悬浮提示与高亮
            if (event.$value && event.$value.legend) {
                this.tooltip.hide();
                return;
            }
            const hit = event.$value != null || Number.isInteger(event.$index);
            if (this.canvas) {
                this.canvas.setData({ hoverIndex: hit ? event.$index : -1 });
            }
            if (!this.option.tooltip || this.option.tooltip.show === false) {
                this.tooltip.hide();
                return;
            }
            const payload = this.resolvePayload(event, "hover");
            if (!hit || (payload.dataIndex < 0 && payload.value == null)) {
                this.tooltip.hide();
                this.emitter.emit("hover", { type: "hover", dataIndex: -1 });
                return;
            }
            this.fillTooltip(event, payload);
            this.emitter.emit("hover", payload);
        }

        handleClick(event) {
            if (event.$value && event.$value.legend) return;
            const payload = this.resolvePayload(event, "click");
            if (payload.dataIndex < 0 && payload.value == null) return;
            this.emitter.emit("click", payload);
        }

        fillTooltip(event, payload) {
            const formatter = this.option.tooltip && this.option.tooltip.formatter;
            let label = payload.name;
            let value = payload.value;
            if (typeof formatter === "function") {
                const custom = formatter(payload);
                if (typeof custom === "string") {
                    this.tooltip.show(event.x, event.y, "", [{ label: "", value: custom, color: payload.color }]);
                    return;
                }
                if (custom) {
                    label = custom.label != null ? custom.label : label;
                    value = custom.value != null ? custom.value : value;
                }
            }
            this.tooltip.show(event.x, event.y, label, [{ label: "", value, color: payload.color }]);
        }

        /* ---------------------------------------------------------- 公开方法 */

        /**
         * 替换数据并以动画重绘。
         * @param {Array} data
         * @returns {this}
         */
        setData(data) {
            if (data !== undefined) this.option.data = data;
            this._normalize();
            this.render();
            return this;
        }

        /**
         * 局部合并配置并刷新。
         * @param {object} partial
         * @returns {this}
         */
        setOption(partial) {
            this.option = mergeOption(this.option, partial || {});
            this.tooltip.setTheme(this.option.theme);
            this._normalize();
            this.render();
            return this;
        }

        /** 手动重排（容器尺寸变化后）。 */
        resize() {
            this.render();
            return this;
        }

        /**
         * 绑定事件。
         * @param {"click"|"hover"|"legendselectchanged"} event
         * @param {(payload: object) => void} cb
         */
        on(event, cb) {
            this.emitter.on(event, cb);
            return this;
        }

        /**
         * 解绑事件。
         * @param {string} event
         * @param {(payload: object) => void} [cb]
         */
        off(event, cb) {
            this.emitter.off(event, cb);
            return this;
        }

        /** 当前配置的浅拷贝。 */
        getOption() {
            return JSON.parse(JSON.stringify(this.option));
        }

        /** 当前原始数据。 */
        getData() {
            return this.option.data;
        }

        /** 销毁实例：解绑事件、移除画布与提示。 */
        destroy() {
            if (this._resizeTimer) clearTimeout(this._resizeTimer);
            this.tooltip.hide();
            if (this.canvas) {
                this.canvas.destroy();
                this.canvas = null;
            }
            this.emitter.off();
            return this;
        }
    }

    /**
     * 估算文字宽度：全角字符按字号计，半角按 0.58 字号计。
     * @param {string} text
     * @param {number} fontSize
     * @returns {number}
     */
    function estimateTextWidth(text, fontSize) {
        let w = 0;
        for (const ch of String(text)) {
            w += /[\u4e00-\u9fff\uff00-\uffef]/.test(ch) ? fontSize : fontSize * 0.58;
        }
        return Math.ceil(w);
    }

    /**
     * 由数值列表计算最小/最大值，含 0 兜底与单点兜底。
     * @param {number[]} values
     * @returns {{ min: number, max: number }}
     */
    function calcDomain(values) {
        let max = -Infinity;
        let min = Infinity;
        for (const v of values) {
            if (!isFinite(v)) continue;
            if (v > max) max = v;
            if (v < min) min = v;
        }
        if (!isFinite(max)) { max = 1; min = 0; }
        if (max === min) {
            max = max > 0 ? max * 1.1 : 1;
            min = min < 0 ? min * 1.1 : 0;
        }
        return { min, max };
    }

    /**
     * 生成均匀刻度值（包装 vislite ruler）。
     * @param {number} max
     * @param {number} min
     * @param {number} [count]
     * @returns {number[]}
     */
    function niceTicks(max, min, count = 4) {
        return vislite.ruler(max, min, count, {
            min: min > 0 ? 0 : undefined,
            max: max < 0 ? 0 : undefined
        });
    }

    /**
     * 计算与刻度网格严格对齐的数值域。
     * 网格坐标按 ticks 首尾均分，图形映射必须使用同一套 min/max，否则柱高/点位会与刻度线错位。
     * @param {number[]} values
     * @param {number} [count] 刻度大致数量
     * @param {{ zeroBase?: boolean }} [opt] zeroBase 为 true 时下限锚定 0（柱状/条形图惯例）
     * @returns {{ min: number, max: number, span: number, ticks: number[] }}
     */
    function calcAxisDomain(values, count = 4, opt = {}) {
        const zeroBase = !!opt.zeroBase;
        const raw = calcDomain(values);
        let ticks;
        if (zeroBase && raw.min > 0) {
            ticks = niceTicks(raw.max, 0, count);
            if (ticks.length && ticks[0] > 0) ticks = [0, ...ticks];
        } else {
            ticks = niceTicks(raw.max, raw.min, count);
        }
        if (!ticks.length) ticks = [raw.min, raw.max];
        const min = zeroBase && raw.min > 0 ? 0 : ticks[0];
        const max = ticks[ticks.length - 1];
        const span = (max - min) || 1;
        return { min, max, span, ticks };
    }

    /**
     * Bar 柱状图：分组并排 / 横向条形 / 圆角预留。
     * 配置：stack（堆叠分组名，预留）、horizontal、barWidth、radius（预留）。
     */
    class Bar extends ChartBase {
        static defaultOption = {
            stack: "",
            horizontal: false,
            radius: 0,
            barWidth: 0.6,
            percent: false
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { rects: [], ticks: [], categories: [], coordinate: {}, hoverIndex: -1 };
        }

        template() {
            const tpl = [
                {
                    name: "ui-coordinate",
                    attr: {
                        x: (t) => t.data.coordinate.x,
                        y: (t) => t.data.coordinate.y,
                        width: (t) => t.data.coordinate.width,
                        height: (t) => t.data.coordinate.height,
                        categories: (t) => t.data.categories,
                        ticks: (t) => t.data.ticks
                    }
                },
                {
                    for: (t) => t.data.rects,
                    name: "rect",
                    attr: {
                        type: "fill",
                        x: (t) => t.$value.x,
                        y: (t) => t.$value.y,
                        width: (t) => t.$value.width,
                        height: (t) => t.$value.height
                    },
                    config: {
                        fillStyle: (t) => t.$value.color,
                        shadowBlur: (t) => t.data.hoverIndex !== t.$index ? 0 : 10
                    },
                    event: this._hitEvent()
                }
            ];
            tpl.push(...this.legendTemplate());
            return tpl;
        }

        buildModel() {
            const { categories, series } = this.dataset;
            const W = this.canvas.width;
            const H = this.canvas.height;
            const grid = { left: 56, right: 24, top: 30, bottom: 36 };
            const plotW = W - grid.left - grid.right;
            const plotH = H - grid.top - grid.bottom;
            const catCount = categories.length || (series[0] ? series[0].value.length : 0);

            const { min, span, ticks } = calcAxisDomain(collectValues(series), 4, { zeroBase: true });
            const horizontal = !!this.option.horizontal;
            const barWidthRatio = this.option.barWidth || 0.6;
            const slotW = plotW / catCount;
            const groupW = slotW * barWidthRatio;
            const barW = groupW / series.length;

            const rects = [];
            series.forEach((s, si) => {
                if (this.isHidden(si)) return;
                const color = this.colorOf(si, s.color);
                s.value.forEach((v, ci) => {
                    if (!isFinite(v)) return;
                    let x, y, width, height;
                    if (!horizontal) {
                        const h = plotH * (v - min) / span;
                        x = grid.left + slotW * ci + (slotW - groupW) / 2 + barW * si;
                        y = grid.top + plotH - h;
                        width = barW;
                        height = h;
                    } else {
                        const w = plotW * (v - min) / span;
                        const slotH = plotH / catCount;
                        const groupH = slotH * barWidthRatio;
                        const barH = groupH / series.length;
                        x = grid.left;
                        y = grid.top + slotH * ci + (slotH - groupH) / 2 + barH * si;
                        width = w;
                        height = barH;
                    }
                    rects.push({
                        x, y, width, height,
                        value: v, color,
                        name: categories[ci] != null ? categories[ci] : s.name,
                        seriesName: s.name,
                        seriesIndex: si, dataIndex: ci
                    });
                });
            });

            return {
                rects, ticks, categories,
                coordinate: { x: grid.left, y: grid.top, width: plotW, height: plotH }
            };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.seriesName ? `${v.name} · ${v.seriesName}` : v.name;
            return payload;
        }
    }

    /**
     * Line 折线图：平滑 / 阶梯 / 面积填充 / 拐点。
     * 配置：smooth、step、area、showPoint、lineWidth、symbolSize。
     */
    class Line extends ChartBase {
        static defaultOption = {
            smooth: false,
            step: false,
            area: false,
            showPoint: true,
            lineWidth: 2,
            symbolSize: 4
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { lines: [], points: [], ticks: [], categories: [], coordinate: {}, hoverIndex: -1 };
        }

        template() {
            const tpl = [
                {
                    name: "ui-coordinate",
                    attr: {
                        x: (t) => t.data.coordinate.x,
                        y: (t) => t.data.coordinate.y,
                        width: (t) => t.data.coordinate.width,
                        height: (t) => t.data.coordinate.height,
                        categories: (t) => t.data.categories,
                        ticks: (t) => t.data.ticks
                    }
                },
                {
                    for: (t) => t.data.lines,
                    name: "ui-area",
                    if: (t) => t.$value.area,
                    attr: {
                        points: (t) => t.$value.points,
                        baseY: (t) => t.$value.baseY
                    },
                    config: {
                        fillStyle: (t) => withAlpha(t.$value.color, 0.15)
                    }
                },
                {
                    for: (t) => t.data.lines,
                    name: "ui-line",
                    attr: { line: (t) => t.$value.points },
                    config: {
                        strokeStyle: (t) => t.$value.color,
                        lineWidth: (t) => t.$value.lineWidth
                    }
                }
            ];

            if (this.option.showPoint) {
                tpl.push({
                    for: (t) => t.data.points,
                    name: "circle",
                    attr: {
                        type: "full",
                        cx: (t) => t.$value.x,
                        cy: (t) => t.$value.y,
                        radius: (t) => t.$value.radius
                    },
                    config: {
                        fillStyle: (t) => t.data.hoverIndex === t.$index ? t.$value.color : "#ffffff",
                        strokeStyle: (t) => t.$value.color,
                        shadowBlur: (t) => t.data.hoverIndex !== t.$index ? 0 : 10
                    },
                    event: this._hitEvent()
                });
            }
            tpl.push(...this.legendTemplate());
            return tpl;
        }

        buildModel() {
            const { categories, series } = this.dataset;
            const W = this.canvas.width;
            const H = this.canvas.height;
            const grid = { left: 56, right: 24, top: 30, bottom: 36 };
            const plotW = W - grid.left - grid.right;
            const plotH = H - grid.top - grid.bottom;
            const catCount = categories.length || (series[0] ? series[0].value.length : 0);

            const { min, span, ticks } = calcAxisDomain(collectValues(series), 4);
            const slotW = plotW / catCount;
            const xAt = (ci) => grid.left + slotW * (ci + 0.5);
            const yAt = (v) => grid.top + plotH - plotH * (v - min) / span;
            const baseY = grid.top + plotH;

            const lines = [];
            const points = [];
            const radius = this.option.symbolSize || 4;

            series.forEach((s, si) => {
                if (this.isHidden(si)) return;
                const color = this.colorOf(si, s.color);
                const raw = s.value.map((v, ci) => [xAt(ci), yAt(isFinite(v) ? v : min)]);
                let drawPts = raw;

                if (this.option.step) {
                    drawPts = toStep(raw);
                } else if (this.option.smooth && raw.length >= 2) {
                    drawPts = toSmooth(raw);
                }

                lines.push({
                    points: drawPts,
                    color,
                    lineWidth: this.option.lineWidth || 2,
                    area: !!this.option.area,
                    baseY
                });

                s.value.forEach((v, ci) => {
                    if (!isFinite(v)) return;
                    points.push({
                        x: raw[ci][0], y: raw[ci][1], radius,
                        value: v, color,
                        name: categories[ci] != null ? categories[ci] : s.name,
                        seriesName: s.name,
                        seriesIndex: si, dataIndex: ci
                    });
                });
            });

            return {
                lines, points, ticks, categories,
                coordinate: { x: grid.left, y: grid.top, width: plotW, height: plotH }
            };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.seriesName ? `${v.name} · ${v.seriesName}` : v.name;
            return payload;
        }
    }

    function toStep(raw) {
        const out = [raw[0]];
        for (let i = 1; i < raw.length; i++) {
            out.push([raw[i][0], raw[i - 1][1]]);
            out.push([raw[i][0], raw[i][1]]);
        }
        return out;
    }

    function toSmooth(raw) {
        const cardinal = new vislite.Cardinal().setP(raw);
        const first = raw[0][0];
        const last = raw[raw.length - 1][0];
        const out = [];
        for (let x = first; x <= last; x += Math.max(2, (last - first) / 40)) {
            out.push([x, cardinal.use(x)]);
        }
        out.push([last, raw[raw.length - 1][1]]);
        return out;
    }

    /**
     * Scatter 散点 / 气泡图：第三维可映射半径（bubble）。
     * 配置：bubble（气泡模式，值映射半径）、symbolSize（固定半径，默认 5）、minRadius、maxRadius。
     */
    class Scatter extends ChartBase {
        static defaultOption = {
            bubble: false,
            symbolSize: 5,
            minRadius: 4,
            maxRadius: 18
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { points: [], ticks: [], categories: [], coordinate: {}, hoverIndex: -1 };
        }

        template() {
            const tpl = [
                {
                    name: "ui-coordinate",
                    attr: {
                        x: (t) => t.data.coordinate.x,
                        y: (t) => t.data.coordinate.y,
                        width: (t) => t.data.coordinate.width,
                        height: (t) => t.data.coordinate.height,
                        categories: (t) => t.data.categories,
                        ticks: (t) => t.data.ticks
                    }
                },
                {
                    for: (t) => t.data.points,
                    name: "circle",
                    attr: {
                        type: "full",
                        cx: (t) => t.$value.x,
                        cy: (t) => t.$value.y,
                        radius: (t) => t.$value.radius
                    },
                    config: {
                        fillStyle: (t) => t.$value.color,
                        shadowBlur: (t) => t.data.hoverIndex !== t.$index ? 0 : 10
                    },
                    event: this._hitEvent()
                }
            ];
            tpl.push(...this.legendTemplate());
            return tpl;
        }

        buildModel() {
            const { categories, series } = this.dataset;
            const W = this.canvas.width;
            const H = this.canvas.height;
            const grid = { left: 56, right: 24, top: 30, bottom: 36 };
            const plotW = W - grid.left - grid.right;
            const plotH = H - grid.top - grid.bottom;
            const catCount = categories.length || (series[0] ? series[0].value.length : 0);

            const { min, span, ticks } = calcAxisDomain(collectValues(series), 4);
            const slotW = plotW / catCount;
            const xAt = (ci) => grid.left + slotW * (ci + 0.5);
            const yAt = (v) => grid.top + plotH - plotH * (v - min) / span;

            const fixedR = this.option.symbolSize || 5;
            const minR = this.option.minRadius || 4;
            const maxR = this.option.maxRadius || 18;

            const points = [];
            series.forEach((s, si) => {
                if (this.isHidden(si)) return;
                const color = this.colorOf(si, s.color);
                s.value.forEach((v, ci) => {
                    if (!isFinite(v)) return;
                    const radius = this.option.bubble
                        ? minR + (maxR - minR) * (v - min) / span
                        : fixedR;
                    points.push({
                        x: xAt(ci), y: yAt(v), radius,
                        value: v, color,
                        name: categories[ci] != null ? categories[ci] : s.name,
                        seriesName: s.name,
                        seriesIndex: si, dataIndex: ci
                    });
                });
            });

            return {
                points, ticks, categories,
                coordinate: { x: grid.left, y: grid.top, width: plotW, height: plotH }
            };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.seriesName ? `${v.name} · ${v.seriesName}` : v.name;
            return payload;
        }
    }

    /**
     * Combo 柱线组合：系列可分别声明 type 为 "bar" 或 "line"。
     * 数据项：{ name, value: number[], color?, type?: "bar"|"line" }；
     * 未声明类型时取 option.defaultType（默认 "bar"）。双轴预留。
     */
    class Combo extends ChartBase {
        static defaultOption = {
            defaultType: "bar",
            lineWidth: 2,
            symbolSize: 4,
            barWidth: 0.6
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { rects: [], lines: [], points: [], ticks: [], categories: [], coordinate: {}, hoverIndex: -1 };
        }

        template() {
            const tpl = [
                {
                    name: "ui-coordinate",
                    attr: {
                        x: (t) => t.data.coordinate.x,
                        y: (t) => t.data.coordinate.y,
                        width: (t) => t.data.coordinate.width,
                        height: (t) => t.data.coordinate.height,
                        categories: (t) => t.data.categories,
                        ticks: (t) => t.data.ticks
                    }
                },
                {
                    for: (t) => t.data.rects,
                    name: "rect",
                    attr: {
                        type: "fill",
                        x: (t) => t.$value.x,
                        y: (t) => t.$value.y,
                        width: (t) => t.$value.width,
                        height: (t) => t.$value.height
                    },
                    config: {
                        fillStyle: (t) => t.$value.color,
                        shadowBlur: (t) => t.data.hoverIndex !== t.$index ? 0 : 10
                    },
                    event: this._hitEvent()
                },
                {
                    for: (t) => t.data.lines,
                    name: "ui-line",
                    attr: { line: (t) => t.$value.points },
                    config: {
                        strokeStyle: (t) => t.$value.color,
                        lineWidth: (t) => t.$value.lineWidth
                    }
                },
                {
                    for: (t) => t.data.points,
                    name: "circle",
                    attr: {
                        type: "full",
                        cx: (t) => t.$value.x,
                        cy: (t) => t.$value.y,
                        radius: (t) => t.$value.radius
                    },
                    config: {
                        fillStyle: (t) => t.data.hoverIndex === t.$index ? t.$value.color : "#ffffff",
                        strokeStyle: (t) => t.$value.color
                    },
                    event: this._hitEvent()
                }
            ];
            tpl.push(...this.legendTemplate());
            return tpl;
        }

        buildModel() {
            const { categories, series } = this.dataset;
            const W = this.canvas.width;
            const H = this.canvas.height;
            const grid = { left: 56, right: 24, top: 30, bottom: 36 };
            const plotW = W - grid.left - grid.right;
            const plotH = H - grid.top - grid.bottom;
            const catCount = categories.length || (series[0] ? series[0].value.length : 0);

            const { min, span, ticks } = calcAxisDomain(collectValues(series), 4);
            const slotW = plotW / catCount;
            const xAt = (ci) => grid.left + slotW * (ci + 0.5);
            const yAt = (v) => grid.top + plotH - plotH * (v - min) / span;

            // 柱系列数量，用于柱宽分组
            const barSeries = series.map((s) => (s.type || this.option.defaultType) === "bar");
            const barCount = Math.max(1, barSeries.filter(Boolean).length);
            const groupW = slotW * (this.option.barWidth || 0.6);
            const barW = groupW / barCount;
            let barCursor = 0;

            const rects = [];
            const lines = [];
            const points = [];

            series.forEach((s, si) => {
                if (this.isHidden(si)) return;
                const color = this.colorOf(si, s.color);
                const type = s.type || this.option.defaultType;

                if (type === "line") {
                    const pts = s.value.map((v, ci) => [xAt(ci), yAt(isFinite(v) ? v : min)]);
                    lines.push({ points: pts, color, lineWidth: this.option.lineWidth || 2 });
                    s.value.forEach((v, ci) => {
                        if (!isFinite(v)) return;
                        points.push({
                            x: pts[ci][0], y: pts[ci][1], radius: this.option.symbolSize || 4,
                            value: v, color,
                            name: categories[ci] != null ? categories[ci] : s.name,
                            seriesName: s.name, seriesIndex: si, dataIndex: ci
                        });
                    });
                } else {
                    const offset = barCursor * barW;
                    barCursor += 1;
                    s.value.forEach((v, ci) => {
                        if (!isFinite(v)) return;
                        const h = plotH * (v - min) / span;
                        rects.push({
                            x: grid.left + slotW * ci + (slotW - groupW) / 2 + offset,
                            y: grid.top + plotH - h,
                            width: barW, height: h,
                            value: v, color,
                            name: categories[ci] != null ? categories[ci] : s.name,
                            seriesName: s.name, seriesIndex: si, dataIndex: ci
                        });
                    });
                }
            });

            return {
                rects, lines, points, ticks, categories,
                coordinate: { x: grid.left, y: grid.top, width: plotW, height: plotH }
            };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.seriesName ? `${v.name} · ${v.seriesName}` : v.name;
            return payload;
        }
    }

    /**
     * Heatmap 热力矩阵：二维矩阵按色阶着色。
     * 数据：`number[][]`；列类目取 xAxis.value，行类目取 yAxis.value。
     * 配置：colors（色阶两端 [from, to]）、gap（格间隙 px）。
     */
    class Heatmap extends ChartBase {
        static defaultOption = {
            colors: ["#e8f1fb", "#1b74b8"],
            gap: 2
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { cells: [], colLabels: [], rowLabels: [], coordinate: {}, hoverIndex: -1 };
        }

        template() {
            return [
                {
                    for: (t) => t.data.cells,
                    name: "rect",
                    attr: {
                        type: "fill",
                        x: (t) => t.$value.x,
                        y: (t) => t.$value.y,
                        width: (t) => t.$value.width,
                        height: (t) => t.$value.height
                    },
                    config: {
                        fillStyle: (t) => t.$value.color,
                        shadowBlur: (t) => t.data.hoverIndex !== t.$index ? 0 : 10
                    },
                    event: this._hitEvent()
                },
                {
                    for: (t) => t.data.colLabels,
                    name: "text",
                    attr: {
                        type: "fill",
                        text: (t) => t.$value.text,
                        x: (t) => t.$value.x,
                        y: (t) => t.$value.y
                    },
                    config: { fillStyle: "#8a94a6", fontSize: 11, textAlign: "center", textBaseline: "top" }
                },
                {
                    for: (t) => t.data.rowLabels,
                    name: "text",
                    attr: {
                        type: "fill",
                        text: (t) => t.$value.text,
                        x: (t) => t.$value.x,
                        y: (t) => t.$value.y
                    },
                    config: { fillStyle: "#8a94a6", fontSize: 11, textAlign: "right", textBaseline: "middle" }
                }
            ];
        }

        buildModel() {
            const matrix = this.option.data;
            const rows = Array.isArray(matrix) ? matrix : [];
            const colCats = (this.option.xAxis && this.option.xAxis.value) || [];
            const rowCats = (this.option.yAxis && this.option.yAxis.value) || [];

            const W = this.canvas.width;
            const H = this.canvas.height;
            const grid = { left: 60, right: 20, top: 24, bottom: 30 };
            const plotW = W - grid.left - grid.right;
            const plotH = H - grid.top - grid.bottom;

            const rowCount = rows.length;
            const colCount = rows.reduce((n, r) => Math.max(n, Array.isArray(r) ? r.length : 0), 0);
            const values = rows.flat().filter(isFinite);
            const { min, max } = calcDomain(values);
            const span = max - min || 1;
            const gap = this.option.gap || 2;
            const cellW = plotW / Math.max(1, colCount);
            const cellH = plotH / Math.max(1, rowCount);
            const [from, to] = this.option.colors;

            const cells = [];
            const colLabels = [];
            const rowLabels = [];

            rows.forEach((row, ri) => {
                (row || []).forEach((v, ci) => {
                    if (!isFinite(v)) return;
                    const t = (v - min) / span;
                    cells.push({
                        x: grid.left + ci * cellW + gap / 2,
                        y: grid.top + ri * cellH + gap / 2,
                        width: cellW - gap,
                        height: cellH - gap,
                        value: v,
                        color: interpolateColor(from, to, t),
                        rowIndex: ri, colIndex: ci,
                        name: `${rowCats[ri] || ri} · ${colCats[ci] || ci}`,
                        seriesIndex: 0, dataIndex: cells.length
                    });
                });
            });

            for (let ci = 0; ci < colCount; ci++) {
                colLabels.push({
                    text: String(colCats[ci] != null ? colCats[ci] : ci),
                    x: grid.left + cellW * (ci + 0.5),
                    y: grid.top + plotH + 8
                });
            }
            for (let ri = 0; ri < rowCount; ri++) {
                rowLabels.push({
                    text: String(rowCats[ri] != null ? rowCats[ri] : ri),
                    x: grid.left - 8,
                    y: grid.top + cellH * (ri + 0.5)
                });
            }

            return {
                cells, colLabels, rowLabels,
                coordinate: { x: grid.left, y: grid.top, width: plotW, height: plotH }
            };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.name;
            return payload;
        }
    }

    /**
     * Pie 饼图：环形 / 玫瑰 / 引导线标签。
     * 数据：`[{ name, value: number, color? }]`。
     * 配置：isRing、rose、beginDeg、deg、label（是否显示引导标签）。
     */
    class Pie extends ChartBase {
        static defaultOption = {
            isRing: false,
            rose: false,
            beginDeg: -0.5 * Math.PI,
            deg: 2 * Math.PI,
            label: true
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { arcs: [], hoverIndex: -1 };
        }

        template() {
            return [
                {
                    for: (t) => t.data.arcs,
                    name: "arc",
                    attr: {
                        type: "fill",
                        cx: (t) => t.$value.cx,
                        cy: (t) => t.$value.cy,
                        r1: (t) => t.$value.r1,
                        r2: (t) => t.$value.r2,
                        beginDeg: (t) => t.$value.beginDeg,
                        deg: (t) => t.$value.deg
                    },
                    config: {
                        fillStyle: (t) => t.$value.color,
                        shadowBlur: (t) => t.data.hoverIndex !== t.$index ? 0 : 10
                    },
                    event: this._hitEvent(),
                    children: [{
                        name: "ui-pie-label",
                        attr: {
                            hidden: (t) => !t.$parent.$value.showLabel,
                            cx: (t) => t.$parent.$value.cx,
                            cy: (t) => t.$parent.$value.cy,
                            deg: (t) => t.$parent.$value.deg * 0.5 + t.$parent.$value.beginDeg,
                            r: (t) => t.$parent.$value.r2,
                            label: (t) => t.$parent.$value.label
                        }
                    }]
                }
            ];
        }

        buildModel() {
            const items = this.dataset.series.map((s, i) => ({
                name: s.name,
                value: Number(s.value[0]) || 0,
                color: this.colorOf(i, s.color)
            }));

            const W = this.canvas.width;
            const H = this.canvas.height;
            const cx = W * 0.5;
            const cy = H * 0.5;
            const baseR = Math.min(W * 0.8, H) * 0.4;
            const total = items.reduce((sum, it) => sum + it.value, 0);
            const { max } = calcDomain(items.map((it) => it.value));

            let preDeg = this.option.beginDeg;
            const arcs = items.map((it, i) => {
                const ratio = total !== 0 ? it.value / total : 0;
                const deg = ratio * this.option.deg;
                const roseR = this.option.rose && max > 0
                    ? baseR * (0.55 + 0.45 * it.value / max)
                    : baseR;
                const r1 = this.option.isRing ? roseR * 0.55 : 0;
                const arc = {
                    cx, cy,
                    beginDeg: preDeg,
                    deg,
                    r1, r2: roseR,
                    color: it.color,
                    label: it.name,
                    value: it.value,
                    name: it.name,
                    showLabel: this.option.label && deg > 0.02,
                    seriesIndex: 0, dataIndex: i
                };
                preDeg += deg;
                return arc;
            });

            return { arcs };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.name;
            return payload;
        }
    }

    /**
     * Funnel 漏斗图：按值排序堆叠梯形。
     * 数据：`[{ name, value: number, color? }]`。
     * 配置：sort（默认降序）、gap、label（段内标签）。
     */
    class Funnel extends ChartBase {
        static defaultOption = {
            sort: true,
            gap: 4,
            label: true
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { segments: [], labels: [], hoverIndex: -1 };
        }

        template() {
            const tpl = [
                {
                    for: (t) => t.data.segments,
                    name: "ui-funnel-segment",
                    attr: {
                        cx: (t) => t.$value.cx,
                        y: (t) => t.$value.y,
                        topW: (t) => t.$value.topW,
                        bottomW: (t) => t.$value.bottomW,
                        height: (t) => t.$value.height
                    },
                    config: {
                        fillStyle: (t) => t.$value.color,
                        shadowBlur: (t) => t.data.hoverIndex !== t.$index ? 0 : 10
                    },
                    event: this._hitEvent()
                }
            ];
            if (this.option.label) {
                tpl.push({
                    for: (t) => t.data.labels,
                    name: "text",
                    attr: {
                        type: "fill",
                        text: (t) => t.$value.text,
                        x: (t) => t.$value.x,
                        y: (t) => t.$value.y
                    },
                    config: { fillStyle: "#ffffff", fontSize: 12, textAlign: "center", textBaseline: "middle" }
                });
            }
            return tpl;
        }

        buildModel() {
            const items = this.dataset.series.map((s, i) => ({
                name: s.name,
                value: Number(s.value[0]) || 0,
                color: this.colorOf(i, s.color),
                originIndex: i
            }));

            if (this.option.sort) {
                items.sort((a, b) => b.value - a.value);
            }

            const W = this.canvas.width;
            const H = this.canvas.height;
            const plotW = W * 0.8;
            const plotH = H * 0.86;
            const cx = W * 0.5;
            const top = (H - plotH) * 0.5;
            const { max } = calcDomain(items.map((it) => it.value));
            const span = max || 1;
            const n = items.length;
            const segH = plotH / Math.max(1, n);
            const gap = this.option.gap || 4;
            const wOf = (v) => plotW * (0.3 + 0.7 * v / span);

            const segments = [];
            const labels = [];

            items.forEach((it, i) => {
                const topW = wOf(it.value);
                const next = items[i + 1];
                const bottomW = next ? wOf(next.value) : topW * 0.5;
                const y = top + i * segH;
                const height = segH - gap;
                segments.push({
                    cx, y, topW, bottomW, height,
                    color: it.color, value: it.value, name: it.name,
                    seriesIndex: 0, dataIndex: it.originIndex
                });
                labels.push({
                    text: `${it.name}  ${it.value}`,
                    x: cx,
                    y: y + height / 2
                });
            });

            return { segments, labels };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.name;
            return payload;
        }
    }

    /**
     * Gauge 仪表盘：弧形轨道 + 进度弧 + 指针 + 中心读数。
     * 数据：`number` 或 `[{ name, value: number }]`，取首个值。
     * 配置：min、max、units、beginDeg、deg、progressColor。
     */
    class Gauge extends ChartBase {
        static defaultOption = {
            min: 0,
            max: 100,
            units: "",
            beginDeg: Math.PI * 0.75,
            deg: Math.PI * 1.5,
            progressColor: ""
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { arcs: [], pointer: [], center: [], track: {} };
        }

        template() {
            return [
                {
                    name: "arc",
                    attr: {
                        type: "fill",
                        cx: (t) => t.data.track.cx,
                        cy: (t) => t.data.track.cy,
                        r1: (t) => t.data.track.r1,
                        r2: (t) => t.data.track.r2,
                        beginDeg: (t) => t.data.track.beginDeg,
                        deg: (t) => t.data.track.deg
                    },
                    config: { fillStyle: "#e6ecf3" }
                },
                {
                    for: (t) => t.data.arcs,
                    name: "arc",
                    attr: {
                        type: "fill",
                        cx: (t) => t.$value.cx,
                        cy: (t) => t.$value.cy,
                        r1: (t) => t.$value.r1,
                        r2: (t) => t.$value.r2,
                        beginDeg: (t) => t.$value.beginDeg,
                        deg: (t) => t.$value.deg
                    },
                    config: { fillStyle: (t) => t.$value.color },
                    event: this._hitEvent()
                },
                {
                    name: "ui-line",
                    attr: { line: (t) => t.data.pointer },
                    config: { strokeStyle: "#334155", lineWidth: 2 }
                },
                {
                    for: (t) => t.data.center,
                    name: "text",
                    attr: {
                        type: "fill",
                        text: (t) => t.$value.text,
                        x: (t) => t.$value.x,
                        y: (t) => t.$value.y
                    },
                    config: {
                        fillStyle: (t) => t.$value.color,
                        fontSize: (t) => t.$value.size,
                        fontWeight: (t) => t.$value.weight || 400,
                        textAlign: "center",
                        textBaseline: "middle"
                    }
                }
            ];
        }

        buildModel() {
            const rawData = this.option.data;
            let value = 0;
            let rawName = "value";
            if (typeof rawData === "number" && isFinite(rawData)) {
                value = rawData;
            } else if (rawData && typeof rawData === "object" && !Array.isArray(rawData)) {
                value = Number(rawData.value) || 0;
                rawName = rawData.name || rawName;
            } else {
                const raw = this.dataset.series[0];
                if (raw) {
                    value = Number(raw.value[0]) || 0;
                    rawName = raw.name || rawName;
                }
            }
            const { min, max } = this.option;
            const span = (max - min) || 1;
            const t = Math.min(1, Math.max(0, (value - min) / span));

            const W = this.canvas.width;
            const H = this.canvas.height;
            const cx = W * 0.5;
            const cy = H * 0.62;
            const r2 = Math.min(W, H) * 0.38;
            const r1 = r2 * 0.76;
            const beginDeg = this.option.beginDeg;
            const deg = this.option.deg;
            const progressColor = this.option.progressColor || this.palette[0];

            const progressDeg = t * deg;
            const angle = beginDeg + progressDeg;
            const pointerR = r1 * 0.92;

            const arcs = [{
                cx, cy, r1, r2,
                beginDeg, deg: Math.max(0.01, progressDeg),
                color: progressColor,
                value, name: rawName,
                seriesIndex: 0, dataIndex: 0
            }];

            const pointer = [
                [cx, cy],
                [cx + pointerR * Math.cos(angle), cy + pointerR * Math.sin(angle)]
            ];

            const center = [
                { text: String(Math.round(value * 100) / 100), x: cx, y: cy + r1 * 0.35, size: 22, weight: 700, color: "#1f2937" },
                { text: this.option.units || rawName, x: cx, y: cy + r1 * 0.35 + 22, size: 12, color: "#8a94a6" }
            ];

            return {
                arcs, pointer, center,
                track: { cx, cy, r1, r2, beginDeg, deg }
            };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.name;
            return payload;
        }
    }

    /**
     * Radar 雷达图：多边形网格 / 面积填充 / 多系列拐点。
     * 数据：`[{ name, value: number[], color? }]`；维度取 xAxis.value。
     * 配置：max、splitNumber、area、showPoint。
     */
    class Radar extends ChartBase {
        static defaultOption = {
            max: null,
            splitNumber: 4,
            area: true,
            showPoint: true
        };

        constructor(option) {
            super(option);
            this.initCanvas(this.template());
            this.render();
        }

        initialData() {
            return { gridLines: [], polygons: [], points: [], labels: [], hoverIndex: -1 };
        }

        template() {
            const tpl = [
                {
                    for: (t) => t.data.gridLines,
                    name: "ui-line",
                    attr: { line: (t) => t.$value.closed ? t.$value.points.concat([t.$value.points[0]]) : t.$value.points },
                    config: { strokeStyle: "#d8dee8", lineWidth: 1 }
                },
                {
                    for: (t) => t.data.polygons,
                    name: "ui-polygon",
                    if: (t) => t.$value.area,
                    attr: { points: (t) => t.$value.points },
                    config: { fillStyle: (t) => withAlpha(t.$value.color, 0.15) }
                },
                {
                    for: (t) => t.data.polygons,
                    name: "ui-line",
                    attr: { line: (t) => t.$value.points.concat([t.$value.points[0]]) },
                    config: { strokeStyle: (t) => t.$value.color, lineWidth: 2 }
                }
            ];
            if (this.option.showPoint) {
                tpl.push({
                    for: (t) => t.data.points,
                    name: "circle",
                    attr: {
                        type: "full",
                        cx: (t) => t.$value.x,
                        cy: (t) => t.$value.y,
                        radius: 4
                    },
                    config: {
                        fillStyle: (t) => t.$value.color,
                        strokeStyle: "#ffffff",
                        shadowBlur: (t) => t.data.hoverIndex !== t.$index ? 0 : 10
                    },
                    event: this._hitEvent()
                });
            }
            tpl.push({
                for: (t) => t.data.labels,
                name: "text",
                attr: {
                    type: "fill",
                    text: (t) => t.$value.text,
                    x: (t) => t.$value.x,
                    y: (t) => t.$value.y
                },
                config: { fillStyle: "#8a94a6", fontSize: 11, textAlign: "center", textBaseline: "middle" }
            });
            tpl.push(...this.legendTemplate());
            return tpl;
        }

        buildModel() {
            const { categories, series } = this.dataset;
            const W = this.canvas.width;
            const H = this.canvas.height;
            const dims = categories.length || (series[0] ? series[0].value.length : 0);
            const cx = W * 0.5;
            const cy = H * 0.5;
            const R = Math.min(W, H) * 0.36;
            const beginDeg = -Math.PI / 2;

            const domain = calcDomain(collectValues(series));
            const max = this.option.max || domain.max;
            const split = this.option.splitNumber || 4;
            const angleAt = (i) => beginDeg + (i * 2 * Math.PI) / dims;
            const pointAt = (i, r) => [
                cx + R * r * Math.cos(angleAt(i)),
                cy + R * r * Math.sin(angleAt(i))
            ];

            const gridLines = [];
            for (let layer = 1; layer <= split; layer++) {
                const r = layer / split;
                gridLines.push({ points: Array.from({ length: dims }, (_, i) => pointAt(i, r)), closed: true });
            }
            for (let i = 0; i < dims; i++) {
                gridLines.push({ points: [[cx, cy], pointAt(i, 1)], closed: false });
            }

            const polygons = [];
            const points = [];
            series.forEach((s, si) => {
                if (this.isHidden(si)) return;
                const color = this.colorOf(si, s.color);
                const pts = s.value.map((v, ci) => pointAt(ci, max > 0 ? (v / max) : 0));
                polygons.push({ points: pts, color, area: !!this.option.area });
                s.value.forEach((v, ci) => {
                    points.push({
                        x: pts[ci][0], y: pts[ci][1],
                        value: v, color,
                        name: categories[ci] != null ? categories[ci] : s.name,
                        seriesName: s.name, seriesIndex: si, dataIndex: ci
                    });
                });
            });

            const labels = categories.map((label, i) => {
                const p = pointAt(i, 1.14);
                return { text: String(label), x: p[0], y: p[1] };
            });

            return { gridLines, polygons, points, labels };
        }

        fillPayload(payload, event) {
            const v = event.$value || {};
            payload.name = v.seriesName ? `${v.name} · ${v.seriesName}` : v.name;
            return payload;
        }
    }

    /**
     * 3D 图表基类：封装 @vislite/renderer3d 的场景管理、拾取命中、尺寸自适应与销毁。
     * 子类实现 buildScene()：清场后向 this.renderer 添加图元，userData 中携带命中信息。
     */
    class Chart3DBase {
        static defaultOption = {};

        constructor(option) {
            if (!option || !option.el) {
                throw new Error("@vislite/chart: option.el 必须是一个挂载容器 HTMLElement");
            }

            const BaseDefault = {
                el: null,
                data: [],
                colors: [],
                tooltip: { show: true, formatter: null },
                title: { text: "", subtext: "", top: 0, left: 0, color: "" },
                theme: "light",
                textStyle: {},
                backgroundColor: null,
                camera: { projection: "perspective", fov: 42, distance: 5.2, alpha: 26, beta: 36, center: [0, 0.7, 0] },
                light: { ambient: 0.55, intensity: 0.65, direction: [0.4, 0.75, 0.5] },
                // 鼠标轨道控制：拖拽旋转、滚轮缩放；默认开启，可整体或分项关闭。
                controls: {
                    enable: true,
                    rotate: true,
                    zoom: true,
                    rotateSpeed: 0.35,
                    zoomSpeed: 0.0012,
                    minDistance: 2.2,
                    maxDistance: 9
                },
                // 悬浮高亮：命中元素略微提亮，未命中元素保持原色。
                hover: { highlight: true, lighten: 0.22 }
            };

            const ClsDefault = this.constructor.defaultOption || {};
            this.option = mergeOption(mergeOption(BaseDefault, ClsDefault), option);

            this.emitter = new EventEmitter();
            this.tooltip = new Tooltip(this.option.el, this.option.theme);
            this._resizeObserver = null;
            this._disposed = false;
            this._controls = this._normalizeControls(this.option.controls);
            this._drag = null;
            this._dragMoved = false;
            this._hoverPrimitive = null;
            this._hoverOriginColor = null;

            this._normalize();

            this.renderer = new renderer3d.Renderer3D(this.option.el, {
                camera: this.option.camera,
                light: this.option.light
            });

            this._bindDomEvents();
            this._observeResize();
            this.buildScene();
            this.renderer.render();
        }

        /** 归一化 controls：兼容 `false` 整体关闭与对象分项配置。 */
        _normalizeControls(controls) {
            const def = {
                enable: true,
                rotate: true,
                zoom: true,
                rotateSpeed: 0.35,
                zoomSpeed: 0.0012,
                minDistance: 2.2,
                maxDistance: 9
            };
            if (controls === false) {
                return Object.assign({}, def, { enable: false, rotate: false, zoom: false });
            }
            if (!controls || typeof controls !== "object") return Object.assign({}, def);
            return Object.assign({}, def, controls);
        }

        _normalize() {
            const categories = (this.option.xAxis && this.option.xAxis.value) || [];
            this.dataset = normalizeData(this.option.data, categories);
            this.palette = loopColors(this.dataset.series.length || 1, this.option.colors);
        }

        /** 取系列颜色：优先系列自带色，其次循环色板。 */
        colorOf(seriesIndex, own) {
            return own || this.palette[seriesIndex % this.palette.length];
        }

        /** 子类实现：清空场景并添加图元。 */
        buildScene() {}

        /* ---------------------------------------------------------- 事件绑定 */

        _bindDomEvents() {
            const el = this.option.el;

            this._onMove = (ev) => {
                if (this._drag) {
                    this._onDragMove(ev);
                    return;
                }
                const rect = el.getBoundingClientRect();
                this._handlePick(ev.clientX - rect.left, ev.clientY - rect.top, "hover");
            };
            this._onClick = (ev) => {
                // 拖拽旋转结束后不把这次松开误判为点击拾取。
                if (this._dragMoved) {
                    this._dragMoved = false;
                    return;
                }
                const rect = el.getBoundingClientRect();
                this._handlePick(ev.clientX - rect.left, ev.clientY - rect.top, "click");
            };
            this._onDown = (ev) => this._onDragStart(ev);
            this._onUp = () => this._onDragEnd();
            this._onWheel = (ev) => this._onZoom(ev);

            el.addEventListener("mousemove", this._onMove);
            el.addEventListener("click", this._onClick);
            el.addEventListener("mousedown", this._onDown);
            el.addEventListener("mouseleave", this._onUp);
            window.addEventListener("mouseup", this._onUp);
            el.addEventListener("wheel", this._onWheel, { passive: false });
        }

        /* ---------------------------------------------------------- 轨道控制 */

        _onDragStart(ev) {
            if (!this._controls.enable || !this._controls.rotate) return;
            if (ev.button !== 0) return;
            const cam = this.renderer.camera;
            this._drag = { x: ev.clientX, y: ev.clientY, alpha: cam.alpha, beta: cam.beta };
            this._dragMoved = false;
        }

        _onDragMove(ev) {
            const drag = this._drag;
            if (!drag) return;
            const dx = ev.clientX - drag.x;
            const dy = ev.clientY - drag.y;
            if (Math.abs(dx) + Math.abs(dy) > 2) this._dragMoved = true;

            const cam = this.renderer.camera;
            const speed = this._controls.rotateSpeed;
            cam.beta = drag.beta - dx * speed;
            cam.alpha = Math.min(85, Math.max(5, drag.alpha + dy * speed));
            this.renderer.render();
        }

        _onDragEnd() {
            this._drag = null;
        }

        _onZoom(ev) {
            if (!this._controls.enable || !this._controls.zoom) return;
            ev.preventDefault();
            const cam = this.renderer.camera;
            const factor = 1 + ev.deltaY * this._controls.zoomSpeed;
            cam.distance = Math.min(
                this._controls.maxDistance,
                Math.max(this._controls.minDistance, cam.distance * factor)
            );
            this.renderer.render();
        }

        /* ---------------------------------------------------------- 悬浮高亮 */

        /** 仅提亮命中元素；切换命中时先还原上一个，再提亮新元素。 */
        _setHover(primitive) {
            const hover = this.option.hover || {};
            if (hover.highlight === false) return;
            if (primitive === this._hoverPrimitive) return;

            this._clearHover();
            if (!primitive) return;

            this._hoverPrimitive = primitive;
            this._hoverOriginColor = primitive.color;
            const t = hover.lighten != null ? hover.lighten : 0.22;
            this.renderer.update(primitive, { color: lightenColor(primitive.color, t) });
            this.renderer.render();
        }

        /** 还原当前高亮元素的原色。 */
        _clearHover() {
            if (this._hoverPrimitive) {
                this.renderer.update(this._hoverPrimitive, { color: this._hoverOriginColor });
                this.renderer.render();
            }
            this._hoverPrimitive = null;
            this._hoverOriginColor = null;
        }

        /** 场景重建后旧图元句柄失效，直接丢弃高亮引用，不再回写颜色。 */
        _dropHover() {
            this._hoverPrimitive = null;
            this._hoverOriginColor = null;
        }

        _handlePick(x, y, type) {
            if (this._disposed) return;
            const hit = this.renderer.hitTest(x, y);
            if (!hit) {
                this._clearHover();
                this.tooltip.hide();
                if (type === "hover") this.emitter.emit("hover", { type, dataIndex: -1 });
                return;
            }
            const user = hit.userData || {};
            const payload = {
                type,
                seriesIndex: user.seriesIndex != null ? user.seriesIndex : (hit.seriesIndex || 0),
                dataIndex: user.dataIndex != null ? user.dataIndex : (hit.dataIndex != null ? hit.dataIndex : -1),
                name: user.name || "",
                value: user.value != null ? user.value : null,
                color: user.color || "",
                point: hit.point,
                origin: hit
            };

            if (type === "click") {
                this.emitter.emit("click", payload);
                return;
            }

            this._setHover(hit.primitive);

            if (this.option.tooltip && this.option.tooltip.show !== false) {
                const formatter = this.option.tooltip.formatter;
                let label = payload.name;
                let value = payload.value;
                if (typeof formatter === "function") {
                    const custom = formatter(payload);
                    if (typeof custom === "string") {
                        this.tooltip.show(x, y, "", [{ label: "", value: custom, color: payload.color }]);
                        return;
                    }
                    if (custom) {
                        label = custom.label != null ? custom.label : label;
                        value = custom.value != null ? custom.value : value;
                    }
                }
                this.tooltip.show(x, y, label, [{ label: "", value, color: payload.color }]);
            }
            this.emitter.emit("hover", payload);
        }

        _observeResize() {
            if (typeof ResizeObserver === "undefined") return;
            const el = this.option.el;
            this._resizeObserver = new ResizeObserver(() => {
                if (this._disposed) return;
                this.renderer.resize();
                this.renderer.render();
            });
            this._resizeObserver.observe(el);
        }

        /* ---------------------------------------------------------- 公开方法 */

        render() {
            if (this._disposed) return this;
            this.renderer.begin();
            this._dropHover();
            this.buildScene();
            this.renderer.render();
            return this;
        }

        setData(data) {
            if (data !== undefined) this.option.data = data;
            this._normalize();
            this.render();
            return this;
        }

        setOption(partial) {
            this.option = mergeOption(this.option, partial || {});
            this.tooltip.setTheme(this.option.theme);
            this._controls = this._normalizeControls(this.option.controls);
            this._normalize();
            this.render();
            return this;
        }

        resize() {
            this.renderer.resize();
            this.render();
            return this;
        }

        on(event, cb) {
            this.emitter.on(event, cb);
            return this;
        }

        off(event, cb) {
            this.emitter.off(event, cb);
            return this;
        }

        getOption() {
            return JSON.parse(JSON.stringify(this.option));
        }

        getData() {
            return this.option.data;
        }

        destroy() {
            this._disposed = true;
            if (this._resizeObserver) this._resizeObserver.disconnect();
            const el = this.option.el;
            if (this._onMove) el.removeEventListener("mousemove", this._onMove);
            if (this._onClick) el.removeEventListener("click", this._onClick);
            if (this._onDown) el.removeEventListener("mousedown", this._onDown);
            if (this._onUp) {
                el.removeEventListener("mouseleave", this._onUp);
                window.removeEventListener("mouseup", this._onUp);
            }
            if (this._onWheel) el.removeEventListener("wheel", this._onWheel);
            this._drag = null;
            this._dropHover();
            this.tooltip.hide();
            if (this.renderer) {
                this.renderer.dispose();
                this.renderer = null;
            }
            this.emitter.off();
            return this;
        }
    }

    /**
     * Bar3D 三维柱状图：类目沿 X 轴、系列沿 Z 轴、值映射为 Y 高度。
     * 数据：`number[]` 或 `[{ name, value: number[], color? }]`；类目取 xAxis.value。
     * 配置：barWidth（X/Z 方向占比 0–1）、axes（是否显示坐标轴）。
     */
    class Bar3D extends Chart3DBase {
        static defaultOption = {
            barWidth: 0.6,
            axes: true
        };

        constructor(option) {
            super(option);
            this.buildScene();
            this.render();
        }

        buildScene() {
            const { categories, series } = this.dataset;
            const values = collectValues(series);
            const { max } = calcDomain(values);
            const cats = Math.max(1, categories.length);
            const nSeries = Math.max(1, series.length);

            const xStep = 2.4 / cats;
            const zStep = 1.2 / nSeries;
            const width = xStep * this.option.barWidth;
            const depth = zStep * this.option.barWidth;
            const minH = 0.15;
            const maxH = 1.5;

            series.forEach((s, si) => {
                const color = this.colorOf(si, s.color);
                s.value.forEach((v, ci) => {
                    const ratio = max > 0 ? v / max : 0;
                    const h = minH + (maxH - minH) * ratio;
                    const x = -1.2 + xStep * (ci + 0.5);
                    const z = -0.6 + zStep * (si + 0.5);
                    this.renderer.addBox({
                        x, y: 0, z,
                        width, height: h, depth,
                        color,
                        seriesIndex: si, dataIndex: ci,
                        userData: {
                            seriesIndex: si, dataIndex: ci,
                            name: s.name, value: v, color
                        }
                    });
                });
            });

            if (this.option.axes) {
                this.renderer.addAxes({
                    showGrid: true, showTicks: true, showLabels: false,
                    x: { min: -1.2, max: 1.2 },
                    y: { min: 0, max: 1.5 },
                    z: { min: -0.6, max: 0.6 }
                });
            }
        }
    }

    /**
     * Scatter3D 三维散点图。
     * 数据两种形态：
     *  1. 三元组坐标：`[[x, y, z], ...]`，自动按各自数值域映射到三维空间；
     *  2. 类目映射：`number[]` 或 `[{ name, value: number[], color? }]`，X=类目、Y=值、Z=系列。
     * 配置：symbolSize（基准直径）、axes（是否显示坐标轴）。
     */
    class Scatter3D extends Chart3DBase {
        static defaultOption = {
            symbolSize: 10,
            axes: true
        };

        constructor(option) {
            super(option);
        }

        _asTriplets(raw) {
            if (!Array.isArray(raw)) return null;
            const first = raw[0];
            if (Array.isArray(first) && first.length === 3) return raw;
            if (first && typeof first === "object" && Array.isArray(first.value) && first.value.length === 3) {
                return raw.map((it) => it.value);
            }
            return null;
        }

        buildScene() {
            const raw = this.option.data;
            const triplets = this._asTriplets(raw);

            if (triplets) {
                this._renderTriplets(triplets);
            } else {
                this._renderCategory();
            }

            if (this.option.axes) {
                this.renderer.addAxes({
                    showGrid: true, showTicks: true, showLabels: false,
                    x: { min: -1.2, max: 1.2 },
                    y: { min: 0, max: 1.5 },
                    z: { min: -0.6, max: 0.6 }
                });
            }
        }

        _renderTriplets(triplets) {
            const xs = triplets.map((p) => p[0]);
            const ys = triplets.map((p) => p[1]);
            const zs = triplets.map((p) => p[2]);
            const dx = calcDomain(xs), dy = calcDomain(ys), dz = calcDomain(zs);
            const palette = loopColors(1, this.option.colors);
            const color = palette[0];
            const size = this.option.symbolSize;

            triplets.forEach((p, i) => {
                const x = -1.2 + 2.4 * _norm(p[0], dx.min, dx.max);
                const y = 0.15 + 1.35 * _norm(p[1], dy.min, dy.max);
                const z = -0.6 + 1.2 * _norm(p[2], dz.min, dz.max);
                this.renderer.addPoint({
                    x, y, z, size, color,
                    seriesIndex: 0, dataIndex: i,
                    userData: {
                        seriesIndex: 0, dataIndex: i,
                        name: `(${p[0]}, ${p[1]}, ${p[2]})`,
                        value: p, color
                    }
                });
            });
        }

        _renderCategory() {
            const { categories, series } = this.dataset;
            const values = collectValues(series);
            const dy = calcDomain(values);
            const cats = Math.max(1, categories.length);
            const nSeries = Math.max(1, series.length);

            const xStep = 2.4 / cats;
            const zStep = 1.2 / nSeries;
            const size = this.option.symbolSize;

            series.forEach((s, si) => {
                const color = this.colorOf(si, s.color);
                s.value.forEach((v, ci) => {
                    const x = -1.2 + xStep * (ci + 0.5);
                    const y = 0.15 + 1.35 * _norm(v, dy.min, dy.max);
                    const z = -0.6 + zStep * (si + 0.5);
                    this.renderer.addPoint({
                        x, y, z, size, color,
                        seriesIndex: si, dataIndex: ci,
                        userData: {
                            seriesIndex: si, dataIndex: ci,
                            name: s.name, value: v, color
                        }
                    });
                });
            });
        }
    }

    function _norm(v, min, max) {
        const span = (max - min) || 1;
        return Math.min(1, Math.max(0, (v - min) / span));
    }

    /**
     * @vislite/chart 公共入口
     * 仅通过具名导出暴露 11 个图表类；配合 sideEffects:false 支持按需摇树。
     * 不提供深路径子入口（如 `@vislite/chart/bar`）。
     */

    registerElements();

    exports.Bar = Bar;
    exports.Bar3D = Bar3D;
    exports.Combo = Combo;
    exports.Funnel = Funnel;
    exports.Gauge = Gauge;
    exports.Heatmap = Heatmap;
    exports.Line = Line;
    exports.Pie = Pie;
    exports.Radar = Radar;
    exports.Scatter = Scatter;
    exports.Scatter3D = Scatter3D;

}));
