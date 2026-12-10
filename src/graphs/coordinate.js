import Canvas from "@vislite/canvas";

/**
 * 直角坐标系元素：数值网格 + 左侧刻度 + 底部类目轴。
 * 属性：x, y, width, height, categories, ticks, lineColor, textColor
 */
export function registerCoordinate() {
    Canvas.defineElement("ui-coordinate", function (attr) {
        const painter = this.painter;
        const lineColor = attr.lineColor || "#d8dee8";
        const textColor = attr.textColor || "#8a94a6";
        const ticks = attr.ticks || [];
        const categories = attr.categories || [];
        const { x, y, width, height } = attr;

        painter.config({
            strokeStyle: lineColor,
            fillStyle: textColor,
            fontSize: 11,
            lineWidth: 1,
            textAlign: "center",
            textBaseline: "top"
        });

        // 数值网格与左侧刻度
        if (ticks.length > 1) {
            const splitH = height / (ticks.length - 1);
            painter.config({ textAlign: "right", textBaseline: "middle" });
            for (let i = 0; i < ticks.length; i++) {
                const ty = y + height - splitH * i;
                if (i !== 0) {
                    painter.beginPath().moveTo(x, ty).lineTo(x + width, ty).stroke();
                }
                painter.fillText(formatTick(ticks[i]), x - 8, ty);
            }
        }

        // 底部类目标签与刻度短线
        if (categories.length > 0) {
            const splitW = width / categories.length;
            painter.config({ textAlign: "center", textBaseline: "top" });
            for (let i = 0; i < categories.length; i++) {
                const cx = x + splitW * (i + 0.5);
                painter.fillText(String(categories[i]), cx, y + height + 8);
                painter.beginPath().moveTo(x + splitW * i, y + height).lineTo(x + splitW * i, y + height + 5).stroke();
            }
        }

        // 主轴基线
        painter.config({ strokeStyle: lineColor });
        painter.beginPath().moveTo(x, y + height).lineTo(x + width, y + height).stroke();
    }, {
        x: { type: "number" },
        y: { type: "number" },
        width: { type: "number" },
        height: { type: "number" },
        categories: { default: [] },
        ticks: { default: [] },
        lineColor: { default: "#d8dee8" },
        textColor: { default: "#8a94a6" }
    });
}

function formatTick(v) {
    const num = Number(v);
    if (!isFinite(num)) return String(v);
    return Math.abs(num) >= 1000 ? num.toLocaleString("en-US") : String(Math.round(num * 100) / 100);
}
