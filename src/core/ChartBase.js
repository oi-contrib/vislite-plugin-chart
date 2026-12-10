import Canvas from "@vislite/canvas";
import EventEmitter from "./EventEmitter.js";
import Tooltip from "./Tooltip.js";
import { mergeOption } from "../tools/option.js";
import { normalizeData } from "../tools/data.js";
import { loopColors, seriesColor } from "../tools/colors.js";

/**
 * 2D 图表基类：统一配置合并、数据归一化、事件总线、悬浮提示、尺寸自适应与销毁。
 * 子类需提供 buildModel()，并在构造时调用 initCanvas(template)。
 */
export default class ChartBase {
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
        const sw = 12, sh = 12, gap = 6, itemGap = 18, padX = 12;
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
