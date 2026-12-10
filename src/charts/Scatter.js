import ChartBase from "../core/ChartBase.js";
import { calcAxisDomain, collectValues } from "../tools/scale.js";

/**
 * Scatter 散点 / 气泡图：第三维可映射半径（bubble）。
 * 配置：bubble（气泡模式，值映射半径）、symbolSize（固定半径，默认 5）、minRadius、maxRadius。
 */
export class Scatter extends ChartBase {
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

        const { min, max, span, ticks } = calcAxisDomain(collectValues(series), 4);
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
