/**
 * 内置循环色板。
 */
export const DEFAULT_COLORS = [
    "#4c9be8",
    "#3fc1c9",
    "#f5a623",
    "#9b8cf2",
    "#5ac86b",
    "#ef6f6c"
];

/**
 * 按数量循环取色；未传自定义色板时使用内置色板。
 * @param {number} count 颜色数量
 * @param {string[]} [custom] 自定义色板
 * @returns {string[]}
 */
export function loopColors(count, custom) {
    const palette = Array.isArray(custom) && custom.length ? custom : DEFAULT_COLORS;
    return Array.from({ length: Math.max(0, count) }, (_, i) => palette[i % palette.length]);
}

/**
 * 取单个系列颜色：优先系列自带色，其次按序号循环色板。
 * @param {number} index 系列序号
 * @param {string[]} palette 色板
 * @param {string} [own] 系列自带颜色
 */
export function seriesColor(index, palette, own) {
    return own || palette[index % palette.length];
}

/**
 * 解析颜色为 RGB 数组；无法解析返回 null。
 * @param {string} color
 * @returns {[number, number, number] | null}
 */
function parseRgb(color) {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color || "");
    if (m) {
        let hex = m[1];
        if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
        return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    }
    const rgb = /^rgba?\(([^)]+)\)$/.exec(color || "");
    if (rgb) {
        const p = rgb[1].split(/[\s,]+/).filter(Boolean).map(Number);
        return [p[0], p[1], p[2]];
    }
    return null;
}

/**
 * 两色线性插值，返回 rgb() 字符串。
 * @param {string} c1 起始色
 * @param {string} c2 结束色
 * @param {number} t 0~1
 */
export function interpolateColor(c1, c2, t) {
    const a = parseRgb(c1) || [232, 241, 251];
    const b = parseRgb(c2) || [27, 116, 184];
    const k = Math.min(1, Math.max(0, t));
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * 向白色方向提亮颜色；t 为混入白色的比例 0~1，0 不变、1 纯白。
 * 用于悬浮高亮：仅命中元素略微变亮，未命中元素保持原色。
 * @param {string} color
 * @param {number} [t=0.2]
 * @returns {string} rgb() 字符串；解析失败原样返回
 */
export function lightenColor(color, t = 0.2) {
    const rgb = parseRgb(color);
    if (!rgb) return color;
    const k = Math.min(1, Math.max(0, Number(t) || 0));
    const r = Math.round(rgb[0] + (255 - rgb[0]) * k);
    const g = Math.round(rgb[1] + (255 - rgb[1]) * k);
    const b = Math.round(rgb[2] + (255 - rgb[2]) * k);
    return `rgb(${r}, ${g}, ${b})`;
}

/**
 * 给颜色追加透明度；支持 #rgb / #rrggbb / rgb(a) 与命名色兜底。
 * @param {string} color
 * @param {number} alpha 0~1
 * @returns {string}
 */
export function withAlpha(color, alpha) {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color || "");
    if (m) {
        let hex = m[1];
        if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    const rgb = /^rgba?\(([^)]+)\)$/.exec(color || "");
    if (rgb) {
        const parts = rgb[1].split(/[\s,]+/).filter(Boolean);
        return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`;
    }
    return color;
}
