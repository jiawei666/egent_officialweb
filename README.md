# egent 官网

`egent.yuanjiawei.me` 的静态单页：纯黑背景、终端配色、ASCII 字标。

## 本地预览

```sh
python3 serve.py
```

打开 <http://localhost:4173/>。`serve.py` 关闭了缓存，改完刷新即可。

## 部署

推到 `main` 即自动部署（GitHub `jiawei666/egent_officialweb` → Vercel 项目 `egent_officialweb`），
线上地址 <https://egent.yuanjiawei.me>。

```sh
git push origin main
```

没有构建步骤，Vercel 按静态目录发布。应急时也可以本地直传：

```sh
npx vercel --prod
```

域名 `egent.yuanjiawei.me` 托管在 Cloudflare，用 CNAME 指向 Vercel（关闭代理）。
改了 Vercel 项目后如果报 DNS 不匹配，重新跑 `npx vercel domains verify egent.yuanjiawei.me` 取新的 CNAME 目标。

## SEO

页面正文只有字标、一句话和三步安装，可索引文字全部集中在 `<head>`，不改视觉：

- `title` / `description` / `keywords` / `application-name`：中文关键词（coding agent、Golang、终端 AI 编程助手、CLI agent、ReAct、MCP 等）
- canonical、robots、`applicable-device`（百度）、Open Graph / Twitter Card + `assets/og.png`
- JSON-LD 的 `SoftwareApplication`：`applicationCategory`、`programmingLanguage`、`keywords`、
  `featureList`、`softwareRequirements`、npm `downloadUrl` 与 `codeRepository`

切语言时 `meta.title` / `meta.description` 会同步写回 `<title>`、`description` 与 OG 标签，
所以 `I18N` 里的这两条要带关键词，不要只写一句话。

`robots.txt` 放行全站并声明 sitemap；`sitemap.xml` 只有首页一条，改内容后记得更新 `lastmod`。
`assets/og.png`（1200×630）由 `assets/og.svg` 渲染，改文案后重新生成：

```sh
rsvg-convert -w 1200 -h 630 assets/og.svg -o assets/og.png
```

提交到各站长平台是手工步骤：Google Search Console 与 Bing Webmaster 提交
`https://egent.yuanjiawei.me/sitemap.xml`，百度搜索资源平台需要验证站点并提交同一份 sitemap。

## 结构

- `index.html` — 结构与文案
- `assets/styles.css` — 主题变量取自 `egent` 仓库 `ui/tui/theme.go` 的 CharmTone 配色
- `assets/app.js` — 字标动画、复制命令、中英文案（`I18N` 表）
- `assets/fonts/egent-logo.woff2` — 只含字标 8 个字符的 JetBrains Mono 子集（868 字节）
- `favicon.svg` — 三色字标标记

## 中英双语

默认中文（和静态 HTML 的 `lang` 保持一致，爬虫抓到的就是中文内容），右上角药丸可切到 EN，
选择记在 `localStorage` 的 `egent-lang`。不再按浏览器语言自动切换——那样 Googlebot 一类
`en-US` 的抓取环境会渲染出英文标题，中文查询就抓不到页面。
文案都在 `assets/app.js` 的 `I18N` 表里，HTML 上用 `data-i18n="key"` 标记文本、
`data-i18n-aria="key"` 标记 `aria-label`；新增文案两处都补一遍即可。
`meta.title` / `meta.description` 会在切语言时同步写回 `<title>`、`description` 与 OG 标签。

安装说明分三步，按实际顺序排：`01` 用 npm 安装 → `02` 用 `vim ~/.egent/config.json`
打开配置文件，在 `llm` 段填好 `api_key` 和 `base_url` → `03` 运行 `egent`。
每步的 `$` 命令行都有独立的复制按钮，复制出来的是可直接执行的命令；第二步的 JSON 只作参考，
不提供复制。

## 字标

文案在 `assets/app.js` 的 `ART` 里，与 `egent` 仓库 `ui/tui/welcome.go` 的
`welcomeWideLogo` 一致。动画流程：逐列绘制 → 停 2.6s → 擦除 → 空一拍，
参考 ghostty.org 的 ASCII 动画（同样是按帧播放字符艺术）。

字标只做自动轮播：不响应鼠标移动、悬停和点击；`prefers-reduced-motion` 下只显示静态字标。

改字符后需要重新生成子集字体，否则新字符会回退到系统字体。
