/**
 * 配置合并：普通对象深合并，数组与基本类型直接覆盖。
 * @param {object} defaults 默认配置
 * @param {object} [option] 用户配置
 * @returns {object} 合并后的新对象
 */
export function mergeOption(defaults, option) {
    const out = Object.assign({}, defaults);
    if (!option || typeof option !== "object") return out;

    for (const key of Object.keys(option)) {
        const value = option[key];
        if (
            value && typeof value === "object" && !Array.isArray(value) &&
            out[key] && typeof out[key] === "object" && !Array.isArray(out[key])
        ) {
            out[key] = mergeOption(out[key], value);
        } else if (value !== undefined) {
            out[key] = value;
        }
    }
    return out;
}

/**
 * 读取嵌套字段，兼容点路径（如 "xAxis.value"）。
 * @param {object} obj
 * @param {string} path
 * @param {any} [fallback]
 */
export function deepGet(obj, path, fallback) {
    if (!obj || !path) return fallback;
    const parts = String(path).split(".");
    let cur = obj;
    for (const part of parts) {
        if (cur == null || typeof cur !== "object" || !(part in cur)) return fallback;
        cur = cur[part];
    }
    return cur === undefined ? fallback : cur;
}
