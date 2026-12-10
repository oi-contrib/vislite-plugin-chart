/**
 * @vislite/chart 公共入口
 * 仅通过具名导出暴露 11 个图表类；配合 sideEffects:false 支持按需摇树。
 * 不提供深路径子入口（如 `@vislite/chart/bar`）。
 */

// 注册全部自定义图形元素（须先于图表实例化执行）。
import { registerElements } from "./graphs/index.js";
registerElements();

export { Bar } from "./charts/Bar.js";
export { Line } from "./charts/Line.js";
export { Scatter } from "./charts/Scatter.js";
export { Combo } from "./charts/Combo.js";
export { Heatmap } from "./charts/Heatmap.js";
export { Pie } from "./charts/Pie.js";
export { Funnel } from "./charts/Funnel.js";
export { Gauge } from "./charts/Gauge.js";
export { Radar } from "./charts/Radar.js";
export { Bar3D } from "./charts/Bar3D.js";
export { Scatter3D } from "./charts/Scatter3D.js";
