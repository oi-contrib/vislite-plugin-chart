import ChartBase from "../core/ChartBase.js";
import { calcDomain } from "../tools/scale.js";

/**
 * Pie 饼图：环形 / 玫瑰 / 引导线标签。
 * 数据：`[{ name, value: number, color? }]`。
 * 配置：isRing、rose、beginDeg、deg、label（是否显示引导标签）。
 */
export class Pie extends ChartBase {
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
