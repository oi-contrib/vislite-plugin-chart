/**
 * 数值格式化：支持千分位；可被 option.tooltip.formatter / 轴 formatter 覆盖。
 * @param {number} value
 * @param {(v: number) => string} [formatter]
 * @returns {string}
 */
export function formatValue(value, formatter) {
    if (typeof formatter === "function") return formatter(value);
    if (!isFinite(value)) return String(value);
    const num = Number(value);
    return num.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
