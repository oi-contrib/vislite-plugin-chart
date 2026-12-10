import { registerCoordinate } from "./coordinate.js";
import { registerLine } from "./line.js";
import { registerPieLabel } from "./pieLabel.js";
import { registerFunnel } from "./funnel.js";

/**
 * 注册全部自定义图形元素。入口显式调用，保证注册代码进入打包产物。
 */
export function registerElements() {
    registerCoordinate();
    registerLine();
    registerPieLabel();
    registerFunnel();
}
