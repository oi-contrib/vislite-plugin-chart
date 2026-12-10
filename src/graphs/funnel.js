import Canvas from "@vislite/canvas";

/**
 * 漏斗梯形段元素：上宽 topW、下宽 bottomW、高度 height，水平居中于 cx。
 */
export function registerFunnel() {
    Canvas.defineElement("ui-funnel-segment", function (attr) {
        const painter = this.painter;
        const { cx, y, topW, bottomW, height } = attr;
        painter.beginPath();
        painter.moveTo(cx - topW / 2, y);
        painter.lineTo(cx + topW / 2, y);
        painter.lineTo(cx + bottomW / 2, y + height);
        painter.lineTo(cx - bottomW / 2, y + height);
        painter.closePath();
        painter.fill();
    }, {
        cx: { type: "number", default: 0 },
        y: { type: "number", default: 0 },
        topW: { type: "number", default: 0 },
        bottomW: { type: "number", default: 0 },
        height: { type: "number", default: 0 }
    });
}
