/**
 * @vislite/chart 类型定义
 * 11 个图表类具名导出；按需摇树，不提供深路径子入口。
 */

/* ---------------------------------------------------------- 通用类型 */

/** 图表事件载荷。 */
export interface ChartPayload {
    /** 事件类型：hover / click 等。 */
    type: string;
    /** 系列序号。 */
    seriesIndex: number;
    /** 数据项序号。 */
    dataIndex: number;
    /** 元素序号（2D 模板项序号）。 */
    elementIndex?: number;
    /** 名称（类目名 / 系列名 / 组合名）。 */
    name: string;
    /** 数值；三元组散点为 [x, y, z]。 */
    value: number | number[] | [number, number, number] | null;
    /** 当前项颜色。 */
    color: string;
    /** 3D 命中点坐标。 */
    point?: [number, number, number];
    /** 原始命中对象。 */
    origin?: unknown;
    /** 图例事件：系列名。 */
    seriesName?: string;
    /** 图例事件：各系列当前是否可见。 */
    selected?: Record<string, boolean>;
}

export type ChartEventName = "click" | "hover" | "legendselectchanged" | string;

/** 系列数据项。 */
export interface SeriesItem {
    name?: string;
    value: number | number[];
    color?: string;
    /** Combo 专用：该系列渲染类型。 */
    type?: "bar" | "line";
}

export interface TooltipOption {
    show?: boolean;
    /** 自定义提示内容；返回字符串或 `{ label, value }`。 */
    formatter?: (payload: ChartPayload) => string | { label?: string; value?: string | number };
}

export interface TitleOption {
    text?: string;
    subtext?: string;
    top?: number | string;
    left?: number | string;
    color?: string;
}

export interface LegendOption {
    show?: boolean;
    top?: number | string;
    left?: number | string;
    data?: string[];
}

export type ThemeMode = "light" | "dark" | "auto";

/** 2D 图表通用配置。 */
export interface CommonOption {
    /** 挂载容器。 */
    el: HTMLElement;
    /** 图表数据，形态随图表类型而定。 */
    data?: unknown;
    /** 自定义循环色板。 */
    colors?: string[];
    legend?: LegendOption;
    tooltip?: TooltipOption;
    title?: TitleOption;
    /** 主题：light / dark / auto（跟随系统）。 */
    theme?: ThemeMode;
    textStyle?: Record<string, unknown>;
    backgroundColor?: string | null;
    /** 横轴类目。 */
    xAxis?: { value?: Array<string | number> };
    /** 纵轴类目（热力图行类目）。 */
    yAxis?: { value?: Array<string | number> };
    animation?: { show?: boolean; duration?: number };
}

/** 3D 相机配置。 */
export interface CameraOption {
    projection?: "perspective" | "orthographic";
    fov?: number;
    distance?: number;
    alpha?: number;
    beta?: number;
    center?: number[];
}

/** 3D 灯光配置。 */
export interface LightOption {
    ambient?: number;
    intensity?: number;
    direction?: number[];
    color?: string;
}

/** 3D 鼠标轨道控制配置；传 `false` 整体关闭旋转与缩放。 */
export interface Controls3DOption {
    /** 总开关；默认 true。 */
    enable?: boolean;
    /** 拖拽旋转；默认 true。 */
    rotate?: boolean;
    /** 滚轮缩放；默认 true。 */
    zoom?: boolean;
    /** 旋转灵敏度（度 / 像素），默认 0.35。 */
    rotateSpeed?: number;
    /** 滚轮缩放灵敏度，默认 0.0012。 */
    zoomSpeed?: number;
    /** 最近视距（缩放下限）。 */
    minDistance?: number;
    /** 最远视距（缩放上限）。 */
    maxDistance?: number;
}

/** 3D 悬浮高亮配置。 */
export interface Hover3DOption {
    /** 是否启用命中元素提亮；默认 true。 */
    highlight?: boolean;
    /** 向白色混入的比例 0~1，默认 0.22；数值越大越亮。 */
    lighten?: number;
}

/** 3D 图表通用配置。 */
export interface Common3DOption extends CommonOption {
    camera?: CameraOption;
    light?: LightOption;
    /** 鼠标轨道控制（拖拽旋转 / 滚轮缩放）；默认开启。 */
    controls?: Controls3DOption | false;
    /** 悬浮命中元素高亮。 */
    hover?: Hover3DOption;
}

