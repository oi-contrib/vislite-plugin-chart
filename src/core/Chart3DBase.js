import { Renderer3D } from "@vislite/renderer3d";
import EventEmitter from "./EventEmitter.js";
import Tooltip from "./Tooltip.js";
import { mergeOption } from "../tools/option.js";
import { normalizeData } from "../tools/data.js";
import { loopColors, lightenColor } from "../tools/colors.js";

/**
 * 3D 图表基类：封装 @vislite/renderer3d 的场景管理、拾取命中、尺寸自适应与销毁。
 * 子类实现 buildScene()：清场后向 this.renderer 添加图元，userData 中携带命中信息。
 */
export default class Chart3DBase {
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

        this.renderer = new Renderer3D(this.option.el, {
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
