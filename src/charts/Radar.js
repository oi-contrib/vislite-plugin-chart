import ChartBase from "../core/ChartBase.js";
import { calcDomain, collectValues } from "../tools/scale.js";
import { withAlpha } from "../tools/colors.js";

/**
 * Radar 雷达图：多边形网格 / 面积填充 / 多系列拐点。
 * 数据：`[{ name, value: number[], color? }]`；维度取 xAxis.value。
 * 配置：max、splitNumber、area、showPoint。
 */
export class Radar extends ChartBase {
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
