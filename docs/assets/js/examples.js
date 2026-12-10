/**
 * 11 个图表的共享可运行示例数据源。
 * - examples：该图表的多个可运行形态示例，首项为默认示例；
 *   每项 { name: 形态名, code: import 写法源码，可直接在沙箱运行 }。
 * - 顶层 code 为 examples[0].code 的兼容别名，供旧引用兜底。
 * 文档说明、Playground 默认代码、初始渲染统一以本文件为准，避免多处双写。
 * 正式站可把本清单替换为构建期生成的 examples，结构保持不变。
 */
(function () {
    function withCode(item) {
        item.code = item.examples[0].code;
        return item;
    }

    window.DOCS_EXAMPLES = {
        list: ["bar", "line", "scatter", "combo", "heatmap", "pie", "funnel", "gauge", "radar", "bar3d", "scatter3d"],

        items: {
            bar: withCode({
                id: "bar",
                Class: "Bar",
                title: "Bar 柱状图",
                category: "直角坐标",
                examples: [
                    {
                        name: "纵向柱状",
                        code: `import { Bar } from "@vislite/chart";

const chart = new Bar({
    el: document.getElementById("root"),
    xAxis: { value: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
    data: [120, 200, 150, 80, 70, 110, 130],
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "横向条形",
                        code: `import { Bar } from "@vislite/chart";

const chart = new Bar({
    el: document.getElementById("root"),
    xAxis: { value: ["Jan", "Feb", "Mar", "Apr", "May"] },
    data: [86, 132, 104, 68, 95],
    horizontal: true,
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "多系列分组",
                        code: `import { Bar } from "@vislite/chart";

const chart = new Bar({
    el: document.getElementById("root"),
    xAxis: { value: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
    data: [
        { name: "预算", value: [120, 200, 150, 80, 70] },
        { name: "实际", value: [90, 160, 120, 90, 100] }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "自定义柱宽",
                        code: `import { Bar } from "@vislite/chart";

const chart = new Bar({
    el: document.getElementById("root"),
    xAxis: { value: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"] },
    data: [96, 128, 84, 142, 110, 135],
    barWidth: 0.35,
    legend: { show: true },
    tooltip: { show: true }
});`
                    }
                ]
            }),

            line: withCode({
                id: "line",
                Class: "Line",
                title: "Line 折线图",
                category: "直角坐标",
                examples: [
                    {
                        name: "平滑面积 · 双系列",
                        code: `import { Line } from "@vislite/chart";

const chart = new Line({
    el: document.getElementById("root"),
    xAxis: { value: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
    data: [
        { name: "访问", value: [120, 200, 150, 80, 170, 90, 130] },
        { name: "转化", value: [60, 80, 90, 50, 110, 70, 95] }
    ],
    smooth: true,
    area: true,
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "普通折线 · 拐点",
                        code: `import { Line } from "@vislite/chart";

const chart = new Line({
    el: document.getElementById("root"),
    xAxis: { value: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
    data: [120, 165, 140, 95, 170, 110, 135],
    showPoint: true,
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "阶梯线",
                        code: `import { Line } from "@vislite/chart";

const chart = new Line({
    el: document.getElementById("root"),
    xAxis: { value: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
    data: [80, 120, 120, 90, 150, 150, 110],
    step: true,
    legend: { show: true },
    tooltip: { show: true }
});`
                    }
                ]
            }),

            scatter: withCode({
                id: "scatter",
                Class: "Scatter",
                title: "Scatter 散点 / 气泡图",
                category: "直角坐标",
                examples: [
                    {
                        name: "气泡图",
                        code: `import { Scatter } from "@vislite/chart";

const chart = new Scatter({
    el: document.getElementById("root"),
    xAxis: { value: ["A", "B", "C", "D", "E", "F"] },
    data: [30, 72, 45, 88, 55, 64],
    bubble: true,
    tooltip: { show: true }
});`
                    },
                    {
                        name: "普通散点",
                        code: `import { Scatter } from "@vislite/chart";

const chart = new Scatter({
    el: document.getElementById("root"),
    xAxis: { value: ["A", "B", "C", "D", "E", "F"] },
    data: [30, 72, 45, 88, 55, 64],
    bubble: false,
    symbolSize: 6,
    tooltip: { show: true }
});`
                    },
                    {
                        name: "气泡半径范围",
                        code: `import { Scatter } from "@vislite/chart";

const chart = new Scatter({
    el: document.getElementById("root"),
    xAxis: { value: ["A", "B", "C", "D", "E", "F", "G"] },
    data: [20, 64, 38, 92, 51, 76, 43],
    bubble: true,
    minRadius: 6,
    maxRadius: 26,
    tooltip: { show: true }
});`
                    }
                ]
            }),

            combo: withCode({
                id: "combo",
                Class: "Combo",
                title: "Combo 柱线组合图",
                category: "直角坐标",
                examples: [
                    {
                        name: "柱线混合",
                        code: `import { Combo } from "@vislite/chart";

const chart = new Combo({
    el: document.getElementById("root"),
    xAxis: { value: ["Q1", "Q2", "Q3", "Q4"] },
    data: [
        { name: "销售额", type: "bar", value: [120, 160, 90, 140] },
        { name: "增长率", type: "line", value: [12, 20, 8, 16] }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "双线对比",
                        code: `import { Combo } from "@vislite/chart";

const chart = new Combo({
    el: document.getElementById("root"),
    xAxis: { value: ["Q1", "Q2", "Q3", "Q4"] },
    data: [
        { name: "线上", type: "line", value: [120, 150, 130, 170] },
        { name: "线下", type: "line", value: [80, 110, 95, 120] }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "双柱一线",
                        code: `import { Combo } from "@vislite/chart";

const chart = new Combo({
    el: document.getElementById("root"),
    xAxis: { value: ["Q1", "Q2", "Q3", "Q4"] },
    data: [
        { name: "线上销量", type: "bar", value: [120, 150, 130, 170] },
        { name: "线下销量", type: "bar", value: [80, 110, 95, 120] },
        { name: "环比增长", type: "line", value: [10, 18, 6, 22] }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    }
                ]
            }),

            heatmap: withCode({
                id: "heatmap",
                Class: "Heatmap",
                title: "Heatmap 热力矩阵图",
                category: "直角坐标",
                examples: [
                    {
                        name: "色阶矩阵",
                        code: `import { Heatmap } from "@vislite/chart";

const chart = new Heatmap({
    el: document.getElementById("root"),
    xAxis: { value: ["一", "二", "三", "四", "五"] },
    yAxis: { value: ["早", "午", "晚"] },
    data: [
        [12, 34, 22, 41, 28],
        [30, 18, 45, 25, 36],
        [22, 38, 29, 19, 33]
    ],
    tooltip: { show: true }
});`
                    },
                    {
                        name: "暖色色阶",
                        code: `import { Heatmap } from "@vislite/chart";

const chart = new Heatmap({
    el: document.getElementById("root"),
    xAxis: { value: ["一", "二", "三", "四", "五"] },
    yAxis: { value: ["早", "午", "晚"] },
    data: [
        [12, 34, 22, 41, 28],
        [30, 18, 45, 25, 36],
        [22, 38, 29, 19, 33]
    ],
    colors: ["#fff3e0", "#d9480f"],
    gap: 4,
    tooltip: { show: true }
});`
                    }
                ]
            }),

            pie: withCode({
                id: "pie",
                Class: "Pie",
                title: "Pie 饼 / 环形图",
                category: "饼与环形",
                examples: [
                    {
                        name: "实心饼图",
                        code: `import { Pie } from "@vislite/chart";

const chart = new Pie({
    el: document.getElementById("root"),
    data: [
        { name: "Android", value: 42 },
        { name: "iOS", value: 33 },
        { name: "Web", value: 18 },
        { name: "其他", value: 7 }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "环形图",
                        code: `import { Pie } from "@vislite/chart";

const chart = new Pie({
    el: document.getElementById("root"),
    isRing: true,
    data: [
        { name: "Android", value: 42 },
        { name: "iOS", value: 33 },
        { name: "Web", value: 18 },
        { name: "其他", value: 7 }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "玫瑰图",
                        code: `import { Pie } from "@vislite/chart";

const chart = new Pie({
    el: document.getElementById("root"),
    rose: true,
    data: [
        { name: "搜索", value: 38 },
        { name: "直链", value: 26 },
        { name: "社交", value: 22 },
        { name: "其他", value: 14 }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "半环 · 隐藏标签",
                        code: `import { Pie } from "@vislite/chart";

const chart = new Pie({
    el: document.getElementById("root"),
    deg: Math.PI,
    label: false,
    data: [
        { name: "直接访问", value: 46 },
        { name: "搜索引擎", value: 30 },
        { name: "社交媒体", value: 24 }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    }
                ]
            }),

            funnel: withCode({
                id: "funnel",
                Class: "Funnel",
                title: "Funnel 漏斗图",
                category: "饼与环形",
                examples: [
                    {
                        name: "转化漏斗",
                        code: `import { Funnel } from "@vislite/chart";

const chart = new Funnel({
    el: document.getElementById("root"),
    data: [
        { name: "访问", value: 1000 },
        { name: "注册", value: 620 },
        { name: "下单", value: 380 },
        { name: "支付", value: 260 }
    ],
    tooltip: { show: true }
});`
                    },
                    {
                        name: "原序排列",
                        code: `import { Funnel } from "@vislite/chart";

const chart = new Funnel({
    el: document.getElementById("root"),
    sort: false,
    label: true,
    data: [
        { name: "下单", value: 380 },
        { name: "访问", value: 1000 },
        { name: "支付", value: 260 },
        { name: "注册", value: 620 }
    ],
    tooltip: { show: true }
});`
                    },
                    {
                        name: "紧凑无标签",
                        code: `import { Funnel } from "@vislite/chart";

const chart = new Funnel({
    el: document.getElementById("root"),
    label: false,
    gap: 2,
    data: [
        { name: "曝光", value: 900 },
        { name: "点击", value: 520 },
        { name: "咨询", value: 210 },
        { name: "成交", value: 120 }
    ],
    tooltip: { show: true }
});`
                    }
                ]
            }),

            gauge: withCode({
                id: "gauge",
                Class: "Gauge",
                title: "Gauge 仪表盘",
                category: "饼与环形",
                examples: [
                    {
                        name: "进度仪表",
                        code: `import { Gauge } from "@vislite/chart";

const chart = new Gauge({
    el: document.getElementById("root"),
    data: 68,
    units: "%"
});`
                    },
                    {
                        name: "自定义量程",
                        code: `import { Gauge } from "@vislite/chart";

const chart = new Gauge({
    el: document.getElementById("root"),
    data: 156,
    min: 0,
    max: 200,
    units: "分",
    progressColor: "#7c5cff"
});`
                    },
                    {
                        name: "全环仪表",
                        code: `import { Gauge } from "@vislite/chart";

const chart = new Gauge({
    el: document.getElementById("root"),
    data: 76,
    min: 0,
    max: 100,
    beginDeg: -0.5 * Math.PI,
    deg: 2 * Math.PI,
    units: "%",
    progressColor: "#0ea5a4"
});`
                    }
                ]
            }),

            radar: withCode({
                id: "radar",
                Class: "Radar",
                title: "Radar 雷达图",
                category: "极坐标",
                examples: [
                    {
                        name: "双系列对比",
                        code: `import { Radar } from "@vislite/chart";

const chart = new Radar({
    el: document.getElementById("root"),
    xAxis: { value: ["速度", "攻击", "防御", "智力", "技巧", "耐力"] },
    data: [
        { name: "角色A", value: [80, 65, 70, 55, 72, 68] },
        { name: "角色B", value: [60, 82, 58, 75, 64, 70] }
    ],
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "单系列面积",
                        code: `import { Radar } from "@vislite/chart";

const chart = new Radar({
    el: document.getElementById("root"),
    xAxis: { value: ["攻击", "防御", "速度", "闪避", "命中", "暴击"] },
    data: [
        { name: "属性", value: [78, 62, 85, 55, 70, 66] }
    ],
    area: true,
    legend: { show: true },
    tooltip: { show: true }
});`
                    },
                    {
                        name: "固定量程 · 网格圈数",
                        code: `import { Radar } from "@vislite/chart";

const chart = new Radar({
    el: document.getElementById("root"),
    xAxis: { value: ["攻击", "防御", "速度", "闪避", "命中", "暴击"] },
    data: [
        { name: "新手", value: [55, 48, 62, 40, 58, 50] },
        { name: "老手", value: [82, 76, 88, 70, 80, 74] }
    ],
    max: 100,
    splitNumber: 5,
    area: false,
    legend: { show: true },
    tooltip: { show: true }
});`
                    }
                ]
            }),

            bar3d: withCode({
                id: "bar3d",
                Class: "Bar3D",
                title: "Bar3D 三维柱状图",
                category: "三维",
                examples: [
                    {
                        name: "三维分组柱",
                        code: `import { Bar3D } from "@vislite/chart";

const chart = new Bar3D({
    el: document.getElementById("root"),
    xAxis: { value: ["Q1", "Q2", "Q3", "Q4"] },
    data: [
        { name: "2025", value: [120, 160, 90, 140] },
        { name: "2026", value: [90, 130, 110, 160] }
    ],
    tooltip: { show: true }
});`
                    },
                    {
                        name: "隐藏坐标轴",
                        code: `import { Bar3D } from "@vislite/chart";

const chart = new Bar3D({
    el: document.getElementById("root"),
    xAxis: { value: ["A", "B", "C", "D", "E"] },
    data: [60, 95, 72, 110, 84],
    axes: false,
    tooltip: { show: true }
});`
                    }
                ]
            }),

            scatter3d: withCode({
                id: "scatter3d",
                Class: "Scatter3D",
                title: "Scatter3D 三维散点图",
                category: "三维",
                examples: [
                    {
                        name: "三维散点",
                        code: `import { Scatter3D } from "@vislite/chart";

const chart = new Scatter3D({
    el: document.getElementById("root"),
    data: [[2, 5, 3], [4, 8, 6], [6, 3, 8], [8, 9, 2], [3, 6, 5], [7, 4, 7], [5, 7, 4]],
    tooltip: { show: true }
});`
                    },
                    {
                        name: "类目系列映射",
                        code: `import { Scatter3D } from "@vislite/chart";

const chart = new Scatter3D({
    el: document.getElementById("root"),
    xAxis: { value: ["一月", "二月", "三月", "四月", "五月"] },
    data: [
        { name: "产品A", value: [42, 68, 55, 80, 62] },
        { name: "产品B", value: [30, 52, 74, 48, 66] }
    ],
    tooltip: { show: true }
});`
                    }
                ]
            })
        }
    };
})();
