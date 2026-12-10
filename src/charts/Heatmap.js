import ChartBase from "../core/ChartBase.js";
import { calcDomain } from "../tools/scale.js";
import { interpolateColor } from "../tools/colors.js";

/**
 * Heatmap 热力矩阵：二维矩阵按色阶着色。
 * 数据：`number[][]`；列类目取 xAxis.value，行类目取 yAxis.value。
 * 配置：colors（色阶两端 [from, to]）、gap（格间隙 px）。
 */
export class Heatmap extends ChartBase {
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
