/**
 * 文档站加载器（原型阶段）：
 * - 由 manifest 渲染左侧目录；
 * - hash 路由（#/<id>）解析条目，fetch 对应的 HTML 片段注入主内容区；
 * - 片段注入后重新执行代码着色、复制绑定、本页 TOC 构建与滚动高亮。
 * 正式站可把 hash 路由替换为 History API，片段与 manifest 结构保持不变。
 */
(function () {
    var manifest = window.DOCS_MANIFEST;
    var content = document.getElementById("doc-content");
    var tocBox = document.getElementById("page-toc");
    var sideNav = document.getElementById("side-nav");
    var mobileNavInner = document.getElementById("mobile-nav-inner");
    var drawer = document.getElementById("mobile-nav");
    var currentId = null;

    /* ------------------------------------------------------------ 条目解析 */

    function resolve(id) {
        var groups = manifest.groups || [];
        for (var i = 0; i < groups.length; i++) {
            var items = groups[i].items;
            if (!items) continue;
            for (var j = 0; j < items.length; j++) {
                if (items[j].id === id) return items[j];
            }
        }
        var chart = manifest.charts && manifest.charts[id];
        if (chart) {
            return {
                id: chart.id,
                title: chart.title,
                short: chart.short,
                category: chart.category,
                desc: chart.desc,
                file: chart.file,
                stub: chart.stub,
                chart: chart
            };
        }
        return null;
    }

    function currentRoute() {
        var hash = (location.hash || "").replace(/^#\/?/, "");
        return hash || manifest.defaultId;
    }

    /* ------------------------------------------------------------ 侧栏渲染 */

    function linkHtml(entry, extraClass) {
        var cls = "side-link" + (extraClass ? " " + extraClass : "");
        return '<a class="' + cls + '" href="#/' + entry.id + '" data-id="' + entry.id + '">' + entry.title + "</a>";
    }

    function renderSidebar() {
        var html = "";
        manifest.groups.forEach(function (group) {
            html += '<div class="side-group">';
            html += '<button class="side-group-title" type="button">';
            html += '<svg viewBox="0 0 12 12" fill="none"><path d="m3 4.5 3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
            html += group.title + "</button>";
            html += '<div class="side-links">';

            if (group.items) {
                group.items.forEach(function (item) {
                    html += linkHtml(item);
                });
            }

            if (group.chartCategories) {
                group.chartCategories.forEach(function (cat) {
                    html += '<span class="side-link is-sub">' + cat.name + "</span>";
                    cat.charts.forEach(function (cid) {
                        var chart = manifest.charts[cid];
                        if (chart) html += linkHtml(chart);
                    });
                });
            }

            html += "</div></div>";
        });
        sideNav.innerHTML = html;
        if (mobileNavInner) mobileNavInner.innerHTML = html;
    }

    function highlightSide(id) {
        [sideNav, mobileNavInner].forEach(function (box) {
            if (!box) return;
            box.querySelectorAll("[data-id]").forEach(function (link) {
                link.classList.toggle("is-active", link.getAttribute("data-id") === id);
            });
        });
    }

    /* ------------------------------------------------------------ 顶栏高亮 */

    var TITLE_TO_NAV = {
        "开始使用": "start",
        "指南": "guide",
        "图表": "charts",
        "API": "api",
        "帮助": "help"
    };

    // 由当前路由条目推断所属顶栏分组；图表族归到“图表”。
    function navKeyFor(id) {
        if (manifest.charts && manifest.charts[id]) return "charts";
        var groups = manifest.groups || [];
        for (var i = 0; i < groups.length; i++) {
            var items = groups[i].items;
            if (!items) continue;
            for (var j = 0; j < items.length; j++) {
                if (items[j].id === id) return TITLE_TO_NAV[groups[i].title] || null;
            }
        }
        return null;
    }

    function highlightTop(key) {
        var links = document.querySelectorAll(".header-nav a[data-nav]");
        links.forEach(function (link) {
            link.classList.toggle("is-active", link.getAttribute("data-nav") === key);
        });
    }

    /* ------------------------------------------------------------ 片段占位 */

    function stubHtml(entry) {
        var rest = entry.title.replace(new RegExp("^" + entry.short + "\\s*"), "");
        return (
            '<nav class="breadcrumb" aria-label="面包屑">' +
                '<a href="#/overview">首页</a><span class="sep">/</span><span>图表</span>' +
                '<span class="sep">/</span><span>' + entry.category + "</span>" +
            "</nav>" +
            "<h1><span class=\"class-name\">" + entry.short + "</span> " + rest + "</h1>" +
            '<p class="lead">' + entry.desc + "。</p>" +
            '<div class="callout warn">' +
                '<p class="callout-title">文档编写中</p>' +
                "<p>该图表已纳入 v2.0.0 清单，配置项、示例与 API 说明将随源码实现一并补齐；当前可在 <a href=\"./gallery.html\">示例广场</a> 查看缩略示意。</p>" +
            "</div>"
        );
    }

    function errorHtml(entry) {
        return (
            '<nav class="breadcrumb" aria-label="面包屑">' +
                '<a href="#/overview">首页</a><span class="sep">/</span><span>' + entry.title + "</span>" +
            "</nav>" +
            "<h1>" + entry.title + "</h1>" +
            '<div class="callout warn"><p>片段加载失败，请检查网络后刷新。</p></div>'
        );
    }

    /* ------------------------------------------------------------ 本页 TOC */

    function buildToc() {
        var headings = Array.prototype.slice.call(content.querySelectorAll("h2[id]"));
        if (!headings.length) {
            tocBox.innerHTML = "";
            return;
        }
        var list = headings.map(function (h) {
            return '<li><a class="toc-link" href="#' + h.id + '" data-target="' + h.id + '">' + h.textContent + "</a></li>";
        }).join("");
        tocBox.innerHTML = '<div class="toc-title">On this page</div><ul class="toc-list">' + list + "</ul>";
    }

    var tocScrollHandler = null;

    function bindTocScroll() {
        if (tocScrollHandler) {
            window.removeEventListener("scroll", tocScrollHandler);
            tocScrollHandler = null;
        }
        var links = Array.prototype.slice.call(tocBox.querySelectorAll(".toc-link"));
        if (!links.length) return;
        var headings = links.map(function (link) {
            return document.getElementById(link.getAttribute("data-target"));
        }).filter(Boolean);

        tocScrollHandler = function () {
            var pos = window.scrollY + 140;
            var current = headings[0];
            headings.forEach(function (h) {
                if (h.offsetTop <= pos) current = h;
            });
            links.forEach(function (link) {
                link.classList.toggle("is-active", link.getAttribute("data-target") === (current && current.id));
            });
        };
        window.addEventListener("scroll", tocScrollHandler, { passive: true });
        tocScrollHandler();
    }

    /* ------------------------------------------------------------ 复制绑定（委托） */

    function bindCopy() {
        content.addEventListener("click", function (event) {
            var btn = event.target && event.target.closest ? event.target.closest(".code-copy") : null;
            if (!btn) return;
            var card = btn.closest(".code-card") || btn.closest(".example-code");
            var pre = card && card.querySelector("pre[tag]");
            if (!pre) return;
            var text = pre.getAttribute("data-code") || pre.textContent;
            var done = function () {
                var label = btn.textContent;
                btn.textContent = "已复制";
                setTimeout(function () { btn.textContent = label; }, 1200);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done, done);
            } else {
                done();
            }
        });
    }

    /* ------------------------------------------------------------ 渲染流程 */

    function afterRender(entry, anchor) {
        currentId = entry.id;
        if (window.paintDocsCode) window.paintDocsCode(content);
        buildToc();
        bindTocScroll();
        document.title = entry.title + " · @vislite/chart";
        highlightSide(entry.id);
        highlightTop(navKeyFor(entry.id));
        window.scrollTo(0, 0);
        if (anchor) {
            var el = document.getElementById(anchor);
            if (el) setTimeout(function () { el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
        }
    }

    function loadPage() {
        var entry = resolve(currentRoute()) || resolve(manifest.defaultId);
        if (!entry) return;

        if (entry.stub || !entry.file) {
            content.innerHTML = stubHtml(entry);
            afterRender(entry, null);
            return;
        }

        fetch(entry.file, { cache: "no-cache" })
            .then(function (res) {
                if (!res.ok) throw new Error(res.status);
                return res.text();
            })
            .then(function (html) {
                content.innerHTML = html;
                afterRender(entry, entry.anchor);
            })
            .catch(function () {
                content.innerHTML = errorHtml(entry);
                afterRender(entry, null);
            });
    }

    /* ------------------------------------------------------------ 事件绑定 */

    function bindSidebar() {
        sideNav.addEventListener("click", function (event) {
            var title = event.target && event.target.closest ? event.target.closest(".side-group-title") : null;
            if (title) {
                title.closest(".side-group").classList.toggle("is-collapsed");
            }
        });

        tocBox.addEventListener("click", function (event) {
            var link = event.target && event.target.closest ? event.target.closest(".toc-link") : null;
            if (!link) return;
            var target = document.getElementById(link.getAttribute("data-target"));
            if (target) {
                event.preventDefault();
                target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    }

    /* ------------------------------------------------------------ 移动端抽屉 */

    function openNav() {
        if (!drawer) return;
        drawer.classList.add("is-open");
        drawer.setAttribute("aria-hidden", "false");
        document.body.classList.add("is-locked");
    }

    function closeNav() {
        if (!drawer) return;
        drawer.classList.remove("is-open");
        drawer.setAttribute("aria-hidden", "true");
        document.body.classList.remove("is-locked");
    }

    function bindDrawer() {
        if (!drawer) return;
        var toggle = document.querySelector(".mobile-toggle");

        if (toggle) {
            toggle.addEventListener("click", function () {
                if (drawer.classList.contains("is-open")) closeNav();
                else openNav();
            });
        }

        drawer.addEventListener("click", function (event) {
            var closer = event.target && event.target.closest ? event.target.closest("[data-close-nav]") : null;
            if (closer) {
                closeNav();
                return;
            }
            var link = event.target && event.target.closest ? event.target.closest(".side-link") : null;
            if (link) closeNav();
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeNav();
        });
    }

    function ready(fn) {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
        else fn();
    }

    ready(function () {
        renderSidebar();
        bindSidebar();
        bindDrawer();
        bindCopy();
        loadPage();
        window.addEventListener("hashchange", function () {
            closeNav();
            loadPage();
        });
    });
})();
