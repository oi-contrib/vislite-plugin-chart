import Chart3DBase from "../core/Chart3DBase.js";
import { calcDomain, collectValues } from "../tools/scale.js";

/**
 * Bar3D 三维柱状图：类目沿 X 轴、系列沿 Z 轴、值映射为 Y 高度。
 * 数据：`number[]` 或 `[{ name, value: number[], color? }]`；类目取 xAxis.value。
 * 配置：barWidth（X/Z 方向占比 0–1）、axes（是否显示坐标轴）。
 */
export class Bar3D extends Chart3DBase {
    static defaultOption = {
        barWidth: 0.6,
        axes: true
    };

    constructor(option) {
        super(option);
        this.buildScene();
        this.render();
    }

    buildScene() {
        const { categories, series } = this.dataset;
        const values = collectValues(series);
        const { max } = calcDomain(values);
        const cats = Math.max(1, categories.length);
        const nSeries = Math.max(1, series.length);

        const xStep = 2.4 / cats;
        const zStep = 1.2 / nSeries;
        const width = xStep * this.option.barWidth;
        const depth = zStep * this.option.barWidth;
        const minH = 0.15;
        const maxH = 1.5;

        series.forEach((s, si) => {
            const color = this.colorOf(si, s.color);
            s.value.forEach((v, ci) => {
                const ratio = max > 0 ? v / max : 0;
                const h = minH + (maxH - minH) * ratio;
                const x = -1.2 + xStep * (ci + 0.5);
                const z = -0.6 + zStep * (si + 0.5);
                this.renderer.addBox({
                    x, y: 0, z,
                    width, height: h, depth,
                    color,
                    seriesIndex: si, dataIndex: ci,
                    userData: {
                        seriesIndex: si, dataIndex: ci,
                        name: s.name, value: v, color
                    }
                });
            });
        });

        if (this.option.axes) {
            this.renderer.addAxes({
                showGrid: true, showTicks: true, showLabels: false,
                x: { min: -1.2, max: 1.2 },
                y: { min: 0, max: 1.5 },
                z: { min: -0.6, max: 0.6 }
            });
        }
    }
}
