import ChartBase from "../core/ChartBase.js";
import { calcDomain } from "../tools/scale.js";

/**
 * Funnel 漏斗图：按值排序堆叠梯形。
 * 数据：`[{ name, value: number, color? }]`。
 * 配置：sort（默认降序）、gap、label（段内标签）。
 */
export class Funnel extends ChartBase {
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
