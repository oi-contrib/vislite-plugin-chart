const pkg = require("./package.json");
const pluginNodeResolve = require("@rollup/plugin-node-resolve");
const pluginCommonjs = require("@rollup/plugin-commonjs");

// 核心依赖外部化：本包只负责图表编排，不打包底层 canvas / renderer3d / vislite。
const external = [
    "@vislite/canvas",
    "@vislite/renderer3d",
    "vislite"
];

// UMD 产物对应的浏览器全局变量名。
const globals = {
    "@vislite/canvas": "Canvas",
    "@vislite/renderer3d": "VISLiteRenderer3D",
    vislite: "VISLite"
};

const banner = `/*!
 * ${pkg.name} v${pkg.version}
 * git+https://github.com/oi-contrib/vislite-plugin-chart.git
 */`;

module.exports = {
    input: "./src/index.js",
    external,
    plugins: [
        pluginNodeResolve(),
        pluginCommonjs()
    ],
    output: [
        {
            name: "Chart",
            file: "./dist/chart.js",
            format: "umd",
            globals,
            banner
        },
        {
            file: "./dist/chart.esm.mjs",
            format: "esm",
            banner
        },
        {
            file: "./dist/chart.cjs.js",
            format: "cjs",
            exports: "named",
            banner
        }
    ]
};
