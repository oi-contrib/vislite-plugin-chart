import ChartBase from "../core/ChartBase.js";
import { calcAxisDomain, collectValues } from "../tools/scale.js";

/**
 * Bar 柱状图：分组并排 / 横向条形 / 圆角预留。
 * 配置：stack（堆叠分组名，预留）、horizontal、barWidth、radius（预留）。
 */
export class Bar extends ChartBase {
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

        const { min, max, span, ticks } = calcAxisDomain(collectValues(series), 4, { zeroBase: true });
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
