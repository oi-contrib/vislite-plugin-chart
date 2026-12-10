import Canvas from "@vislite/canvas";
import { rotate } from "vislite";

/**
 * 饼图引导线标签元素。
 * 属性：cx, cy, deg, r, label, hidden, textColor
 */
export function registerPieLabel() {
    Canvas.defineElement("ui-pie-label", function (attr) {
        if (attr.hidden) return;
        const painter = this.painter;
        const textColor = attr.textColor || "#8a94a6";
        const llp = attr.r * 0.005;

        const p1 = rotate(attr.cx, attr.cy, attr.deg, attr.cx + attr.r, attr.cy);
        const p2 = rotate(attr.cx, attr.cy, attr.deg, attr.cx + attr.r + 15 * llp, attr.cy);
        const flag = p1[0] > attr.cx ? 1 : -1;

        painter.config({ lineWidth: 1.5 * llp, strokeStyle: textColor });
        painter.beginPath().moveTo(p1[0], p1[1]).lineTo(p2[0], p2[1]).lineTo(p2[0] + flag * 15 * llp, p2[1]).stroke();

        painter.config({
            fillStyle: textColor,
            textAlign: flag === 1 ? "left" : "right",
            fontSize: Math.max(10, attr.r * 0.08),
            fontWeight: 400,
            textBaseline: "middle"
        });
        painter.fillText(attr.label, p2[0] + flag * 20 * llp, p2[1]);
    }, {
        cx: { type: "number" },
        cy: { type: "number" },
        deg: { type: "number" },
        r: { type: "number" },
        label: { default: "" },
        hidden: { default: false },
        textColor: { default: "#8a94a6" }
    });
}
