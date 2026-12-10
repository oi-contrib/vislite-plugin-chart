import { ruler } from "vislite";
export { collectValues } from "./data.js";

/**
 * 由数值列表计算最小/最大值，含 0 兜底与单点兜底。
 * @param {number[]} values
 * @returns {{ min: number, max: number }}
 */
export function calcDomain(values) {
    let max = -Infinity;
    let min = Infinity;
    for (const v of values) {
        if (!isFinite(v)) continue;
        if (v > max) max = v;
        if (v < min) min = v;
    }
    if (!isFinite(max)) { max = 1; min = 0; }
    if (max === min) {
        max = max > 0 ? max * 1.1 : 1;
        min = min < 0 ? min * 1.1 : 0;
    }
    return { min, max };
}

/**
 * 生成均匀刻度值（包装 vislite ruler）。
 * @param {number} max
 * @param {number} min
 * @param {number} [count]
 * @returns {number[]}
 */
export function niceTicks(max, min, count = 4) {
    return ruler(max, min, count, {
        min: min > 0 ? 0 : undefined,
        max: max < 0 ? 0 : undefined
    });
}

/**
 * 计算与刻度网格严格对齐的数值域。
 * 网格坐标按 ticks 首尾均分，图形映射必须使用同一套 min/max，否则柱高/点位会与刻度线错位。
 * @param {number[]} values
 * @param {number} [count] 刻度大致数量
 * @param {{ zeroBase?: boolean }} [opt] zeroBase 为 true 时下限锚定 0（柱状/条形图惯例）
 * @returns {{ min: number, max: number, span: number, ticks: number[] }}
 */
export function calcAxisDomain(values, count = 4, opt = {}) {
    const zeroBase = !!opt.zeroBase;
    const raw = calcDomain(values);
    let ticks;
    if (zeroBase && raw.min > 0) {
        ticks = niceTicks(raw.max, 0, count);
        if (ticks.length && ticks[0] > 0) ticks = [0, ...ticks];
    } else {
        ticks = niceTicks(raw.max, raw.min, count);
    }
    if (!ticks.length) ticks = [raw.min, raw.max];
    const min = zeroBase && raw.min > 0 ? 0 : ticks[0];
    const max = ticks[ticks.length - 1];
    const span = (max - min) || 1;
    return { min, max, span, ticks };
}

/**
 * 线性映射：定义域 → 值域。
 * @param {number} domainMin
 * @param {number} domainMax
 * @param {number} rangeMin
 * @param {number} rangeMax
 * @returns {(v: number) => number}
 */
export function linearMap(domainMin, domainMax, rangeMin, rangeMax) {
    return function (v) {
        if (domainMax === domainMin) return rangeMin;
        const t = (v - domainMin) / (domainMax - domainMin);
        return rangeMin + (rangeMax - rangeMin) * t;
    };
}

/**
 * 钳制到区间。
 * @param {number} v
 * @param {number} min
 * @param {number} max
 */
export function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
}
