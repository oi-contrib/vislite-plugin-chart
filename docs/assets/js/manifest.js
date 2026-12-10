/**
 * 文档站导航与图表清单（数据驱动）。
 * - groups：左侧目录的普通分组与条目；file 指向 pages/ 下的 HTML 片段，anchor 为页内锚点。
 * - charts：11 个内置图表；stub 为 true 时 loader 渲染占位骨架（当前均已提供片段）。
 * 正式站可把本清单替换为构建期生成的 manifest，结构保持不变。
 */
(function () {
    window.DOCS_MANIFEST = {
        defaultId: "overview",

        groups: [
            {
                title: "开始使用",
                items: [
                    { id: "overview", title: "概览", file: "pages/overview.html" },
                    { id: "install", title: "安装与引入", file: "pages/overview.html", anchor: "install" },
                    { id: "first", title: "第一个图表", file: "pages/overview.html", anchor: "first" },
                    { id: "tree", title: "按需打包", file: "pages/overview.html", anchor: "tree" }
                ]
            },
            {
                title: "指南",
                items: [
                    { id: "guide-option", title: "配置模型", file: "pages/overview.html", anchor: "guide-option" },
                    { id: "guide-data", title: "数据格式", file: "pages/overview.html", anchor: "guide-data" },
                    { id: "guide-theme", title: "主题与配色", file: "pages/overview.html", anchor: "guide-theme" },
                    { id: "guide-event", title: "交互与事件", file: "pages/overview.html", anchor: "guide-event" }
                ]
            },
            {
                title: "图表",
                chartCategories: [
                    {
                        name: "直角坐标",
                        charts: ["bar", "line", "scatter", "combo", "heatmap"]
                    },
                    {
                        name: "饼与环形",
                        charts: ["pie", "funnel", "gauge"]
                    },
                    {
                        name: "极坐标",
                        charts: ["radar"]
                    },
                    {
                        name: "三维",
                        charts: ["bar3d", "scatter3d"]
                    }
                ]
            },
            {
                title: "API",
                items: [
                    { id: "api-methods", title: "实例方法", file: "pages/overview.html", anchor: "api-methods" },
                    { id: "api-events", title: "事件", file: "pages/overview.html", anchor: "api-events" },
                    { id: "api-types", title: "类型定义", file: "pages/overview.html", anchor: "api-types" }
                ]
            },
            {
                title: "帮助",
                items: [
                    { id: "help", title: "帮助与迁移", file: "pages/help.html" }
                ]
            }
        ],

        charts: {
            bar: {
                id: "bar", title: "Bar 柱状图", short: "Bar", category: "直角坐标",
                file: "pages/bar.html",
                desc: "分组并排 / 横向条形",
                meta: "直角坐标 · 分组并排 / 横向条形"
            },
            line: {
                id: "line", title: "Line 折线图", short: "Line", category: "直角坐标",
                file: "pages/line.html",
                desc: "平滑 / 阶梯 / 面积 / 拐点",
                meta: "直角坐标 · 平滑 / 阶梯 / 面积 / 拐点"
            },
            scatter: {
                id: "scatter", title: "Scatter 散点图", short: "Scatter", category: "直角坐标",
                file: "pages/scatter.html",
                desc: "值映射半径（气泡）",
                meta: "直角坐标 · 值映射半径（气泡）"
            },
            combo: {
                id: "combo", title: "Combo 柱线组合", short: "Combo", category: "直角坐标",
                file: "pages/combo.html",
                desc: "多系列混合 / 双轴预留",
                meta: "直角坐标 · 多系列混合 / 双轴预留"
            },
            heatmap: {
                id: "heatmap", title: "Heatmap 热力矩阵", short: "Heatmap", category: "直角坐标",
                file: "pages/heatmap.html",
                desc: "色阶映射 / 单元格高亮",
                meta: "直角坐标 · 色阶映射 / 单元格高亮"
            },
            pie: {
                id: "pie", title: "Pie 饼图", short: "Pie", category: "饼与环形",
                file: "pages/pie.html",
                desc: "环形 / 玫瑰 / 标签引导线",
                meta: "饼与环形 · 环形 / 玫瑰 / 标签引导线"
            },
            funnel: {
                id: "funnel", title: "Funnel 漏斗图", short: "Funnel", category: "饼与环形",
                file: "pages/funnel.html",
                desc: "排序 / 间隔 / 段内标签",
                meta: "饼与环形 · 排序 / 间隔 / 段内标签"
            },
            gauge: {
                id: "gauge", title: "Gauge 仪表盘", short: "Gauge", category: "饼与环形",
                file: "pages/gauge.html",
                desc: "轨道弧 / 指针 / 进度弧",
                meta: "饼与环形 · 轨道弧 / 指针 / 进度弧"
            },
            radar: {
                id: "radar", title: "Radar 雷达图", short: "Radar", category: "极坐标",
                file: "pages/radar.html",
                desc: "多边形网格 / 面积填充 / 多系列",
                meta: "极坐标 · 多边形网格 / 面积填充 / 多系列"
            },
            bar3d: {
                id: "bar3d", title: "Bar3D 三维柱", short: "Bar3D", category: "三维",
                file: "pages/bar3d.html",
                desc: "相机 / 光照 / 坐标轴",
                meta: "三维 · 相机 / 光照 / 坐标轴"
            },
            scatter3d: {
                id: "scatter3d", title: "Scatter3D 三维散点", short: "Scatter3D", category: "三维",
                file: "pages/scatter3d.html",
                desc: "固定大小 / 系列配色 / 拾取提示",
                meta: "三维 · 固定大小 / 系列配色 / 拾取提示"
            }
        }
    };
})();
