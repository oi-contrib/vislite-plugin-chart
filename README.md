# [@vislite/chart](https://github.com/oi-contrib/vislite-plugin-chart)

> 基于 VISLite 的轻量级图表库：11 个常用 2D / 3D 图表，扁平配置、按需摇树、三档主题。

<p>
    <a href="https://zxl20070701.github.io/toolbox/#/npm-download?packages=@vislite/chart&interval=7">
        <img src="https://img.shields.io/npm/dm/@vislite/chart.svg" alt="downloads">
    </a>
    <a href="https://www.npmjs.com/package/@vislite/chart">
        <img src="https://img.shields.io/npm/v/@vislite/chart.svg" alt="npm">
    </a>
    <a href="https://github.com/oi-contrib/vislite-plugin-chart/issues">
        <img src="https://img.shields.io/github/issues/oi-contrib/vislite-plugin-chart" alt="issue">
    </a>
    <a href="https://github.com/oi-contrib/vislite-plugin-chart" target="_blank">
        <img alt="GitHub repo stars" src="https://img.shields.io/github/stars/oi-contrib/vislite-plugin-chart?style=social">
    </a>
    <a href="https://github.com/oi-contrib/vislite-plugin-chart">
        <img src="https://img.shields.io/github/forks/oi-contrib/vislite-plugin-chart" alt="forks">
    </a>
</p>

## 特性

- **11 个常用图表**：覆盖直角坐标、饼与环形、极坐标与三维场景。
- **按需摇树**：具名导出，配合 `sideEffects: false` 只打包用到的图表，不提供深路径子入口。
- **扁平配置**：轻量 `option` 模型，不引入重型系列 / 轴 / 视觉映射编排。
- **三档主题**：`light` / `dark` / `auto`（跟随系统）。
- **多产物格式**：UMD、ESM、CJS 同时发布，兼容脚本标签、打包器与 Node 环境。
- **统一交互**：悬浮提示、点击 / 悬浮事件、自适应尺寸、实例销毁一应俱全。

## 安装

```bash
npm install --save @vislite/chart
```

## 快速上手

准备渲染容器：

```html
<div id="root" style="width: 600px; height: 400px"></div>
```

以柱状图为例：

```js
import { Bar } from "@vislite/chart";

const bar = new Bar({
    el: document.getElementById("root"),
    xAxis: { value: ["周一", "周二", "周三", "周四", "周五"] },
    data: [
        { name: "访问量", value: [120, 200, 150, 80, 170] },
        { name: "转化率", value: [60, 90, 75, 50, 110] }
    ],
    theme: "auto"
});
```

## 图表清单

| 分类 | 图表 | 类名 | 导入 |
| --- | --- | --- | --- |
| 直角坐标 | 柱状图 | `Bar` | `import { Bar } from "@vislite/chart"` |
| 直角坐标 | 折线图 | `Line` | `import { Line } from "@vislite/chart"` |
| 直角坐标 | 散点 / 气泡图 | `Scatter` | `import { Scatter } from "@vislite/chart"` |
| 直角坐标 | 柱线组合图 | `Combo` | `import { Combo } from "@vislite/chart"` |
| 直角坐标 | 热力矩阵图 | `Heatmap` | `import { Heatmap } from "@vislite/chart"` |
| 饼与环形 | 饼 / 环形图 | `Pie` | `import { Pie } from "@vislite/chart"` |
| 饼与环形 | 漏斗图 | `Funnel` | `import { Funnel } from "@vislite/chart"` |
| 饼与环形 | 仪表盘 | `Gauge` | `import { Gauge } from "@vislite/chart"` |
| 极坐标 | 雷达图 | `Radar` | `import { Radar } from "@vislite/chart"` |
| 三维 | 三维柱状图 | `Bar3D` | `import { Bar3D } from "@vislite/chart"` |
| 三维 | 三维散点图 | `Scatter3D` | `import { Scatter3D } from "@vislite/chart"` |

## 通用配置

| 配置项 | 类型 | 说明 |
| --- | --- | --- |
| `el` | `HTMLElement` | 挂载容器（必填）。 |
| `data` | `array` | 图表数据，形态随图表类型而定。 |
| `colors` | `string[]` | 自定义循环色板。 |
| `legend` | `object` | 图例：`{ show, top, left, data }`。 |
| `tooltip` | `object` | 提示：`{ show, formatter }`。 |
| `title` | `object` | 标题：`{ text, subtext, top, left, color }`。 |
| `theme` | `light \| dark \| auto` | 主题，`auto` 跟随系统。 |
| `xAxis.value` | `array` | 横轴 / 类目标签。 |
| `animation` | `object` | 动画：`{ show, duration }`。 |

三维图表另支持 `camera`（`projection / fov / distance / alpha / beta / center`）与 `light`（`ambient / intensity / direction / color`）。

## 实例方法

```js
chart.setData(data);            // 替换数据并重绘
chart.setOption(partial);       // 局部合并配置并重绘
chart.resize();                 // 容器尺寸变化后手动重排
chart.on("click", (payload) => {});   // 绑定点击事件
chart.off("click", cb);         // 解绑事件
chart.getOption();              // 读取当前配置（深拷贝）
chart.getData();                // 读取当前原始数据
chart.destroy();                // 销毁实例，解绑事件并释放画布
```

事件载荷：

```ts
{
    type: "hover" | "click",
    seriesIndex: number,
    dataIndex: number,
    name: string,
    value: number | number[] | [number, number, number],
    color: string,
    point?: [number, number, number],  // 仅 3D
    origin?: unknown
}
```

## 文档

在线文档与示例广场见仓库 `docs/` 目录：图表配置说明、交互示例与主题预览。示例预览加载本地构建产物 `dist/`，本地预览先执行 `npm run build`，再在仓库根目录启动静态服务：

```bash
npm run build
oipage-cli serve --open ./docs/index.html --cache false

# 自动打开 http://127.0.0.1:8080/docs/index.html
```

## 版权

[MIT License](./LICENSE)

Copyright (c) [zxl20070701](https://zxl20070701.github.io/notebook/home.html) 走一步，再走一步。