/** 图表实例公共方法。 */
export interface ChartInstance {
    /** 替换数据并重绘。 */
    setData(data: unknown): this;
    /** 局部合并配置并重绘。 */
    setOption(partial: Record<string, unknown>): this;
    /** 容器尺寸变化后手动重排。 */
    resize(): this;
    /** 切换某系列显隐，触发 legendselectchanged 并重绘。 */
    toggleLegend(seriesIndex: number): this;
    on(event: ChartEventName, cb: (payload: ChartPayload) => void): this;
    off(event: ChartEventName, cb?: (payload: ChartPayload) => void): this;
    /** 当前配置的深拷贝。 */
    getOption(): Record<string, unknown>;
    /** 当前原始数据。 */
    getData(): unknown;
    /** 销毁实例，解绑事件并释放画布。 */
    destroy(): this;
}

declare abstract class ChartBase implements ChartInstance {
    setData(data: unknown): this;
    setOption(partial: Record<string, unknown>): this;
    resize(): this;
    toggleLegend(seriesIndex: number): this;
    on(event: ChartEventName, cb: (payload: ChartPayload) => void): this;
    off(event: ChartEventName, cb?: (payload: ChartPayload) => void): this;
    getOption(): Record<string, unknown>;
    getData(): unknown;
    destroy(): this;
}

/* ---------------------------------------------------------- 图表配置 */

export interface BarOption extends CommonOption {
    /** 堆叠分组名（预留）。 */
    stack?: string;
    /** 横向条形。 */
    horizontal?: boolean;
    /** 圆角（预留）。 */
    radius?: number;
    /** 柱宽占类目槽比例。 */
    barWidth?: number;
    /** 百分比堆叠（预留）。 */
    percent?: boolean;
}

export interface LineOption extends CommonOption {
    /** 平滑曲线。 */
    smooth?: boolean;
    /** 阶梯折线。 */
    step?: boolean;
    /** 面积填充。 */
    area?: boolean;
    /** 显示拐点。 */
    showPoint?: boolean;
    lineWidth?: number;
    symbolSize?: number;
}

export interface ScatterOption extends CommonOption {
    /** 气泡模式：值映射半径。 */
    bubble?: boolean;
    symbolSize?: number;
    minRadius?: number;
    maxRadius?: number;
}

export interface ComboOption extends CommonOption {
    /** 未声明类型的系列默认渲染方式。 */
    defaultType?: "bar" | "line";
    lineWidth?: number;
    symbolSize?: number;
    barWidth?: number;
}

export interface HeatmapOption extends CommonOption {
    /** 色阶两端 `[from, to]`。 */
    colors?: string[];
    /** 格间隙 px。 */
    gap?: number;
}

export interface PieOption extends CommonOption {
    /** 环形。 */
    isRing?: boolean;
    /** 玫瑰图（半径按值映射）。 */
    rose?: boolean;
    /** 起始角度（弧度）。 */
    beginDeg?: number;
    /** 总角度（弧度）。 */
    deg?: number;
    /** 显示引导标签。 */
    label?: boolean;
}

export interface FunnelOption extends CommonOption {
    /** 按值降序排列。 */
    sort?: boolean;
    /** 段间隙 px。 */
    gap?: number;
    /** 段内标签。 */
    label?: boolean;
}

export interface GaugeOption extends CommonOption {
    min?: number;
    max?: number;
    /** 中心读数单位 / 标题。 */
    units?: string;
    beginDeg?: number;
    deg?: number;
    progressColor?: string;
}

export interface RadarOption extends CommonOption {
    /** 数值上限；缺省取数据最大值。 */
    max?: number | null;
    /** 网格层数。 */
    splitNumber?: number;
    /** 面积填充。 */
    area?: boolean;
    showPoint?: boolean;
}

export interface Bar3DOption extends Common3DOption {
    /** X/Z 方向占比 0–1。 */
    barWidth?: number;
    /** 是否显示坐标轴。 */
    axes?: boolean;
}

export interface Scatter3DOption extends Common3DOption {
    /** 散点直径（逻辑像素）。 */
    symbolSize?: number;
    axes?: boolean;
}

/* ---------------------------------------------------------- 图表类导出 */

export declare class Bar extends ChartBase {
    constructor(option: BarOption);
}

export declare class Line extends ChartBase {
    constructor(option: LineOption);
}

export declare class Scatter extends ChartBase {
    constructor(option: ScatterOption);
}

export declare class Combo extends ChartBase {
    constructor(option: ComboOption);
}

export declare class Heatmap extends ChartBase {
    constructor(option: HeatmapOption);
}

export declare class Pie extends ChartBase {
    constructor(option: PieOption);
}

export declare class Funnel extends ChartBase {
    constructor(option: FunnelOption);
}

export declare class Gauge extends ChartBase {
    constructor(option: GaugeOption);
}

export declare class Radar extends ChartBase {
    constructor(option: RadarOption);
}

export declare class Bar3D extends ChartBase {
    constructor(option: Bar3DOption);
}

export declare class Scatter3D extends ChartBase {
    constructor(option: Scatter3DOption);
}
