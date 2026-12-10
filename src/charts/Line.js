import ChartBase from "../core/ChartBase.js";
import { calcAxisDomain, collectValues } from "../tools/scale.js";
import { withAlpha } from "../tools/colors.js";
import { Cardinal } from "vislite";

/**
 * Line 折线图：平滑 / 阶梯 / 面积填充 / 拐点。
 * 配置：smooth、step、area、showPoint、lineWidth、symbolSize。
 */
export class Line extends ChartBase {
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

        const { min, max, span, ticks } = calcAxisDomain(collectValues(series), 4);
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
    const cardinal = new Cardinal().setP(raw);
    const first = raw[0][0];
    const last = raw[raw.length - 1][0];
    const out = [];
    for (let x = first; x <= last; x += Math.max(2, (last - first) / 40)) {
        out.push([x, cardinal.use(x)]);
    }
    out.push([last, raw[raw.length - 1][1]]);
    return out;
}
