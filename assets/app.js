(function () {
  "use strict";

  /* ---------------- 字标：终端逐列绘制 ---------------- */

  // 与 egent 仓库 ui/tui/welcome.go 的 welcomeWideLogo 一致。
  var ART = [
    "███████╗ ██████╗ ███████╗███╗   ██╗████████╗",
    "██╔════╝██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝",
    "█████╗  ██║  ███╗█████╗  ██╔██╗ ██║   ██║",
    "██╔══╝  ██║   ██║██╔══╝  ██║╚██╗██║   ██║",
    "███████╗╚██████╔╝███████╗██║ ╚████║   ██║",
    "╚══════╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝",
  ];

  // 行色与 TUI 欢迎页一致：primary ×2、secondary ×2、accent ×2。
  var COLORS = ["#6b50ff", "#6b50ff", "#ff60ff", "#ff60ff", "#68ffd6", "#68ffd6"];

  var CELL_W = 0.6; // 字符格宽（em）
  var ROW_H = 1.32; // 字符格高（em），等于字体行高
  var COLUMNS = 44;
  var FPS = 60;

  // 一个循环：画出来 → 停住 → 擦掉 → 空一拍
  var REVEAL_MS = 1500;
  var HOLD_MS = 2600;
  var CLEAR_MS = 420;
  var GAP_MS = 520;

  var canvas = document.querySelector(".logo__canvas");
  if (canvas) initialiseLogo(canvas);

  function initialiseLogo(canvas) {
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var source = document.createElement("canvas");
    var sourceCtx = source.getContext("2d");
    var particles = [];

    var width = 0;
    var height = 0;
    var dpr = 1;
    var fontPx = 0;
    var block = 3;

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var phase = "reveal";
    var phaseStart = 0;
    var frame = 0;
    var lastPaint = 0;

    function build() {
      var hostWidth = canvas.parentElement.getBoundingClientRect().width;
      if (!hostWidth) return;

      width = Math.max(180, Math.round(hostWidth));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      fontPx = width / (COLUMNS * CELL_W);
      height = Math.round(fontPx * ROW_H * ART.length);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.height = height + "px";

      source.width = canvas.width;
      source.height = canvas.height;
      sourceCtx.clearRect(0, 0, source.width, source.height);
      sourceCtx.font = '700 ' + fontPx * dpr + 'px "egent logo", monospace';
      sourceCtx.textBaseline = "alphabetic";

      var ascent = sourceCtx.measureText("█").actualBoundingBoxAscent;
      var rowHeight = fontPx * ROW_H * dpr;

      ART.forEach(function (line, index) {
        sourceCtx.fillStyle = COLORS[index] || COLORS[0];
        sourceCtx.fillText(line, 0, index * rowHeight + ascent);
      });

      block = Math.max(2, Math.round(2.5 * dpr));

      particles = sample(rowHeight);
      phase = "reveal";
      phaseStart = performance.now();
      lastPaint = 0;

      if (reduceMotion.matches) {
        paintStatic();
        return;
      }
      schedule();
    }

    function sample(rowHeight) {
      var data = sourceCtx.getImageData(0, 0, source.width, source.height).data;
      var result = [];
      var step = Math.max(1, Math.floor(block / 2));

      for (var y = 0; y < source.height; y += block) {
        for (var x = 0; x < source.width; x += block) {
          var ink = 0;
          var count = 0;

          for (var sy = 0; sy < block; sy += step) {
            for (var sx = 0; sx < block; sx += step) {
              var px = x + sx;
              var py = y + sy;
              if (px >= source.width || py >= source.height) continue;
              ink += data[(py * source.width + px) * 4 + 3];
              count += 1;
            }
          }

          if (!count || ink / count < 90) continue;

          var row = Math.min(COLORS.length - 1, Math.floor((y + block / 2) / rowHeight));
          // 对角线推进，比纯竖线更像终端在逐列绘制
          var columnOrder = (x + block / 2) / source.width;
          var rowOrder = (y + block / 2) / source.height;
          result.push({
            hx: x,
            hy: y,
            order: Math.min(1, columnOrder * 0.86 + rowOrder * 0.14),
            color: COLORS[row],
          });
        }
      }

      return result;
    }

    function phaseProgress(now) {
      var elapsed = now - phaseStart;

      if (phase === "reveal") {
        if (elapsed >= REVEAL_MS) return next("hold", now), 1;
        return ease(elapsed / REVEAL_MS);
      }
      if (phase === "hold") {
        if (elapsed >= HOLD_MS) return next("clear", now), 1;
        return 1;
      }
      if (phase === "clear") {
        if (elapsed >= CLEAR_MS) return next("gap", now), 0;
        return 1 - elapsed / CLEAR_MS;
      }
      if (elapsed >= GAP_MS) return next("reveal", now), 0;
      return 0;
    }

    function next(name, now) {
      phase = name;
      phaseStart = now;
    }

    function ease(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function tick(now) {
      frame = 0;

      if (now - lastPaint >= 1000 / FPS) {
        lastPaint = now;
        paint(phaseProgress(now));
      }

      if (!reduceMotion.matches) {
        frame = requestAnimationFrame(tick);
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function paintStatic() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0);
    }

    function paint(progress) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (var index = 0; index < particles.length; index += 1) {
        var p = particles[index];
        if (p.order > progress) continue;

        ctx.fillStyle = p.color;
        ctx.fillRect(p.hx, p.hy, block, block);
      }

      // 逐列绘制时的前沿光标
      if (progress < 1) {
        var cursorX = Math.round(progress * canvas.width);
        ctx.fillStyle = "rgba(104, 255, 214, 0.9)";
        ctx.fillRect(cursorX, 0, Math.max(2, block), canvas.height);
        ctx.fillStyle = "rgba(104, 255, 214, 0.16)";
        ctx.fillRect(cursorX - block * 3, 0, block * 3, canvas.height);
      }
    }

    var resizeTimer = 0;
    var observer = new ResizeObserver(function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(build, 140);
    });
    observer.observe(canvas.parentElement);

    reduceMotion.addEventListener("change", function () {
      if (reduceMotion.matches) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        paintStatic();
      } else {
        phase = "reveal";
        phaseStart = performance.now();
        schedule();
      }
    });

    document.fonts.load('700 100px "egent logo"', "█").then(build, build);
  }

  /* ---------------- 中英双语 ---------------- */

  var I18N = {
    zh: {
      "meta.title": "egent — Golang 实现的轻量 coding agent｜终端 AI 编程助手",
      "meta.description": "egent 是用 Golang 实现的轻量 coding agent，在终端里跑 ReAct 循环，调用文件、搜索与命令工具完成真实任务；会话用 SQLite 持久化，支持 OpenAI / Anthropic 兼容接口。",
      "nav.skip": "跳到安装方式",
      tagline: "Golang 实现的轻量 coding agent。",
      "panel.label": "安装与启动",
      "step1.title": "安装",
      "step2.title": "填写配置",
      "step2.note": "打开 ~/.egent/config.json，把 llm 段的 api_key 和 base_url 填上即可。",
      "step2.example": "配置示例",
      "step3.title": "启动",
      copy: "复制",
      "copy.install": "复制安装命令",
      "copy.config": "复制打开配置的命令",
      "copy.run": "复制启动命令",
      "copy.done": "已复制",
      "toast.copied": "已复制",
      "toast.failed": "复制失败，请手动选择",
      "about.title": "egent 是什么",
      "about.p1": "egent 是一个用 Go 写的轻量 coding agent，在终端里跑 ReAct 循环：模型决定下一步，egent 调用文件、搜索与命令工具执行真实操作，再把结果送回模型，直到任务完成。",
      "about.p2": "配置只需要一个 OpenAI 或 Anthropic 兼容的模型接口。会话用 SQLite 持久化，按 Tab 就能接着上次的对话继续；执行内核与终端界面分离，同一套循环也能嵌入其他 Go 程序。",
      "about.f1": "内置工具：读写文件、搜索代码、执行 shell 命令，再加会话持久化与上下文压缩。",
      "about.f2": "双提供商：OpenAI Responses API 与 Anthropic Messages API，流式响应归一化成同一套类型。",
      "about.f3": "可扩展：Agent Skills 按需加载，MCP 服务器提供的工具自动注册。",
      "about.f4": "非交互模式：egent -p \"<prompt>\" 不启动界面直接跑一轮，方便脚本与 CI 调用。",
      "faq.title": "常见问题",
      "faq.q1": "egent 怎么安装？",
      "faq.a1": "npm install -g @jiawei666/egent 即可，需要 Node.js 18 及以上。装完把 ~/.egent/config.json 里 llm 段的 api_key 与 base_url 填上，运行 egent 打开终端界面。",
      "faq.q2": "egent 支持哪些模型？",
      "faq.a2": "OpenAI Responses API 与 Anthropic Messages API 两类接口都能用，把 base_url 指向自己的兼容端点即可。",
      "faq.q3": "egent 只能在终端里交互使用吗？",
      "faq.a3": "不只能交互。egent -p 会不启动界面直接跑一轮，正文写标准输出，适合脚本、CI 与其他程序化调用；同一套循环也可以作为 Go 框架嵌进自己的程序。",
    },
    en: {
      "meta.title": "egent — a lightweight coding agent in Go",
      "meta.description": "egent is a lightweight coding agent in Go: a terminal ReAct loop that reads and edits files, searches code and runs shell commands, with SQLite-persisted sessions.",
      "nav.skip": "Skip to install",
      tagline: "A lightweight coding agent written in Go.",
      "panel.label": "Install and configure",
      "step1.title": "Install",
      "step2.title": "Configure",
      "step2.note": "Open ~/.egent/config.json and fill in llm.api_key and llm.base_url.",
      "step2.example": "Example config",
      "step3.title": "Run",
      copy: "Copy",
      "copy.install": "Copy install command",
      "copy.config": "Copy the command that opens the config",
      "copy.run": "Copy run command",
      "copy.done": "Copied",
      "toast.copied": "Copied",
      "toast.failed": "Copy failed, please select manually",
      "about.title": "What is egent",
      "about.p1": "egent is a lightweight coding agent written in Go. It runs a ReAct loop in your terminal: the model picks the next step, egent calls file, search and command tools to do the real work, then feeds the results back until the task is done.",
      "about.p2": "Configuration is a single OpenAI or Anthropic compatible endpoint. Sessions are persisted in SQLite and resume with Tab; the execution kernel is decoupled from the terminal UI, so the same loop can be embedded in other Go programs.",
      "about.f1": "Built-in tools: read and edit files, search code, run shell commands, plus persisted sessions and context compaction.",
      "about.f2": "Two providers: OpenAI Responses API and Anthropic Messages API, normalised into one set of streaming types.",
      "about.f3": "Extensible: Agent Skills load on demand, and MCP server tools register automatically.",
      "about.f4": "Non-interactive mode: egent -p \"<prompt>\" runs a single turn with no UI, handy for scripts and CI.",
      "faq.title": "FAQ",
      "faq.q1": "How do I install egent?",
      "faq.a1": "Run npm install -g @jiawei666/egent; Node.js 18 or newer is required. Then fill in llm.api_key and llm.base_url in ~/.egent/config.json and run egent.",
      "faq.q2": "Which models does egent support?",
      "faq.a2": "Both the OpenAI Responses API and the Anthropic Messages API work; point base_url at your compatible endpoint.",
      "faq.q3": "Is egent only usable interactively?",
      "faq.a3": "No. egent -p runs a single turn with no UI and writes the answer to stdout, which suits scripts, CI and other programmatic callers; the same loop can also be embedded in your own Go program.",
    },
  };

  var LANG_KEY = "egent-lang";
  var lang = readLang();

  // 默认中文：静态 HTML 就是中文，页面语言要跟 HTML 一致，
  // 否则 Googlebot 一类 en-US 的抓取环境会渲染出英文标题，中文查询就抓瞎。
  function readLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === "zh" || saved === "en") return saved;
    } catch (error) {
      // 隐私模式下 localStorage 不可用，忽略
    }
    return "zh";
  }

  function t(key) {
    var table = I18N[lang] || I18N.zh;
    var value = table[key];
    return value === undefined ? I18N.zh[key] || "" : value;
  }

  function setMeta(name, value) {
    var el = document.querySelector('meta[name="' + name + '"]');
    if (el) el.setAttribute("content", value);
  }

  function setMetaProperty(property, value) {
    var el = document.querySelector('meta[property="' + property + '"]');
    if (el) el.setAttribute("content", value);
  }

  function applyLang(next) {
    lang = next === "en" ? "en" : "zh";
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = t("meta.title");

    // 非浏览器可见的元信息也一起跟着切，社交卡片和搜索结果才不会语言混搭
    setMeta("description", t("meta.description"));
    setMetaProperty("og:title", t("meta.title"));
    setMetaProperty("og:description", t("meta.description"));
    setMetaProperty("og:locale", lang === "zh" ? "zh_CN" : "en_US");

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var value = t(el.getAttribute("data-i18n"));
      if (value) el.textContent = value;
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var value = t(el.getAttribute("data-i18n-aria"));
      if (value) el.setAttribute("aria-label", value);
    });

    document.querySelectorAll("[data-lang]").forEach(function (el) {
      var active = el.getAttribute("data-lang") === lang;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-pressed", active ? "true" : "false");
    });

    // 换语言时把复制按钮的临时状态收干净
    document.querySelectorAll(".copy").forEach(function (button) {
      if (button.dataset.resetTimer) clearTimeout(Number(button.dataset.resetTimer));
      delete button.dataset.resetTimer;
      button.classList.remove("is-copied");
    });

    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (error) {
      // 存不了就算了
    }
  }

  document.querySelectorAll("[data-lang]").forEach(function (button) {
    button.addEventListener("click", function () {
      applyLang(button.getAttribute("data-lang"));
    });
  });

  applyLang(lang);

  /* ---------------- 复制命令 ---------------- */

  var toast = document.querySelector(".toast");
  var toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 1600);
  }

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();

    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }

    document.body.removeChild(area);
    if (!copied) throw new Error("copy failed");
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        legacyCopy(text);
      });
    }
    return Promise.resolve().then(function () {
      legacyCopy(text);
    });
  }

  function markCopied(button) {
    var label = button.querySelector(".copy__text");
    if (button.dataset.resetTimer) clearTimeout(Number(button.dataset.resetTimer));

    button.classList.add("is-copied");
    if (label) label.textContent = t("copy.done");

    var timer = setTimeout(function () {
      button.classList.remove("is-copied");
      if (label) label.textContent = t("copy");
      delete button.dataset.resetTimer;
    }, 1600);

    button.dataset.resetTimer = String(timer);
  }

  document.querySelectorAll("[data-copy-command]").forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();

      var host = button.closest(".cmd") || button.closest("[data-copy]");
      var text = host ? host.getAttribute("data-copy") || "" : "";
      if (!text) return;

      copyText(text).then(
        function () {
          markCopied(button);
          showToast(t("toast.copied"));
        },
        function () {
          showToast(t("toast.failed"));
        }
      );
    });
  });
})();
