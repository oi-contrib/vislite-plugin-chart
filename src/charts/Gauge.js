import ChartBase from "../core/ChartBase.js";

/**
 * Gauge 仪表盘：弧形轨道 + 进度弧 + 指针 + 中心读数。
 * 数据：`number` 或 `[{ name, value: number }]`，取首个值。
 * 配置：min、max、units、beginDeg、deg、progressColor。
 */
export class Gauge extends ChartBase {
    static defaultOption = {
        min: 0,
        max: 100,
        units: "",
        beginDeg: Math.PI * 0.75,
        deg: Math.PI * 1.5,
        progressColor: ""
    };

    constructor(option) {
        super(option);
        this.initCanvas(this.template());
        this.render();
    }

    initialData() {
        return { arcs: [], pointer: [], center: [], track: {} };
    }

    template() {
        return [
            {
                name: "arc",
                attr: {
                    type: "fill",
                    cx: (t) => t.data.track.cx,
                    cy: (t) => t.data.track.cy,
                    r1: (t) => t.data.track.r1,
                    r2: (t) => t.data.track.r2,
                    beginDeg: (t) => t.data.track.beginDeg,
                    deg: (t) => t.data.track.deg
                },
                config: { fillStyle: "#e6ecf3" }
            },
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
                config: { fillStyle: (t) => t.$value.color },
                event: this._hitEvent()
            },
            {
                name: "ui-line",
                attr: { line: (t) => t.data.pointer },
                config: { strokeStyle: "#334155", lineWidth: 2 }
            },
            {
                for: (t) => t.data.center,
                name: "text",
                attr: {
                    type: "fill",
                    text: (t) => t.$value.text,
                    x: (t) => t.$value.x,
                    y: (t) => t.$value.y
                },
                config: {
                    fillStyle: (t) => t.$value.color,
                    fontSize: (t) => t.$value.size,
                    fontWeight: (t) => t.$value.weight || 400,
                    textAlign: "center",
                    textBaseline: "middle"
                }
            }
        ];
    }

    buildModel() {
        const rawData = this.option.data;
        let value = 0;
        let rawName = "value";
        if (typeof rawData === "number" && isFinite(rawData)) {
            value = rawData;
        } else if (rawData && typeof rawData === "object" && !Array.isArray(rawData)) {
            value = Number(rawData.value) || 0;
            rawName = rawData.name || rawName;
        } else {
            const raw = this.dataset.series[0];
            if (raw) {
                value = Number(raw.value[0]) || 0;
                rawName = raw.name || rawName;
            }
        }
        const { min, max } = this.option;
        const span = (max - min) || 1;
        const t = Math.min(1, Math.max(0, (value - min) / span));

        const W = this.canvas.width;
        const H = this.canvas.height;
        const cx = W * 0.5;
        const cy = H * 0.62;
        const r2 = Math.min(W, H) * 0.38;
        const r1 = r2 * 0.76;
        const beginDeg = this.option.beginDeg;
        const deg = this.option.deg;
        const progressColor = this.option.progressColor || this.palette[0];

        const progressDeg = t * deg;
        const angle = beginDeg + progressDeg;
        const pointerR = r1 * 0.92;

        const arcs = [{
            cx, cy, r1, r2,
            beginDeg, deg: Math.max(0.01, progressDeg),
            color: progressColor,
            value, name: rawName,
            seriesIndex: 0, dataIndex: 0
        }];

        const pointer = [
            [cx, cy],
            [cx + pointerR * Math.cos(angle), cy + pointerR * Math.sin(angle)]
        ];

        const center = [
            { text: String(Math.round(value * 100) / 100), x: cx, y: cy + r1 * 0.35, size: 22, weight: 700, color: "#1f2937" },
            { text: this.option.units || rawName, x: cx, y: cy + r1 * 0.35 + 22, size: 12, color: "#8a94a6" }
        ];

        return {
            arcs, pointer, center,
            track: { cx, cy, r1, r2, beginDeg, deg }
        };
    }

    fillPayload(payload, event) {
        const v = event.$value || {};
        payload.name = v.name;
        return payload;
    }
}
