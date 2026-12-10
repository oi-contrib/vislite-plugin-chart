import Canvas from "@vislite/canvas";

/**
 * 折线 / 多边形 / 面积元素注册。
 */
export function registerLine() {
    // 折线元素：points 为 [[x, y], ...]；描边样式由 config 提供。
    Canvas.defineElement("ui-line", function (attr) {
        const points = attr.line || [];
        if (points.length < 2) return;
        const painter = this.painter;
        painter.beginPath();
        painter.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) {
            painter.lineTo(points[i][0], points[i][1]);
        }
        painter.stroke();
    }, { line: { default: [] } });

    // 通用闭合多边形元素：points 为 [[x, y], ...]，自动首尾闭合填充。
    Canvas.defineElement("ui-polygon", function (attr) {
        const points = attr.points || [];
        if (points.length < 3) return;
        const painter = this.painter;
        painter.beginPath();
        painter.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) {
            painter.lineTo(points[i][0], points[i][1]);
        }
        painter.closePath();
        painter.fill();
    }, { points: { default: [] } });

    // 面积填充元素：闭合多边形，points 为 [[x, y], ...]（不含底边闭合点）。
    Canvas.defineElement("ui-area", function (attr) {
        const points = attr.points || [];
        if (points.length < 3) return;
        const painter = this.painter;
        const baseY = attr.baseY;
        painter.beginPath();
        painter.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) {
            painter.lineTo(points[i][0], points[i][1]);
        }
        painter.lineTo(points[points.length - 1][0], baseY);
        painter.lineTo(points[0][0], baseY);
        painter.closePath();
        painter.fill();
    }, {
        points: { default: [] },
        baseY: { type: "number", default: 0 }
    });
}
