import ChartBase from "../core/ChartBase.js";
import { calcAxisDomain, collectValues } from "../tools/scale.js";

/**
 * Combo 柱线组合：系列可分别声明 type 为 "bar" 或 "line"。
 * 数据项：{ name, value: number[], color?, type?: "bar"|"line" }；
 * 未声明类型时取 option.defaultType（默认 "bar"）。双轴预留。
 */
export class Combo extends ChartBase {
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

        const { min, max, span, ticks } = calcAxisDomain(collectValues(series), 4);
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
