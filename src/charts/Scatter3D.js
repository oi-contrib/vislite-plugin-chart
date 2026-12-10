import Chart3DBase from "../core/Chart3DBase.js";
import { calcDomain, collectValues } from "../tools/scale.js";
import { loopColors } from "../tools/colors.js";

/**
 * Scatter3D 三维散点图。
 * 数据两种形态：
 *  1. 三元组坐标：`[[x, y, z], ...]`，自动按各自数值域映射到三维空间；
 *  2. 类目映射：`number[]` 或 `[{ name, value: number[], color? }]`，X=类目、Y=值、Z=系列。
 * 配置：symbolSize（基准直径）、axes（是否显示坐标轴）。
 */
export class Scatter3D extends Chart3DBase {
    static defaultOption = {
        symbolSize: 10,
        axes: true
    };

    constructor(option) {
        super(option);
    }

    _asTriplets(raw) {
        if (!Array.isArray(raw)) return null;
        const first = raw[0];
        if (Array.isArray(first) && first.length === 3) return raw;
        if (first && typeof first === "object" && Array.isArray(first.value) && first.value.length === 3) {
            return raw.map((it) => it.value);
        }
        return null;
    }

    buildScene() {
        const raw = this.option.data;
        const triplets = this._asTriplets(raw);

        if (triplets) {
            this._renderTriplets(triplets);
        } else {
            this._renderCategory();
        }

        if (this.option.axes) {
            this.renderer.addAxes({
                showGrid: true, showTicks: true, showLabels: false,
                x: { min: -1.2, max: 1.2 },
                y: { min: 0, max: 1.5 },
                z: { min: -0.6, max: 0.6 }
            });
        }
    }

    _renderTriplets(triplets) {
        const xs = triplets.map((p) => p[0]);
        const ys = triplets.map((p) => p[1]);
        const zs = triplets.map((p) => p[2]);
        const dx = calcDomain(xs), dy = calcDomain(ys), dz = calcDomain(zs);
        const palette = loopColors(1, this.option.colors);
        const color = palette[0];
        const size = this.option.symbolSize;

        triplets.forEach((p, i) => {
            const x = -1.2 + 2.4 * _norm(p[0], dx.min, dx.max);
            const y = 0.15 + 1.35 * _norm(p[1], dy.min, dy.max);
            const z = -0.6 + 1.2 * _norm(p[2], dz.min, dz.max);
            this.renderer.addPoint({
                x, y, z, size, color,
                seriesIndex: 0, dataIndex: i,
                userData: {
                    seriesIndex: 0, dataIndex: i,
                    name: `(${p[0]}, ${p[1]}, ${p[2]})`,
                    value: p, color
                }
            });
        });
    }

    _renderCategory() {
        const { categories, series } = this.dataset;
        const values = collectValues(series);
        const dy = calcDomain(values);
        const cats = Math.max(1, categories.length);
        const nSeries = Math.max(1, series.length);

        const xStep = 2.4 / cats;
        const zStep = 1.2 / nSeries;
        const size = this.option.symbolSize;

        series.forEach((s, si) => {
            const color = this.colorOf(si, s.color);
            s.value.forEach((v, ci) => {
                const x = -1.2 + xStep * (ci + 0.5);
                const y = 0.15 + 1.35 * _norm(v, dy.min, dy.max);
                const z = -0.6 + zStep * (si + 0.5);
                this.renderer.addPoint({
                    x, y, z, size, color,
                    seriesIndex: si, dataIndex: ci,
                    userData: {
                        seriesIndex: si, dataIndex: ci,
                        name: s.name, value: v, color
                    }
                });
            });
        });
    }
}

function _norm(v, min, max) {
    const span = (max - min) || 1;
    return Math.min(1, Math.max(0, (v - min) / span));
}
