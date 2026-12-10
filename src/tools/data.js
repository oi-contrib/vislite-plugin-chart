/**
 * 数据归一化。
 * 支持两种入参形态：
 *  1. 单系列数值数组：`[120, 200, 150]`
 *  2. 多系列对象数组：`[{ name, value: number[], color? }]`
 *  3. 兼容饼/漏斗等单项格式：`[{ name, value: number }]`（value 为单值）
 *
 * @param {any} raw 原始 data
 * @param {any[]} [categories] 类目轴标签（xAxis.value）
 * @returns {{ categories: any[], single: boolean, series: Array<{ name: string, color: string|null, value: number[] }> }}
 */
export function normalizeData(raw, categories) {
    const list = Array.isArray(raw) ? raw : [];
    const empty = { categories: categories || [], single: false, series: [] };
    if (!list.length) return empty;

    // 形态 1：单系列数值数组
    if (typeof list[0] === "number") {
        return {
            categories: categories || [],
            single: true,
            series: [{ name: "系列1", color: null, value: list.map(Number) }]
        };
    }

    // 形态 2 / 3：对象数组
    const series = list.map((item, i) => {
        if (item && typeof item === "object") {
            const value = Array.isArray(item.value)
                ? item.value.map(Number)
                : [Number(item.value)];
            return {
                name: item.name || ("系列" + (i + 1)),
                color: item.color || null,
                type: item.type || null,
                value
            };
        }
        return { name: "系列" + (i + 1), color: null, value: [Number(item)] };
    });

    return { categories: categories || [], single: false, series };
}

/**
 * 收集所有数值，用于计算数值域。
 * @param {Array<{ value: number[] }>} series
 * @returns {number[]}
 */
export function collectValues(series) {
    const out = [];
    for (const s of series) {
        for (const v of s.value) {
            if (isFinite(v)) out.push(v);
        }
    }
    return out;
}
