# CHRIS / FIELD NOTES 项目交接文档

> 最后核对：2026-11-21（Asia/Shanghai）
>
> 目标：让新的开发者或大模型无需依赖历史聊天记录，即可安全地继续修改、验证和发布本项目。

## 0. 接手者先读这一段

这是一个已经在线运行的中文个人网站，不是静态演示。公开内容、后台、订阅邮件、评论、浏览量、SEO 和文章长图导出都连接着生产数据。

接手时必须遵守以下顺序：

1. 阅读本文件，尤其是“Git 与生产分支”“安全边界”“文章格式的三个渲染器”“长图规则”和第 22 节“变更记录”。
2. 在项目目录运行 `git status --short`，确认没有未识别的用户改动。
3. 运行 `git fetch origin main`，不要直接相信本地的 `origin/main` 引用。
4. 运行 `git log --oneline -15 origin/main`，对照第 22 节，确认最近的变化都已记录。
5. 从真实的远端 `main` 创建工作分支或工作树；不要强制推送本地 `deploy-sync` 的历史。
6. 修改前先定位现有实现，不要重复建设已经存在的功能。
7. 修改后至少运行 `npm run build`。
8. **在同一个提交中更新本文件**：受影响的章节（代码地图、技术债、规则等）同步修改，并在第 22 节追加一行变更记录。
9. 如果发布到生产，确认 `Vercel – chris-field-notes-web` 状态为 `success`，再检查真实域名。

### 0.1 给下一位 agent 的开场提示词

把下面整段复制给新的 agent（Codex、Cursor、Claude Code 等），只需把最后一行换成本次任务：

```text
项目目录：/Users/chris/Documents/Codex/2026-07-11/anti-gravity-anti-gravity/outputs/personal-os
GitHub：https://github.com/nkfandian/chris-field-notes（main 分支即线上生产）

开始前请按顺序做：
1. 在项目目录运行 git fetch origin main，然后完整阅读远端最新版的 PROJECT_HANDOFF.md（git show origin/main:PROJECT_HANDOFF.md），特别是第 0 节和第 22 节变更记录。
2. 运行 git log --oneline -15 origin/main，了解最近的修改。
3. 从 origin/main 新建分支或工作树再修改；不要在本地 deploy-sync 分支上开发，不要强推。

修改时遵守：
- 修改后运行 npm run build。
- 所有文章格式变更必须同时验证网页、订阅邮件和长图导出。
- 在同一个提交里更新 PROJECT_HANDOFF.md 的相关章节，并在第 22 节最上方追加一行变更记录。
- 推送到 main 会直接发布到线上；推送后确认 Vercel 部署（chris-field-notes-web）是 success。
- 不要在线上把测试文章设为"发布"，那样会给真实订阅者群发邮件。

这次的任务是：【在这里写你要改什么】
```

使用说明：

- **云端 agent（无法访问本机目录）**：把第一行换成“请克隆 https://github.com/nkfandian/chris-field-notes”，其余照用。
- **为什么读远端版本**：本地 `deploy-sync` 分支里的旧文件可能不是最新版（没有变更记录），必须以 `origin/main` 为准。
- **推送权限**：agent 所在环境需要登录有权限的 GitHub 账号（例如 `gh auth login`）才能推送。
- **收尾检查**：任务完成后确认第 22 节已追加变更记录，没有就让 agent 补上。

---

## 1. 项目身份与位置

| 项目 | 值 |
|---|---|
| 产品名 | `CHRIS / FIELD NOTES` |
| 线上域名 | <https://www.chrisreading.ink> |
| 域名注册商 | Cloudflare（2026-10-17 从 Namecheap 转入；转入完成后到期 2027-11-28） |
| DNS | Cloudflare（NS：colette.ns.cloudflare.com / marek.ns.cloudflare.com） |
| 域名收信 | Cloudflare Email Routing：根域 MX 为 route1/2/3.mx.cloudflare.net，catch-all 转发到站长 Gmail；发信仍走 Resend（`send.updates` 子域），不受影响 |
| GitHub | <https://github.com/nkfandian/chris-field-notes> |
| GitHub 默认分支 | `main` |
| 本机项目目录 | `/Users/chris/Documents/Codex/2026-07-11/anti-gravity-anti-gravity/outputs/personal-os` |
| 独立微信引流图目录 | `/Users/chris/Documents/Codex/2026-09-09/wo/wechat-subscribe-card` |
| Supabase project ref | `kdmhceaxcyimnaxfoswo` |
| Supabase 项目入口 | <https://supabase.com/dashboard/project/kdmhceaxcyimnaxfoswo> |
| 部署平台 | Vercel（同一提交会触发两个项目） |
| Vercel 项目 | 正式：`chris-field-notes-web`（绑定 chrisreading.ink 与 www）。旧项目 `chris-field-notes` 已于 2026-10-18 断开 GitHub、不再部署，最后一次部署只做跳转（见下） |

生产内容主要存在 Supabase，不在 Git 仓库。Git 中的 `lib/demo.js` 只是未配置 Supabase 时的回退内容。

---

## 2. 当前生产基线与 Git 特殊情况

### 2.1 生产基线：以实时核对为准

本文不写死“当前远端 `main` 是哪个提交”，因为每次提交都会让它过时。**生产基线永远是 GitHub 远端 `main` 的最新提交**，接手时用以下命令实时核对：

```bash
git fetch origin main
git log --oneline -15 origin/main
gh api repos/nkfandian/chris-field-notes/git/ref/heads/main --jq .object.sha
```

最近改了什么，看第 22 节“变更记录”和 `git log`。

本地 `deploy-sync` 分支的历史说明：

- 本地 `deploy-sync`（HEAD `8a805c4`）是一条独立的历史开发线，与远端 `main` 提交历史不同。
- 2026-10-02 时，它的文件树与远端 `08f8932`（`Strengthen author, category, and discovery SEO`）完全一致（tree `36fd534`）。
- 此后远端 `main` 新增的提交（见第 22 节）不在 `deploy-sync` 上。**不要在 `deploy-sync` 上继续开发**，一律从 `origin/main` 开分支。

历史不同的原因：此前发布使用 GitHub Git Data API，以远端 `main` 为父提交创建生产提交；本地保留了另一条连续开发历史。因此提交 SHA 不同。

### 2.2 接手时的安全 Git 做法

推荐：

```bash
cd /Users/chris/Documents/Codex/2026-07-11/anti-gravity-anti-gravity/outputs/personal-os
git status --short
git fetch origin main
git switch -c your-task-name origin/main
```

如果需要隔离工作，优先从 `origin/main` 创建新 worktree。

不要：

- 不要把本地 `deploy-sync` 直接强推到远端 `main`。
- 不要使用 `git reset --hard` 清除不认识的改动。
- 不要因为本地 `origin/main` 显示旧 SHA 就判断生产站点已回退；先 `fetch` 或调用 GitHub API 核对。

### 2.3 发布验证

推送远端 `main` 会触发 `Vercel – chris-field-notes-web`，成功才算发布完成。

旧项目 `chris-field-notes` 已断开 GitHub（2026-10-18），不再产生状态检查。它的 `chris-field-notes.vercel.app` 和正式项目的 `chris-field-notes-web.vercel.app` 都由 `next.config.mjs` 的 `redirects()` 308 跳转到 `www.chrisreading.ink`，避免重复收录。旧项目可在 Vercel 后台手动删除（不可撤销，删除前确认没有绑定域名）。

git 推送偶尔被网络重置时，可用 GitHub Git Data API 发布同一提交（先建 blob/tree，核对 tree 与本地一致，再建 commit 并 fast-forward `main`）。发布后至少检查：

```bash
curl -sSI https://www.chrisreading.ink/
curl -sS https://www.chrisreading.ink/robots.txt
curl -sS https://www.chrisreading.ink/sitemap.xml
curl -sS https://www.chrisreading.ink/feed.xml
```

---

## 3. 技术栈

| 层 | 技术 |
|---|---|
| Web 框架 | Next.js `15.5.29`，App Router；`sharp` 锁定 `0.35.5`、`postcss` 锁定 `8.5.23` 以修复生产依赖告警 |
| UI | React `19.2.7` / React DOM `19.2.7` |
| 数据与认证 | Supabase（Postgres、Auth、RLS、RPC） |
| Supabase 客户端 | `@supabase/ssr 0.6.1`、`@supabase/supabase-js 2.110.5` |
| 邮件 | Resend REST API |
| 二维码 | `qrcode-generator 1.4.4` |
| 分析 | Vercel Web Analytics（2026-10-18 起移除 GA4） |
| 部署 | Vercel + GitHub |
| 样式 | 原生 CSS，按页面拆分；无 Tailwind、无 CSS-in-JS |
| 内容格式 | 项目自定义的 Markdown 子集 |

当前本机曾验证的工具版本：Node `v23.11.0`、npm `10.9.2`。`package.json` 未锁定 Node engines；Vercel 的实际 Node 版本应在 Vercel 项目设置中核对。

仓库没有自动化测试脚本、ESLint 脚本或类型检查脚本；当前最低验证标准是完整生产构建。

---

## 4. 本地运行

```bash
cd /Users/chris/Documents/Codex/2026-07-11/anti-gravity-anti-gravity/outputs/personal-os
npm install
npm run dev
```

生产构建：

```bash
NEXT_TELEMETRY_DISABLED=1 npm run build
npm run start
```

如果缺少 Supabase 的两个公开环境变量，站点仍可启动，但公开页只显示 `lib/demo.js` 中的演示日志，书单和轨迹为空，后台无法保存。`/studio` 在未配置或未登录时 `initialPosts` 为 `[]`，不再下发演示日志；未配置时编辑器是空列表。

---

## 5. 环境变量

### 5.1 必需变量

| 变量 | 使用位置 | 是否可公开 | 说明 |
|---|---|---:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 浏览器与服务器 | 是 | Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 浏览器与服务器 | 是 | Supabase anon key；仍必须依赖 RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | 仅服务器 | **否** | 公共表单、浏览量、邮件、限流等服务端操作 |
| `RESEND_API_KEY` | 仅服务器 | **否** | 新日志自动推送、手动群发 |
| `NOTIFICATION_FROM` | 仅服务器 | 通常否 | Resend 已验证发件人，例如 `名称 <mail@domain>` |
| `COMMENTS_FROM` | 仅服务器 | 通常否 | 评论回复通知发件人；未设置时默认 `Chris <comments@chrisreading.ink>`（Resend 已验证域名） |
| `R2_ACCOUNT_ID` | 仅服务器 | **否** | Cloudflare 账户 ID（R2 S3 接口 endpoint 用） |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | 仅服务器 | **否** | R2 的 S3 API 令牌（需 Object 写权限） |
| `R2_BUCKET` | 仅服务器 | 是 | R2 图床桶名，例如 `chris-field-notes-images` |
| `R2_PUBLIC_URL` | 仅服务器 | 是 | 图床公网地址，例如 `https://img.chrisreading.ink`（需开公共访问 + CORS） |

### 5.2 运维与可选变量

| 变量 | 说明 |
|---|---|
| `CRON_SECRET` | **必须在 chris-field-notes-web 设置**（已设置）。Vercel Cron 每天调用 `GET /api/notifications` 时自动携带；未设置时该接口一律返回 401，定时重试不会运行 |
| `RATE_LIMIT_SALT` | 限流哈希盐；未设置时回退到 service role key |
| `INDEXNOW_KEY` | 可选；未设置时从服务端高熵密钥派生 |
| `GOOGLE_SITE_VERIFICATION` | Google 站点验证；代码内已有默认验证码 |
| `BING_SITE_VERIFICATION` | Bing 站点验证 |
| `BAIDU_SITE_VERIFICATION` | 百度站点验证 |
| `YANDEX_SITE_VERIFICATION` | Yandex 站点验证 |
| `YAHOO_SITE_VERIFICATION` | Yahoo 站点验证 |
| `SO_SITE_VERIFICATION` | 360 站点验证 |
| `SOGOU_SITE_VERIFICATION` | 搜狗站点验证 |
| `NAVER_SITE_VERIFICATION` | Naver 站点验证 |

本地 `.env.local` 目前只包含 Supabase URL 和 anon key。其余服务端密钥应从 Vercel 环境变量或安全的密码管理器获取。

严禁：

- 不要把 `SUPABASE_SERVICE_ROLE_KEY`、`RESEND_API_KEY`、`CRON_SECRET` 写入 Git、客户端代码或 `NEXT_PUBLIC_*` 变量。
- 不要在交接文本、日志、截图或工具输出中打印真实密钥。
- `.env.example` 目前不完整；它只列了 Supabase 公开变量和 GA。新增环境时以本节为准。

---

## 6. 产品结构

### 6.1 公开站点

| 路径 | 功能 | 关键文件 |
|---|---|---|
| `/` | 首页：首屏、微博（最近 2 条）、日志、书单、轨迹（订阅和留言在共用页脚里） | `app/page.js`、`app/home-client.js`、`app/home.css` |
| `/about` | 可抓取的作者/网站介绍页（SEO 作者页，导航里不再直接链接；文章署名 `rel=author` 和 Sitemap 仍指向它） | `app/about/page.js` |
| `/logs` | 全部日志、栏目筛选、年份筛选、10 篇/页分页与随机漫步入口 | `app/logs/page.js` |
| `/logs/random` | 随机跳转至一篇已发布日志 | `app/logs/random/route.js` |
| `/logs/[slug]` | 日志正文、分享、书籍关联、相关文章、评论 | `app/logs/[slug]/*` |
| `/weibo` | 微博（短内容时间流，支持点赞、原地展开评论与站长回复） | `app/weibo/*`、`app/components/weibo-feed.js`、`lib/weibo.js` |
| `/books` | 书单、筛选和短评 | `app/books/*` |
| `/trails` | 阅读轨迹列表 | `app/trails/page.js` |
| `/trails/[slug]` | 轨迹详情，连接日志、书和短注 | `app/trails/[slug]/page.js` |
| `/annual` | 年度盘点（按年份汇总日志篇数、字数、微博数与栏目分布） | `app/annual/*` |
| `/newsletter` | 往期通信归档（展示专刊群发与新日志推送历史） | `app/newsletter/*` |
| `/search` | 站内搜索与「问问档案」RAG 问答 | `app/search/*`、`app/api/ask/route.js` |
| `/privacy` | 隐私政策 | `app/privacy/*` |
| `/subscribe/confirm` | 旧版确认链接的兼容页（订阅已改为单次确认，新订阅不再发确认邮件） | `app/subscribe/confirm/*` |
| `/unsubscribe` | 退订 | `app/unsubscribe/*` |
| `/reset-password` | 后台管理员密码重置 | `app/reset-password/page.js` |

### 6.2 管理后台

| 路径 | 功能 |
|---|---|
| `/studio` | 日志编辑、格式工具、浏览量、图片导出 |
| `/studio/weibo` | 微博编辑与发布（无需标题，支持格式工具与 R2 传图，不触发订阅邮件群发） |
| `/studio/books` | 书单编辑 |
| `/studio/trails` | 轨迹编辑 |
| `/studio/site` | 首页标题、强调句、英文引语 |
| `/studio/about` | ABOUT 文本 |
| `/studio/comments` | 评论和留言审核；可回复主评论并邮件通知对方，文章显示标题并链接到原文 |
| `/studio/subscribers` | 订阅用户、手动群发和发送记录 |

Studio 使用 Supabase Auth 登录，并通过 `site_admins` + `is_site_admin()` 二次确认。并非任何已登录用户都能管理站点。未登录打开 `/studio` 只得到登录表单，`initialPosts` 为空数组，不会附带 `lib/demo.js`。文章与浏览量只在 `getSiteAdmin()` 确认管理员之后查询。

### 6.3 API 与机器入口

| 路径 | 调用方 | 功能 |
|---|---|---|
| `POST / DELETE /api/posts` | 管理员 | 创建/更新/删除日志、触发邮件、刷新缓存、通知 IndexNow |
| `POST / DELETE /api/weibo` | 管理员 | 创建/更新/删除微博、刷新首页与 `/weibo` 缓存、通知 IndexNow（不触发邮件群发） |
| `POST /api/weibo/like` | 公开 | 微博点赞，带 IP 限流（单条每 IP 24 小时 1 次，全局每小时 30 次） |
| `POST /api/uploads/sign` | 管理员 | 为编辑器“⤒ 上传图片”签发 5 分钟有效的 R2 直传地址（含 `ContentLength` 锁定）；浏览器再 PUT 到 `*.r2.cloudflarestorage.com`（CSP `connect-src` 已放行这一个域）。带来源检查和 2KB 请求体限制 |
| `POST /api/interactions` | 公开 | 提交评论或网站留言，默认 `pending`；10 分钟内完全相同的内容（kind / post_slug / email / body）只保存一次，重复提交返回 ok 不再入库 |
| `POST /api/studio/comments` | 管理员 | 通过 / 拒绝 / 删除 / 回复评论（同步触发对应文章 `revalidatePath`）；回复保存为 `parent_id` 指向原评论的子行并经 Resend 从 `comments@chrisreading.ink` 发邮件提醒 |
| `POST /api/subscribe` | 公开 | 新邮箱提交即生效；已退订邮箱只发送 24 小时有效的恢复确认邮件，不能直接激活 |
| `POST /api/subscribe/confirm` | 公开令牌页 | 兼容旧确认链接，并处理已退订邮箱的限时恢复确认 |
| `POST /api/unsubscribe` | 公开令牌页 | 退订并旋转管理令牌 |
| `POST /api/views` | 文章页 | 记录浏览量，带限流 |
| `POST /api/campaigns` | 管理员 | 向有效订阅者手动群发；客户端传固定 `campaignId`，逐人记录投递状态，中断后按同一 ID 重试 |
| `POST /api/notifications` | 管理员 | 重试未完成的新日志通知 |
| `GET /api/notifications` | Vercel Cron（`vercel.json`，每天 01:00 UTC） | Bearer `CRON_SECRET` 触发推送重试，并清理两天前的 `rate_limits` |
| `POST /api/indexnow` | 管理员 | 刷新路径并提交 IndexNow |
| `GET /api/og?title=...` | 公开 | 生成 1200×630 分享图 |
| `GET /feed.xml` | 公开 | RSS 2.0，最多 50 篇日志 |
| `GET /sitemap.xml` | 公开 | 动态 Sitemap，含栏目、日志图片、轨迹 |
| `GET /robots.txt` | 公开 | 抓取策略 |
| `GET /opensearch.xml` | 公开 | 浏览器站内搜索描述 |
| `GET /{key}.txt` | 搜索引擎 | IndexNow 所有权验证；由 `next.config.mjs` 的 rewrite 转到 `app/api/indexnow-key/[key]/route.js`（不要再用根目录动态路由，否则所有一级路径的 404 都会落到它） |

`next.config.mjs` 为所有页面设置 CSP、HSTS、COOP、Permissions-Policy 等安全头；Studio、令牌页和私有 API 带 `X-Robots-Tag: noindex`。CSP 来源以第 16.2 节为准：图片不再放行任意 `https:`，Supabase 连接只放行项目主机 `https://kdmhceaxcyimnaxfoswo.supabase.co`。

---

## 7. 代码地图

### 7.1 入口与公共基础

- `app/layout.js`、`app/fonts.css`：全站 metadata、结构化数据和字体变量。字体改由锁定版本的 Fontsource 包在构建时打包自托管，避免 Vercel 构建时调用 Google Fonts 失败；`Noto Serif SC Variable` 按 unicode-range 切片，`IBM Plex Mono` 只载入拉丁字重 400/500。访客不请求 Google Fonts，也不要在 CSS 里 `@import` 远程字体。
- `app/components/site-analytics.js`：只加载 Vercel Web Analytics（2026-10-18 起已移除 AdSense 与 Google Analytics，站点不再加载任何 Google 脚本）；后台和带令牌页面（`/studio`、`/reset-password`、`/subscribe/confirm`、`/unsubscribe`）一律不加载。
- `app/page.js`：用不读 Cookie 的公开客户端每 5 分钟重建首页；列表不取正文，只有结构化数据前 10 篇取正文。后台入口由 `site-header.js` 在有登录态时单独识别。
- `app/home-client.js`：首页首屏、日志筛选、书单与轨迹区块。
- `app/components/site-header.js` / `site-footer.js` / `site-chrome.css`：**所有公开页面共用**的顶部导航（含移动端菜单）和深色页脚（订阅、留言、站点链接）。页眉有 `id="top"` 供页脚返回顶部。新增公开页面时直接使用这两个组件，并给 `<main>` 加 `id="content"`（跳转链接用）。
- `app/components/about-modal.js`：导航和页脚里的“关于”打开弹窗，只显示后台“ABOUT 文本”那一段文字（读取前先显示 `lib/about.js` 的默认文字）；无 JS 时链接仍进入 `/about`。
- `app/not-found.js`：带共用页眉页脚的 404 页面。
- `lib/trails.js`：把轨迹节点汇总成“3 篇日志 · 10 本书”这类文字。
- `app/public-theme.css`：公开页面新版配色的统一覆盖层。
- `app/home.css`：首页完整布局；文件后半段有新版覆盖规则。
- `app/studio/studio.css`：后台布局和新版配色覆盖。
- `app/components/structured-data.js`：JSON-LD 输出。
- `app/components/logo.js`：品牌锁定组合。

### 7.2 数据与安全

- `lib/supabase/client.js`：浏览器 Supabase 客户端。
- `lib/supabase/server.js`：带 Cookie 的服务器客户端 `createClient()`（用于鉴权页面与接口）与不读 Cookie 的只读客户端 `createPublicClient()`（用于公开缓存页面）。
- `lib/supabase/admin.js`：service role 客户端；只能服务器使用。
- `lib/auth.js`：读取当前 Auth 用户并调用 `is_site_admin()`。
- `app/studio/page.js`：只有 `getSiteAdmin()` 返回管理员时才查询 `posts` / `post_views` / 未读气泡数并传入 `Studio`；未登录或未配置为 `[]`。
- `lib/security.js`：来源检查、请求大小限制、限流键、输入清理。
- `lib/resend.js`：Resend 发信封装（批量接口、幂等键、节流与 429 重试）。
- `supabase/schema.sql`：新环境完整初始化脚本，已包含最终安全策略。
- `supabase/migrations/*`：线上数据库的增量迁移历史。

### 7.3 内容与格式

- `app/studio/markdown-editor.js`：后台格式按钮和标记插入。
- `app/logs/[slug]/post-body.js`：网页端正文渲染（基于 `post-format.js` 的解析结果生成 React 元素）。
- `lib/post-format.js`：网页、邮件和长图**共用**的格式解析器。
- `lib/notifications.js`：新日志邮件内容和投递状态。
- `lib/email-template.js`：所有订阅邮件（新日志、手动群发）共用的版式与内联样式；改邮件外观只改这里。
- `lib/email-preview.js`：邮件 preheader/纯文本摘要。
- `app/studio/post-image-exporter.js`：Canvas 摘要图与全文图。

### 7.4 SEO

- `lib/seo.js`：域名、作者、站点 metadata 帮助函数。
- `app/layout.js`：全站基础 metadata 和 Website/Person/Organization JSON-LD。
- `app/sitemap.js`、`app/robots.js`、`app/feed.xml/route.js`。
- `lib/indexnow.js`、`lib/indexnow-client.js`。
- `SEO.md`：搜索引擎运维说明。

### 7.5 旧文件

早期静态版本 `index.html`、`script.js`、`styles.css` 已于 2026-10-18 从仓库删除（需要时可从 Git 历史找回）。

---

## 8. 数据库模型

完整定义见 `supabase/schema.sql`。新环境应直接执行该文件；已有环境按 `supabase/migrations/` 顺序应用缺失迁移。

### 8.1 表

#### `posts`

- `id uuid` 主键
- `slug text` 唯一，公开 URL 标识
- `title text`
- `domain text`：`decode | execute | deploy | trek | roots`
- `excerpt text`
- `body text`
- `thesis text`：**已停用**（2026-10-02 起“核心判断”功能全部移除）；列和历史数据保留，前台、后台和保存接口都不再读写
- `tools text`
- `status text`：`draft | published`
- `published_at date`
- `created_at`、`updated_at`
- `firebase_id text`：旧数据兼容
- `tags text[]`
- `notification_sent_at timestamptz`

#### `site_content`

- `key text` 主键
- `value jsonb`
- `updated_at`
- 已用 key：`home`、`about`

`home.value` 当前字段：

```json
{
  "hero_title": "面对复杂。",
  "hero_emphasis": "保持欢喜。",
  "hero_deck": "The theme of my life is complexity-through-joy."
}
```

`about.value` 当前结构：

```json
{"text": "..."}
```

#### `comments`

- 同时保存文章评论和首页留言。
- `kind`：`comment | message`
- `post_slug`：评论绑定文章；网站留言必须为空。公开提交接口会丢弃留言携带的伪造文章链接，数据库约束和公开 RPC 也会隔离留言。
- `name`、`email`、`body`
- `status`：`pending | approved | rejected`
- `reviewed_at`
- `parent_id uuid`：站长回复，指向原评论；删原评论时级联删除。回复行 `kind` / `post_slug` 与原评论一致，`name` 为 Chris，`email` 为 `comments@chrisreading.ink`，`status` 直接为 `approved`。
- 公开读取必须走 `get_public_comments()`，该 RPC 只返回 `kind='comment'` 且已通过的行，不返回邮箱；现同时返回 `parent_id`，前台按此把回复嵌套在原评论下显示。

#### `books`

- `title`、`author`、`cover_url`
- `status`：`Reading | Read | To Read`
- `rating`：0–5
- `review`
- `language`：`Chinese | English`
- `custom_lists text[]`
- `linked_post_slug`
- `sort_order`
- `firebase_id` 用于旧数据兼容。

#### `trails` / `trail_items`

- `trails`：`slug`、`title`、`summary`、`status`。
- `trail_items.item_type`：`post | book | note`。
- `reference_id` 保存文章 slug、书籍 UUID 或空值。
- `position` 控制顺序，`label` 和 `note` 用于展示。
- 公开轨迹页兼容旧 Firebase ID、UUID、slug 和标题匹配；新增数据应使用明确的 slug/UUID。

#### `subscribers`

- `email` 唯一。
- `status`：`pending | active | unsubscribed`。`pending` 只在历史数据中出现，新订阅直接为 `active`。
- `verified_at`：订阅生效时写入（单次确认，提交即写入）。推送只发给 `active` 且 `verified_at` 非空的人。
- `confirmation_token`：旧版确认令牌，仅兼容旧确认链接。
- `manage_token`：退订管理令牌，使用后旋转。
- `confirmation_sent_at`：旧版字段，已不再写入。
- `source`：例如 `website` 或历史 `firebase`。

#### 邮件与运维表

- `email_campaigns`：手动群发历史；新增 `preparing` 状态用于投递快照准备。
- `email_campaign_deliveries`：手动群发逐人投递状态，唯一键 `(campaign_id, subscriber_id)`；旧版历史不伪造逐人记录，不能按新逻辑安全重试。
- `email_deliveries`：每篇日志对每个订阅者的投递状态，唯一键 `(post_id, subscriber_id)`。
- `rate_limits`：服务端限流桶；每日定时任务删除两天前的记录。
- `post_views`：每篇文章总浏览量和最后访问时间。
- `site_admins`：后台管理员白名单，关联 `auth.users`。

### 8.2 权限模型

- 匿名用户只可读取已发布日志、公开书籍、已发布轨迹、`site_content` 的 `home`/`about`。`20261111_security_and_campaigns.sql` 已于 2026-11-12 在生产库执行，修复旧版 `site_content` RLS 调用匿名无权执行的 `is_site_admin()` 导致公开行返回 401；管理员通过单独的 `admin manages site content` 策略访问后台 key。
- 匿名用户不能直接读取 `comments`、`subscribers`、邮件、限流、管理员和浏览量表。
- 公开评论通过 `get_public_comments()` RPC 获取，且按 `kind='comment'` 限制，避免泄露邮箱、审核状态及私下留言。
- 浏览量写入通过 service role 调用 `record_post_view()`。
- 后台 CRUD 要求已登录且 `is_site_admin()` 为真。
- `rls_auto_enable()` 是 `ensure_rls` 事件触发器的 `SECURITY DEFINER` 函数；`20261112_restrict_rls_event_trigger.sql` 已于 2026-11-12 执行（迁移版本 `20261112000941`），撤销 API 角色的直接执行授权，保留数据库所有者执行权限。安全顾问仍会提示两个有意保留的可调用 definer 函数：公开评论 RPC 仅返回 `kind='comment'` 的已审核公开字段，管理员检查函数仅返回布尔值；`rate_limits` / `site_admins` 无 RLS 策略是有意拒绝直接访问。
- 初始化迁移会把最早创建的 Auth 用户写入 `site_admins`。新增管理员应显式插入其 `auth.users.id`，不要放宽 RLS 为“所有 authenticated”。

---

## 9. 日志编辑格式：必须同步三个渲染器

后台编辑器支持以下格式：

```md
## 二级标题
### 三级标题
**加粗**
*斜体*
~~删除线~~
`行内代码`
- 无序列表
1. 有序列表
> 引用
[链接文字](https://example.com)
![图片说明](https://example.com/image.jpg)
---

:::center
居中文字
:::

:::center-bold
居中加粗文字
:::
```

任何格式功能都必须同时修改和验证：

1. `app/studio/markdown-editor.js`：编辑器按钮/标记插入。
2. `app/logs/[slug]/post-body.js`：网页正文渲染（只负责把解析结果变成 React 元素）。
3. `lib/post-format.js`：三端共享的语义解析；新增语法首先改这里。
4. `lib/notifications.js`：邮件 HTML 输出。
5. `app/studio/post-image-exporter.js`：Canvas 长图绘制。

这是项目历史上最重要的回归点：曾经出现网页显示正常，但邮件和下载图片直接显示 Markdown 代码的问题。不要只修网页端。

2026-10-02 起网页端也改用 `post-format.js` 解析，三端共用同一套规则；不要再在 `post-body.js` 里写独立的正则解析。

URL 只允许 `http(s)`，正文链接额外允许 `mailto:`；不要放宽到 `javascript:` 或任意协议。

图注统一用 `lib/post-format.js` 的 `imageCaption()`：默认值“文章配图”、占位词（Alt、image、图片等）和文件名式说明（IMG_1234、Screenshot 2026…、微信图片_…）在网页、邮件、长图里都不显示。编辑器上传图片时插入 `![](地址)`，需要图注就在方括号里写。

网页正文配图与长图采用同一套“装裱”：`post-body.js` 输出 `figure > .photo-frame > .photo > img` + 可选 `figcaption`；样式在 `app/logs/[slug]/log.css`（米灰衬纸 16px / 手机 9px、细边线、偏移投影、`.photo::after` 暖白 `#faf5ec` 正片叠底；相框收紧到图片尺寸，图片最高 `min(70vh, 560px)` / 手机 62vh，竖图不变形）。改配图外观时网页和长图要一起改。

---

## 10. 长图导出规则（不可随意改变）

实现文件：`app/studio/post-image-exporter.js`。

用户明确要求：

- 正文不超过 2500 个字符：只生成一张全文图。
- 超过 2500 个字符：按每页最多 2500 字符拆分。
- 抬头横线下方不再显示栏目、日期和页码（2026-10-18 用户要求）；日期与页码挪到图片底部“日志原址”下方，只有多页长图显示页码并带单位，例如 `2026.09.10 · 02 / 05 页`；单页长图和摘要图只显示日期。
- 摘要图显示标题和摘要；全文长图只有第一张显示标题（不显示摘要），后续图片不重复标题。
- 切图不能截断同一行文字，也不能破坏行内加粗/斜体/链接等样式。
- 尽量在句号、问号、感叹号、分号、逗号或空格处分段。
- 避免 `，。！？；：、）》】」』…` 等标点出现在新行开头。
- 避免左括号、书名号、引号等停在上一行末尾。
- 中文、拉丁字母和数字必须处于同一基线；数字不能下沉。
- 多页输出打包成 ZIP；单页直接下载 PNG。

当前关键常量：

| 常量 | 值 |
|---|---:|
| Canvas 宽度 | `1080` px |
| 左右边距 | `72` px |
| 每页正文字符上限 | `2500` |
| 正文字号 | `46` px |
| 正文行高 | `82` px |
| 标题字号 | `82` px |
| 字体栈 | `Songti SC / STSong / Noto Serif SC / Georgia` |

不要把 Georgia 放到中文字体之前；Canvas 在同一行切换字体会导致数字基线和宽度异常。

正文图片会画进全文长图：以 `crossOrigin=anonymous` 加载（R2 图床已配 CORS；没有 CORS 的外链图片会加载失败并被跳过，不会污染 Canvas），单张 8 秒超时，同一地址只加载一次。

配图按“装裱在纸上的照片”绘制：米灰衬纸（`DEEP_PAPER`，四周 18px）+ 细边线 + 右下 10px 纸面投影，图片上叠一层暖白 `#faf5ec` 正片叠底，把纯白压成接近纸面的暖白（深色和彩色几乎不变）；有图注时在框下居中显示（最多两行）。图片在扣除衬纸和投影后的宽度内缩放，高于 640px 时按比例缩小宽度并居中（竖图不变形）。

间距规则：正文按“下一行基线”推进，图片和分隔线用 `BODY_TEXT_ASCENT`（38px）换算到可见边缘。第一页标题与正文之间的分隔线距标题末行和正文首行的可见间距相等（约 56px）；图片上下与文字的间距也约 56px。修改这些常量后必须实际生成长图检查。

---

## 11. 发布、邮件与订阅行为

### 11.1 发布日志

后台保存通过 `POST /api/posts`，不是直接在浏览器写 `posts` 表。

当文章状态为 `published` 且 `notification_sent_at` 为空时：

1. 保存文章。
2. 调用 `deliverPending()`。
3. 按 100 人一批，先在 `email_deliveries` 中**原子领取**投递（新行插入即领取；`failed` 行和超过 15 分钟的 `sending` 行通过条件更新领取），只给领取成功的人发送。
4. 通过 Resend 批量接口发送，每封带幂等键（文章 ID + 订阅者 ID）。
5. 按结果把每行更新为 `sent` 或 `failed`。
6. 全部成功后写入 `notification_sent_at`。
7. 刷新首页、日志索引和文章路径。
8. 提交文章、栏目、日志索引和首页到 IndexNow。

重要：把草稿第一次切换成“发布”会真实群发，不能拿生产订阅者做随意测试。测试邮件应使用隔离环境或明确的测试订阅者。

已发送文章后继续编辑，不会自动再次群发，因为 `notification_sent_at` 已存在。

防重复发送：保存期间按钮禁用；即使并发调用 `deliverPending()`（重复点击、两个 Vercel 项目的定时任务同时运行），原子领取也保证同一订阅者不会被两个请求同时发送。未完成的推送由每日 Vercel Cron 自动重试，也可以由管理员 `POST /api/notifications` 手动触发。

链接锁定：曾发布过的日志（`status='published'` 或 `notification_sent_at` 非空）不能修改 slug，`/api/posts` 会拒绝，后台输入框为只读。

### 11.2 邮件格式

- Resend 通过 REST API 调用。
- 新日志邮件支持标题、段落、加粗、斜体、删除线、行内代码、链接、列表、引用、居中、图片和分隔线。
- 邮件版式与网站**手机端日志页**一致：纸靛蓝色板，顺序为 栏目 → 标题 → “Chris · 日期” → 分隔线 → 正文 → “在网站阅读与评论 →”按钮 → 退订说明。正文里**不显示摘要**；摘要只作为收件箱预览文字（隐藏 preheader）。版心 600px，正文 16px / 行高 1.9。
- 纯文本版本为“标题 + 正文纯文字 + 链接”。最长的现有日志（约 1.1 万字）生成的邮件约 68KB，低于 Gmail 102KB 截断线；特别长的文章发布前可留意。
- 邮件带隐藏 preheader 和退订链接。
- `email_deliveries` 使重试具备幂等性：已经成功的订阅者不会重复发送。
- 手动群发（`/api/campaigns`）先每 100 人一组建立 `email_campaign_deliveries` 逐人状态，每次请求最多逐封处理 10 人并返回进度，浏览器继续请求直到没有可处理者；每封都使用固定 `campaignId` + 收件人 ID 的 Resend 幂等键，邮件日期固定为活动创建日。`pending`、显式重试范围内的 `failed` 与超过 15 分钟的 `sending` 行可重新领取；重试范围用同一个时间截点，避免本轮失败又立即无限重试。断网后用同一 ID 继续，历史没有逐人记录的旧活动不允许安全重试。发送前再次核对订阅状态和 `verified_at`，已退订或活动创建后重新订阅者标为 `skipped`。此功能依赖 `20261111_security_and_campaigns.sql`。

### 11.3 订阅生命周期

**单次确认（用户 2026-10-02 明确要求）**：输入邮箱即生效，不发确认邮件。

1. 用户提交邮箱。
2. 服务端为新邮箱新建 `active` 记录；历史 `pending` 记录也会激活。若该邮箱此前已退订，保持 `unsubscribed`，只向该邮箱寄送 24 小时有效的恢复确认链接；点击确认后才激活。
3. 下一篇新日志发布时开始收到邮件；每封邮件底部有退订链接。
4. 退订通过 `manage_token`，完成后旋转令牌。
5. 后台只能“停用”订阅，不能把已退订的人恢复；退订者只能本人在网站重新订阅。

所有情况返回同一句通用提示，不暴露某邮箱此前是否已订阅或退订。

已知取舍：新邮箱仍为单次订阅，任何人都能替别人的新邮箱订阅；每 IP 每小时 3 次、每邮箱每天 2 次限流。已退订邮箱现在必须由收件人确认恢复，防止他人绕过退订意愿。

---

## 12. 浏览量

- 文章页挂载 `PostViewTracker`，向 `POST /api/views` 提交 slug。
- API 按客户端与文章组合限流，目前每小时最多计数 24 次。
- 服务端使用 service role 调用 `record_post_view()`。
- 浏览总数存于 `post_views`。
- Studio 日志列表显示每篇浏览量，顶部显示总浏览量。
- 公开页面不展示浏览量。

---

## 13. SEO 现状

主要文件：`lib/seo.js`、`app/layout.js`、`app/sitemap.js`、`app/robots.js`、`app/feed.xml/route.js`。

已完成：

- 规范域名统一为 `https://www.chrisreading.ink`。
- 页面 canonical 和 `zh-CN` / `x-default` alternate。
- 全站 RSS alternate。
- 作者页 `/about`，含 `ProfilePage`、`Person`、`BreadcrumbList`。
- 文章 `BlogPosting`、作者链接、栏目链接、真实正文首图。
- 日志栏目独立 title/description 和 `CollectionPage`。
- Sitemap 包含栏目、文章、正文首图、书单、轨迹、作者页和隐私页。
- robots 排除 Studio、API、密码、确认和退订页。
- IndexNow 在后台内容变化后自动触发。
- Open Graph/Twitter 图片由 `/api/og` 动态生成。
- Google、Bing、百度、Yandex、Yahoo、360、搜狗、Naver 验证变量接口。

SEO 文案（2026-10-18 按实际内容重写）：
- 整站介绍 `SITE_DESCRIPTION`、首页标题 `HOME_TITLE`、关键词 `SITE_KEYWORDS` 都在 `lib/seo.js`；栏目页标题与介绍在 `app/logs/page.js` 的 `domainSeo`；书单、轨迹、关于页在各自 `page.js` 的 `metadata`。
- 这些文字**只用于 SEO**（meta、Open Graph、结构化数据、RSS、manifest），不得渲染到页面正文。`/about` 顶部显示的是后台 ABOUT 文本。
- 轨迹详情页的介绍由轨迹实际内容自动生成（简介 + “x 篇日志 · y 本书” + 前几个条目名），标题为“阅读轨迹：名称”。
- 文案应随内容变化更新：栏目内容方向变了（例如“跋涉”目前写的是身边普通人），要同步改 `domainSeo`。书单数量写“一百多本”而不写具体数字。

内容发布原则见 `SEO.md`。修改 metadata 时注意：Next.js 子页面的 `alternates` 会覆盖父级字段，所以自定义页面 metadata 必须显式保留 `types: RSS_ALTERNATES`。

SEO 不能保证即时流量。代码只负责可抓取、语义、内部链接和提交机制；长期效果仍依赖原创内容、外部链接、搜索需求和抓取周期。

---

## 14. 当前视觉系统

设计方向：纸张感、独立出版/编辑部气质、低饱和、避免常见 AI 紫蓝渐变与玻璃卡片。

### 14.1 主色

| Token | 色值 | 用途 |
|---|---|---|
| `--paper` | `#f4f0e7` | 主背景，旧纸米白 |
| `--paper-deep` | `#e9e1d4` | 次级纸张、区块背景 |
| `--ink` | `#27231e` | 深墨正文 |
| `--muted` | `#71695f` | 次级文字 |
| `--accent` / `--moss` | `#3f718c` | 纸靛蓝强调色 |
| `--accent-soft` | `#86a7b6` | 浅靛蓝线条 |
| `--line` | `#d2c8b8` | 纸张分隔线 |
| `--charcoal` | `#332e28` | 深色页脚 |

变量名 `--moss` 是历史遗留，现在实际代表蓝色。不要只为命名整洁而全局改名，除非完整搜索并验证所有页面、邮件和 Canvas。

### 14.2 字体

- 中文正文/标题：Fontsource 的 `Noto Serif SC Variable`，长图优先 `Songti SC`。
- 英文/数据/后台标签：`IBM Plex Mono`。
- 英文引语可使用 Georgia 作为衬线补充。

### 14.3 CSS 层叠注意事项

- `app/globals.css` 保留了早期绿色变量。
- `app/public-theme.css` 对公开页面作用域重新定义新版纸靛蓝变量。
- `app/studio/studio.css` 对 Studio 重新定义相同新版变量。
- `app/home.css` 前部仍有旧暗色首屏规则，文件后部的 `2026 public refresh` 区块覆盖为当前浅色版本。
- 修改首页时必须读完整个 `home.css`，否则很容易改到已被后文覆盖的规则。
- 页眉页脚的样式只在 `app/components/site-chrome.css`，自带色板变量，不依赖页面作用域；`globals.css` 里有一条针对所有 `footer` 元素的旧规则，`site-chrome.css` 已显式覆盖。

### 14.3.1 字号与标题规则（2026-10-02）

- 需要阅读的信息（作者、日期、栏目、评分、按钮、表单标签、说明文字）最小 12px；只有纯装饰的英文小标签（如 `VOL. 01`、`SCROLL TO READ`）可以更小。
- 中文标题不用负字间距（`letter-spacing: 0`），字重 700；页面标题统一 `clamp(2.2rem, 4vw, 3.2rem)`（手机 2.1rem），文章标题 `clamp(1.9rem, 3.4vw, 2.75rem)`（手机最大 2rem），文章正文 1.08rem / 行高 1.95（手机 1.02rem / 1.9）。文章页不显示摘要，标题下直接是署名和正文，所以标题不宜再放大。
- 文章页的正文、工具说明、分享、相关文章、评论共用同一列宽 `--log-col: 760px`；末尾区块标题约 1.35rem。

### 14.4 已确认的移动端要求

- 移动端首屏不显示“最新日志”纸张卡片；当前在 `max-width: 600px` 隐藏 `.hero-latest`。
- 601–960px 的平板首屏把最新日志卡片压成紧凑横向条，不再占据约 420px 高度；手机分类与书单的横向列表有滑动提示。
- 首屏不加入冗长说明句。
- 日志分类不单独占据首页一整屏。
- 书单与轨迹位于日志之后，并各自具有不同的信息结构。
- 订阅和留言区域保持紧凑。
- 微信图片避免小号说明文字，手机上必须直接可读。
- Studio 在手机端采用两行导航（品牌/退出 + 可横向滚动的功能入口）、横向记录列表和单列编辑表单；日志、书单点选记录后滚动到表单。正文格式按钮至少 44px，输入框保持 16px 字号，避免 iOS 自动放大；保存按钮在编辑表单内保持可见。修改后台功能时需检查 390px 宽度及键盘操作。
- 所有公开页面在 800px 以下使用同一个“菜单”下拉导航，链接点击区域至少 44px。
- 书单在 600px 以下是“小封面 + 文字”的紧凑列表，桌面端是封面网格；筛选按钮在手机上横向滑动，不吸顶。

---

## 15. 微信引流图片与分享资产

### 15.1 仓库内资产

目录：`public/share/`

- `subscribe-qr.png`：240×240
- `wechat-subscribe-cover.jpg`：900×383
- `wechat-subscribe-inline-v2.jpg`：900×600
- `wechat-cover-background.png`：1923×818
- 两个 SVG 排版源文件

这些是较早的绿黑配色版本，仍在生产仓库中。

### 15.2 最新独立版微信引流图

最新纸靛蓝版目前在仓库外：

```text
/Users/chris/Documents/Codex/2026-09-09/wo/wechat-subscribe-card/
├── index.html                 # 可编辑 HTML/CSS 源
├── subscribe-qr.png           # 原始二维码
└── wechat-subscribe-card.png  # 900×500 PNG 成品
```

配色：`#f4f0e7`、`#27231e`、`#3f718c`、`#d9e2e3`。文字为“面对复杂。保持欢喜。”和“扫码订阅作者个人网站”。

该最新版本目前没有复制到 `public/share`，也没有进入 Git 历史。如果下一步需要网站直接提供下载或替换旧微信素材，应明确选择目标文件名后再复制，并重新验证二维码。

---

## 16. 安全边界

### 16.1 绝对不能破坏的规则

- Service role key 永远不能进入客户端 bundle。
- 不能恢复“所有 authenticated 用户都是管理员”的旧策略。
- 评论公开读取不能直接 `select email,status`。
- 公共写入必须经服务器 API、origin 检查、长度限制和限流。
- 订阅确认、退订、密码重置页面必须 `noindex`。
- 后台和带令牌的页面不能加载任何第三方脚本（广告、统计）。从公开页进入后台必须整页跳转（普通 `<a>`，不要用 `next/link`），否则公开页已加载的脚本会留在后台。
- CSP 新增第三方域名时，只添加真实需要的最小范围。不要把 `img-src` / `media-src` 改回任意 `https:`，不要把 Supabase 连接改回 `*.supabase.co`，不要加回已删除的 Google Fonts、Analytics、AdSense 域名。
- 未登录或未确认管理员时，`/studio` 的响应不得包含文章列表（包括 `lib/demo.js`）。真实日志只在 `getSiteAdmin()` 成功之后查询。
- 删除或重命名公开 slug 前，要处理旧链接、轨迹引用、canonical、Sitemap 和 IndexNow。

### 16.2 当前防护

- RLS + 显式 `site_admins` 白名单。
- service role 仅服务器使用。
- 所有公开提交接口有大小限制。
- 订阅、评论、退订、浏览量有数据库限流。
- 公共表单含 honeypot 字段。
- 邮箱存在性使用通用响应。
- 安全响应头在 `next.config.mjs` 统一配置。当前 CSP 要点：
  - `script-src 'self' 'unsafe-inline'`，`script-src-attr 'none'`。`'unsafe-inline'` 暂时保留，原因见第 17 节，不要为了去掉它去加新的脚本域名。
  - `img-src` 与 `media-src` 同为 `'self' data: blob:`，再加上 `https://img.chrisreading.ink`（R2 公网图）、`https://m.media-amazon.com`（书单封面，Goodreads 图经此主机）、以及四篇旧日志各一张配图：`https://images.squarespace-cdn.com`、`https://www.macfound.org`、`https://static.themoscowtimes.com`、`https://ticket-2-ride.com`。这些外链不在仓库代码里，是 2026-11-01 对照线上页面得到的。之后新加外链图，要先改这里，否则浏览器不显示。
  - `connect-src` 为 `'self'`、`https://kdmhceaxcyimnaxfoswo.supabase.co`、`https://*.r2.cloudflarestorage.com`、`https://*.vercel-insights.com`。浏览器客户端的 Auth（`/auth/v1`）和 PostgREST（`/rest/v1`）都在项目主机的路径上，业务代码没有 `.channel()`，所以不放行 `*.supabase.co`。Realtime 若将来启用，WebSocket 也是同一主机的 `wss://kdmhceaxcyimnaxfoswo.supabase.co/realtime/v1`（只在 `subscribe()` 时连接）；CSP3 下该 `https://` 主机同时匹配 `wss://`。编辑器上传仍要 R2 通配，因为签名 URL 的账户子域不进仓库。Vercel 统计脚本实际 POST 到同源 `/_vercel/insights`，`*.vercel-insights.com` 是既有放行，不要再加别的统计域。
- HTML 邮件对用户内容转义，链接协议经过白名单。

---

## 17. 已知技术债与风险

1. **本地 `deploy-sync` 与远端提交历史不同**：必须从真实远端 main 开新分支，不要在 `deploy-sync` 上继续开发。
2. **没有自动化测试**：任何核心改动都依赖构建和人工回归。
3. **`.env.example` 不完整**：缺少 service role、Resend、cron、限流和站长验证变量。
4. ~~邮件仍保留旧绿色视觉值~~：已于 2026-10-17 统一为纸靛蓝，见 `lib/email-template.js`。
5. **样式文件包含历史覆盖层**：尤其 `app/home.css` 和 `app/globals.css`，不要只读文件前半段。
6. ~~格式解析有两套入口~~：已于 2026-10-02 统一到 `post-format.js`。
7. ~~正文图片只支持远程 URL~~：已于 2026-10-17 接入 Cloudflare R2 签名直传。
8. ~~长图暂不绘制正文图片~~：已于 2026-10-17 支持在全文长图中装裱绘制配图。
9. ~~Vercel 有两个部署项目~~：旧项目 `chris-field-notes` 已于 2026-10-18 断开 GitHub。
10. **发布动作会群发真实订阅者**：生产环境不能随意把测试文章设为 published。
11. **浏览量是总量计数，不是独立访客分析**：限流只抑制高频重复，不代表严格 UV。
12. ~~根目录旧静态站仍在 Git 中~~：已于 2026-10-18 删除。
13. ~~CSS 兼容性构建警告~~：已于 2026-10-02 修复，当前构建无警告。
14. **`script-src` 仍允许 `'unsafe-inline'`**：Next.js 15 App Router 在没有 nonce 时把 RSC flight 写进内联 `<script>`（`next` 的 `app-render/use-flight-response.js`）。`app/components/site-analytics.js` 还有一段内联 `window.va` 队列。CSP 是 `next.config.mjs` 里的静态头，仓库没有 middleware，无法按请求发 nonce；哈希也盖不住每次不同的 flight。若要去掉，应新增按请求 nonce 的 middleware，把 CSP 从静态头挪过去（两套 CSP 取交集，静态头里留下 `'unsafe-inline'` 等于没去掉），并确认公开页与 `/studio` 能水合。不要为此引入新的第三方脚本域名。
15. **生产迁移已执行**：2026-11-12 通过 Supabase 连接执行 `supabase/migrations/20261111_security_and_campaigns.sql`（迁移版本 `20261112000728`）。同一事务修复私下留言的公开读取边界、修复 `site_content` 匿名 401 并限制后台 key、创建手动群发逐人记录表。已验证公开 `home` 为 200、后台活动 key 为 `[]`、匿名读取投递表为 401、公开评论 RPC 为 200。此 SQL 包含并修正此前的 `20261111_site_content_rls.sql`，无需重复运行后者。

---

## 18. 修改后的回归清单

### 18.1 所有修改

- [ ] `git diff --check`
- [ ] `NEXT_TELEMETRY_DISABLED=1 npm run build`
- [ ] 无新增构建警告
- [ ] 桌面与移动端都检查
- [ ] 不泄露 `.env.local` 和服务端密钥

### 18.2 首页/视觉

- [ ] Chrome 实际截图检查，不只看代码
- [ ] 600 px 以下不显示首屏最新日志卡片
- [ ] 导航菜单可键盘操作（Esc 关闭）；当前栏目高亮
- [ ] 390px 宽度下所有公开页面没有横向滚动
- [ ] 书单、轨迹、订阅、留言没有异常占高
- [ ] 纸靛蓝色值在公开页与后台一致

### 18.3 日志格式

- [ ] 网页端加粗/居中/标题/列表/引用正常
- [ ] 邮件中不显示原始 Markdown 标记
- [ ] 摘要图和全文图格式一致
- [ ] 中文标点不出现在错误行首
- [ ] 数字和中文基线一致
- [ ] 2499/2500/2501 字符边界测试
- [ ] 多页只有第一页显示标题
- [ ] 多页页码和 ZIP 文件名正确

### 18.4 数据与权限

- [ ] 未登录不能进入 Studio 数据
- [ ] 非管理员 Auth 用户仍无管理权限
- [ ] 匿名用户看不到评论邮箱、订阅者、浏览量
- [ ] 评论默认 pending，审核后才公开
- [ ] 退订令牌使用后旋转；后台不能恢复已退订用户

### 18.5 发布与 SEO

- [ ] canonical 指向 `www.chrisreading.ink`
- [ ] RSS alternate 未被子页面 metadata 覆盖
- [ ] Sitemap 包含新路径并排除私有路径
- [ ] robots 无误
- [ ] Vercel 部署（chris-field-notes-web）成功
- [ ] 真实域名关键页面返回 200

---

## 19. 常用检查命令

```bash
# 项目状态
git status --short
git log -10 --oneline --decorate
git remote -v

# 生产构建
NEXT_TELEMETRY_DISABLED=1 npm run build

# 查找环境变量使用（不会读取变量值）
rg -n "process\.env\." app lib next.config.mjs

# 查找所有路由
find app -name 'page.js' -o -name 'route.js' -o -name 'layout.js' | sort

# 线上 SEO 基础检查
curl -sS https://www.chrisreading.ink/robots.txt
curl -sS https://www.chrisreading.ink/sitemap.xml
curl -sS https://www.chrisreading.ink/feed.xml

# GitHub 真实 main（已安装 gh 且已登录时）
gh api repos/nkfandian/chris-field-notes/git/ref/heads/main --jq .object.sha

# 当前提交的 Vercel 状态
sha=$(gh api repos/nkfandian/chris-field-notes/git/ref/heads/main --jq .object.sha)
gh api repos/nkfandian/chris-field-notes/commits/$sha/status
```

---

## 20. 数据与凭证不在本文中的原因

本文故意不包含以下敏感数据：

- Supabase anon key 的实际值
- Supabase service role key
- Resend API key
- Cron secret
- IndexNow 私钥
- 管理员邮箱和密码
- 订阅者邮箱
- 评论者邮箱
- 任何确认/退订令牌

这些不是“缺少的交接资料”，而是必须通过 Vercel、Supabase 或安全密码管理器按权限获取的秘密。其他大模型只需拥有项目目录和必要的环境权限，即可依据本文完成代码修改；涉及生产数据或外部发送时，再使用对应受控凭证。

---

## 21. 当前结论

截至 2026-11-12（数据库迁移已执行）：

- 线上站点已运行。
- 远端 `main` 是唯一的生产基线；本地 `deploy-sync` 只是历史开发线（见第 2.1 节）。
- 公共前端、Studio 和日志长图已经统一为纸张米白、深墨和纸靛蓝体系。
- SEO 作者页、栏目页、RSS、Sitemap、结构化数据和 IndexNow 已部署。
- 浏览量、新邮箱单次订阅、已退订邮箱邮件确认恢复、评论审核、逐人邮件投递状态和管理员白名单已在代码中实现；`20261111_security_and_campaigns.sql` 已执行并验证。逐人投递功能依赖代码与迁移同时在线，发布 main 后须核对 Vercel 部署成功。
- `20261112_restrict_rls_event_trigger.sql` 已执行并验证：`anon` / `authenticated` 无权直接执行，数据库所有者保有权限且事件触发器仍启用。Supabase 安全顾问另有既存提示：`pg_net` 扩展位于 public、Auth 泄露密码保护未开启；这两项尚未改动，调整前应检查平台依赖和后台 Auth 配置。
- 最新 900×500 微信引流图存在于独立工作目录，尚未并入网站仓库。

下一位接手者可以直接从本文的第 2、4、5、7、8、9、10、18、22 节开始工作，无需读取此前对话。

---

## 22. 变更记录

### 22.1 维护规则

- 每次修改项目，都在**同一个提交**中更新本文件：受影响的章节同步修改，并在下表追加一行。
- 新记录写在表格最上方（倒序）。
- 写清：日期、改了什么、为什么、接手者需要注意什么。提交 SHA 可选（同一提交内无法写入自身 SHA，可写上一条相关提交或留空，用 `git log` 对照）。
- 不在 Git 里的变化（Supabase 表结构/数据、Vercel 环境变量、仓库外素材）也必须记录在这里，因为它们不会出现在 `git log` 中。
- 只修改文档本身、不影响项目的提交，也简要记一行。

### 22.2 记录

| 日期 | 变更 | 原因 / 注意事项 |
|---|---|---|
| 2026-11-28 | 全站防批量扒站三层安全加固（提交 `cb5008e` + Supabase & Cloudflare 生产配置已全部生效）：①阻断前端 `ANON_KEY` 拖库：`lib/supabase/server.js` 加 `server-only` 并让 `createPublicClient()` 优先使用服务端 `SUPABASE_SERVICE_ROLE_KEY`，生产库已执行 `supabase/migrations/20261128_revoke_anon_scraping.sql` 收回 `anon` 对 `posts`/`weibos`/`books`/`trails`/`trail_items`/`site_content` 的全部表权限及 `get_public_comments` 执行权（实测拿前端公钥请求 `/rest/v1/posts` 已返回 `401 / 42501 permission denied`）；②新增全站边缘防爬中间件 `middleware.js`：拦截常见 AI 训练爬虫、商业采集器及 `python-requests`/`Scrapy`/`curl`/`wget`/无头浏览器等抓站工具（返回 403，放行正规搜索引擎与正常浏览器），并对内容路由施加单 IP 滑动窗口限流（常规 90 次/分钟、翻页与搜索 24 次/分钟，超限返回 429）；③收紧搜索与下线 RSS：`app/search/page.js` 每类结果最多展示前 20 条且剥离 `body` 字段；彻底删除 `app/feed.xml/route.js`（线上 `/feed.xml` 已返回 404）并清空 `RSS_ALTERNATES`；`app/robots.js` 明确禁止 `GPTBot`/`ClaudeBot`/`Bytespider`/`CCBot` 等 23 类爬虫；④Cloudflare 生产防护（不在 Git 中，已在控制台配妥）：确认 SSL/TLS 为 `Full` 后，将 `@` 与 `www` 两条记录由 `DNS only` 切为 `Proxied`（橙云代理，邮件与 `img` 图床记录未动）；开启 **Bot Fight Mode**；将 **AI Crawler Training** 策略设为 **Block**；新建并启用 WAF 速率限制规则 `Block Bulk Content Scraping`（`/logs`、`/weibo`、`/search`、`/books` 单 IP 10 秒超过 40 次直接拦截）。 | 三层防护全部上线并实测首页、`/logs`、`/weibo`、`/books`、`/about` 均正常返回 200。注意：今后排查缓存或连接问题时，留意 `@` 与 `www` 已接入 Cloudflare 橙云代理（真实客户端 IP 由 `cf-connecting-ip` 传入，代码已优先读取该头）。 |
| 2026-11-28 | 生产库历史日志与微博隐私巡检及脱敏清理（均在 Supabase 生产库直接执行，无代码改动）：①将 29 篇涉及真名反查（硕士论文致谢两篇）、已有 2026 脱敏重写版的 7 篇早期初稿（《六年 1–5》《进城的年轻人》《乡村生活 4》）、精确生日流水账、叮点时光十周年及早期报社住址/芒果台/南方日报实名实习/求职日记转为 `draft`（按用户要求保留 `wx-20200101`《前方有雾》公开不改）；②将 17 条涉及个人邮箱、真名微博号、`ddtimes`、《时间线》署名栏目、现居地 `Q校` 周边与出租房细节的微博转为 `draft` 并清理硬隐私文本；③对 17 篇保留公开的日志做局部脱敏（隐去宿舍门牌号、同学与主持人真名，切除 10 篇旧公众号文末的 `ddtimes@qq.com` 与推广尾巴）；④同步更新 `nankai-six-years` 与 `rural-field-notes` 两条阅读轨迹节点，消除指向已隐藏初稿的链接。 | 用户要求全面排查日志与微博中的个人隐私并按确认清单处理；所有隐藏条目均保留在后台草稿箱未删除。 |
| 2026-11-28 | 微调 `/about` 导览页文案与实时统计刷新：①去掉第 06 节「保持联系」中的 RSS 订阅介绍与按钮，仅保留邮件订阅与页脚留言；②将第 02 节书单导览中的「600 多本」改为「约 600 本」（`lib/about.js`、`app/books/book-prescription.js` 兜底文案同步调整）；③`app/about/page.js` 由 `revalidate=60` 改为 `dynamic='force-dynamic'`，使顶部日志篇数、书单总本数与已读本数、微博条数、轨迹条数每次打开均零延迟实时同步最新数量。 | 用户要求移除 RSS 说明、规范已读数量表述并确保新发内容立刻反映在顶部统计中。 |
| 2026-11-28 | 将「关于」从简短弹窗升级为独立可编辑精装导览页（`/about`）及后台可视化编辑器（`/studio/about`）：①`app/components/about-modal.js` 与 `site-header.js` 取消弹窗拦截，点击顶部/页脚「关于」直接进入 `/about` 并支持当前页高亮；②重写 `app/about/page.js` 与 `app/about/about.css`：展示开场自述、全站实时归档规模（日志/书单/已读/微博/轨迹实时计数）、左侧快速目录及按 `01`–`06` 优先级排列的纸靛蓝导览卡片（AI 作者对话 → 书单私人书方签与盲品一页 → 十八年日志与随机漫步 → 阅读轨迹与年度盘点 → 微博随记与全站搜索 → 保持联系），每张卡片附可直接点击跳转的快捷胶囊按钮；③升级 `lib/about.js`（`version:2` 结构化配置，自动平滑升级旧版文本）与 `/studio/about`（`app/studio/about/about-editor.js` + `POST /api/studio/about` 服务端保存并即时 `revalidatePath('/about')`），支持在后台随时可视化修改大标题、自述、各板块标题/正文、快捷按钮文字与链接、上下调整优先级顺序及增删板块。 | 方便首次到访读者按优先级体验全站核心功能，且所有文案与导览卡片均可在后台 `/studio/about` 随时调整。 |
| 2026-11-27 | 书单新增两大创意互动功能：「盲品一页」与「✦ 私人书方签 / 阅读品味对撞机」：①新增 `app/books/blind-page.js`（盲品一页书）：从已读且有深度短评的书目中随机洗牌抽卡，正面自动将书名与作者隐去为 `░░░` 只展示真实手记，点击「翻开封底」揭晓封面、书名、作者、评分、阅读年月、完整短评及关联日志/书架定位入口；②新增 `POST /api/book-rx`（`app/api/book-rx/route.js` + `next.config.mjs` `noindex` 头，复用 IP 限流与全局每日 AI 配额）与 `app/books/book-prescription.js`：访客输入爱读的书或近期困惑，与站长高分已读书池对撞，返回阅读同频度百分比、品味对撞评语与 3 本真实高分私藏书方（附站长原始短评），支持一键 Canvas 生成带二维码的 900px 纸靛蓝「私人书方签」PNG 卡片图下载分享；③`app/books/books-client.js` 与 `books.css` 顶栏加入「书架总览 / 盲品一页 / ✦ 私人书方签」切换并适配手机端，首页书单底部（`app/home-client.js`）同步提供「盲品一页 · ✦ 私人书方」快捷入口。 | 把千本静态书架转化为可交互、可盲品偶遇、可生成社交分享卡片的阅读体验。 |
| 2026-11-26 | 彻底修复 AI 问答超时退化与修正书单 64 本 `2025-11` 建站初始录入日期：①排查最新 `ask_logs` 发现提问《台湾之行有哪些最难忘的片段？》因 `gemini-2.5-flash` 默认开启内部思考（Thinking）耗时超 10s 及未声明函数时长上限而报错 `err_gemini-3-flash-preview` 退化为摘要；现给 `app/api/ask/route.js` 补上 `export const maxDuration=60`，对 `gemini-2.5-flash` / `gemini-2.5-flash-lite` 显式传 `thinkingConfig:{thinkingBudget:0}` 关闭慢思考（响应降至 2–3s），移除不稳定的 preview 模型并收紧单次检索上下文至 12 条精选；②生产库 `public.books` 中 68 本显示为 `2025-11` 的书，核实其中 64 本为 2025 年 11 月末初次建站手工录入时默认写入 `now()`（因全角冒号/标点差异未命中此前豆瓣同名修正），已逐一对照豆瓣导出、新浪微博及读书日志核实真实阅读日期并在生产库更新 `created_at`（仅保留《论语》批注、跑外卖、北魏平城时代、Zhou Enlai 4 本真实 2025-11 阅读书目）。 | 代码构建通过并推送 `main`；64 本书单真实阅读日期已在 Supabase 生产库直接修正生效。 |
| 2026-11-26 | 修复微博阅读计数、新增后台日志/微博检索、优化 AI 问答检索与稳定性：①微博计数修复：`app/components/weibo-feed.js` 上报阅读时显式传 `kind:'weibo'`，`app/api/views/route.js` 放开 `kind==='weibo'` 及 `sina-` 前缀识别（此前只认 `weibo-` 导致导入的 1,800+ 条 `sina-*` 历史微博全部错走日志计数函数、阅读量恒为 0），`app/studio/weibo/page.js` 对 `weibo_views`/`weibo_view_days` 补齐分批拉取；②后台编辑器检索：`app/studio/studio.js`（日志）与 `app/studio/weibo/weibo-editor.js`（微博）左侧栏新增实时检索框（支持标题/正文/日期/链接），微博列表同时改为 120 条起分页加载避免渲染卡顿；③AI 问答升级（`app/api/ask/route.js`）：排查后台 `ask_logs` 发现「有没有反复重读很多遍的书？」因 `http_503_gemini-flash-latest` 退化成摘要且被「很多」「的书」等噪声词拉偏检索，另发现旧文里「今年」「最近」在 2026 年被原样复用；现改用稳定模型序列（`gemini-2.5-flash` / `gemini-2.5-flash-lite` / `gemini-flash-latest`）并加 503/429 短重试，扩充中文停用词并新增「重读/何伟/红楼梦/非虚构/南开/台湾/乡村」同义词扩展，在 `systemPrompt` 增加【时间锚点铁律】（按文章真实日期换算「今年/最近」）与「宁缺毋滥、不硬凑无关片段」。 | 本地 `npm run build`（35/35）通过；微博历史条目在新访问后即会正常累计浏览量。 |
| 2026-11-23 | 「和 AI 作者对话」预设问题改为随机抽选（`app/search/ask-archive.js`）：扩充至 16 个涵盖书单、历史、行旅、写作、AI 观点的题库，每次进入或开启新对话随机抽取 5 个展示，并新增 `↻ 换一批` 按钮。 | 避免每次进入都只看到固定 5 个示例问题。 |
| 2026-11-23 | 后台「AI 对话记录」默认折叠回答正文（`app/studio/ask/ask-logs-client.js`）：每条记录默认只展示时间、模式、提问标题与一行回答预览（`展开回答（N 字）`），点击 `<details>` 后再展开完整 AI 回复、引用出处与删除按钮。 | 避免长回答平铺占满屏幕，方便一屏快速扫览多条访客提问。 |
| 2026-11-23 | 升级 AI 对话的著作权归属、多类型检索与文风对齐（`app/api/ask/route.js`）：①在送入模型的每条书单片段与高分书单背景中明确标注 `【Chris 读过的他人著作（书单短评，非 Chris 所著！）· 原书作者：XXX】`，并在 `systemPrompt` 新增【著作权与归属铁律】，彻底禁止把读过的他人著作说成「我在《某本书》里写了/记录了……」；②将每次交给模型的检索上下文从固定前 8 条扩展为均衡覆盖日志（最多 7）、书单（最多 5）、微博（最多 4）共 16 条（`selectDiverseSources`），日志片段加深为最多 3 段 / 950 字，并补充全站栏目分布概览；③新增【文风与表达铁律】，禁掉「第一、第二、第三」「总结起来」「你可以试着……」等 AI 说教/攻略体，对齐 Chris 本人平实、克制、有细节的随笔口吻。 | 根因：书单此前只标 `书单 · 已读` 且模型只拿前 8 条碎片，导致模型既容易把读过的书（如《Street of Eternal Happiness》）认领成作者本人著作，又易生成模板化说教答案。 |
| 2026-11-23 | 日志翻页手机端不再跨行：`app/logs/index.css` 的 ≤600px 媒体查询里加四条规则——`.logs-pagination{gap:.5rem;font-size:12px}`、`.page-numbers{flex-wrap:nowrap;gap:.15rem}`、页码/省略号/上下页按钮 `min-width:28px;min-height:34px;padding:0 .3rem`、`.page-step{white-space:nowrap}`。本地构建通过，构建产物中两条关键规则均已确认，本地 `/logs` 返回 200。 | 根因与书单（`e9d3bad`）、微博（`7d9799c`）翻页相同：`.page-numbers` 默认 `flex-wrap:wrap`、上下页文字无 `white-space:nowrap`，手机宽度不够时末页号掉行、上下页文字被拆行。经核查，全站带翻页的公开页只有三处——书单、微博、日志（/annual、/newsletter、/trails、/search 均无翻页），三处本地均已修好，待推送上线后生效。注意：仅改 ≤600px 手机端，桌面端不变；翻页逻辑（每页 10 篇、共 30 页）未动。 |
| 2026-11-23 | 微博翻页手机端不再跨行：`app/weibo/weibo.css` 的 ≤600px 媒体查询里加四条规则——`.weibo-pagination{gap:.5rem;font-size:12px}`、`.page-numbers{flex-wrap:nowrap;gap:.15rem}`、页码/省略号/上下页按钮 `min-width:28px;min-height:34px;padding:0 .3rem`、`.page-step{white-space:nowrap}`。本地构建通过，构建产物中两条关键规则均已确认，`/weibo` 返回 200。 | 根因与书单翻页（`e9d3bad`）相同：`.page-numbers` 默认 `flex-wrap:wrap`，手机宽度不够时末页号（如 91）掉到第二行；「上一页」「下一页」文字没有 `white-space:nowrap`，窄屏下被拆成两行（「← 上一 / 页」「下一页 / →」）。注意：仅改 ≤600px 手机端，桌面端不变；翻页逻辑（每页 20 条、共 91 页）未动。 |
| 2026-11-22 | 修复后台微博管理页计数卡在 1000 条：`lib/weibo.js` 的 `listAdminWeibos` 改为按 1000 条分批 `.range()` 拉取全量微博（突破 Supabase PostgREST 默认 1000 行上限），使 `/studio/weibo` 显示真实微博总数、点赞总数并可翻阅全部历史微博。 | 根因：未加 `.range()` 时 PostgREST 默认最多返回 1000 行，导致 1,813 条微博只显示 1000 条。 |
| 2026-11-22 | 全站安全、限额、搜索与归档加固（接手 Cortex 审查清单）：①`app/api/ask/route.js` 限流故障改为 fail-closed（限流服务报错直接返回 503，不再静默放行），每日 200 次全局 AI 配额改用 Supabase `enforceRateLimit` 原子计数，档案检索增加 60 秒实例缓存；②全站搜索与引用链接修复：`app/search/page.js` 改用分批拉取覆盖全量日志/书单/微博，`app/books/books-client.js` 支持 `#book-<id>` 自动切状态与页码并滚动展开，`app/weibo/page.js` 支持 `?focus=<slug>` 自动定位到对应分页；③隐私加固：`app/api/ask/route.js` 脱敏规则扩展到邮箱、手机号、身份证号并覆盖送入模型的背景与输出，`app/privacy/page.js` 补齐 AI 对话记录收集、用途、留存与删除说明；④邮件归档边界：`email_campaigns` 新增 `is_public`（默认 `false`），`app/newsletter/page.js` 仅展示 `is_public=true` 的专刊，后台群发表单新增勾选开关；⑤`app/api/book-cover/route.js` 禁止重定向、限制 5s 超时、校验 `image/*` 类型与 2MB 流式上限；⑥新增 `supabase/migrations/20261122_security_hardening.sql`，为 `rate_limits` 增加 `expires_at` 并更新 `check_rate_limit()` 与 `app/api/notifications/route.js` 清理逻辑，避免 10 年期微博浏览去重键被 2/8 天清理任务误删。 | 需在 Supabase 生产库执行 `supabase/migrations/20261122_security_hardening.sql`；另建议在 Supabase Auth 开启「泄露密码保护（Leaked Password Protection）」。 |
| 2026-11-22 | AI 对话答完后回到答案开头：`app/search/ask-archive.js` 里答案返回后不再滚到底部（`bottomRef`），改为用新增的 `answerRef` 把最新一条 AI 回答滚到视口顶部（`scrollIntoView({block:'start'})`）；`app/search/search.css` 给 `.ai-msg.is-assistant` 加 `scroll-margin-top:90px`，避免答案开头被 74px 高的吸顶导航遮住。本地构建通过，构建产物中已确认 `block:"start"` 与 `scroll-margin-top:90px`，`/search?mode=ask` 返回 200。 | 根因：答案返回后代码把页面滚到聊天区最底部（`bottomRef` 空 div），长答案的末尾落在视口里，读者想从头读得自己往上滑。注意：提问时滚到底部看「思考中」的那一下没动（答案未出时需要看到加载状态）；改的只是答案返回后的那一下，从「滚到底」改为「回到答案开头」。 |
| 2026-11-22 | AI 对话标题不再显示 ###：`lib/post-format.js` 的 `parseTextBlock` 改为：只要块的首行是 `#`/`##`/`###` 标题，就先把标题拆成 h1/h2/h3，再对剩余行递归解析；之前只有整块恰好一行时才认标题。本地构建通过，并用截图里那段原文实测：`### 1. 记录与观察：非虚构的视角` 紧跟正文（无空行）时，现正确解析为 h3 + 正文段落，不再把 ### 原样显示。 | 根因：AI 常生成「标题后紧跟正文、无空行」的写法，而解析器只在整块恰好一行时才认标题；标题与正文同属一块（多行）时，整块被当成段落，`###` 便原样显示。注意：`parsePostBlocks` 是网页、邮件、长图三端共用的解析器，本次改动同样修复了日志正文里「标题后无空行紧跟正文」的显示问题；正则本身未变（仍要求 `#` 后有空格），`#tag` 这类无空格写法不受影响。 |
| 2026-11-22 | AI 对话改用实时统计：`app/api/ask/route.js` 的 `callLLM` 新增 `liveStats` 参数，POST 里在取回全部日志/微博/书单后算出实时总数（日志篇数、微博条数、已读书本数）并随提示词一起传给模型，提示词里明确要求「回答数量类问题时一律以实时统计为准，不要引用检索片段或文章里提到的旧数字」。本地构建通过，构建产物中已确认「全站实时统计」规则，`/search?mode=ask` 返回 200。 | 根因：AI 被问「有多少篇日志」时，检索到的是文章正文里提到的旧数字（如某篇文章成文时写的 290 篇），便直接引用，而没有去数数据库里的实际条数；当前实际是 291 篇。之前模型手里根本没有实时总数，只能从文章文本里找数字。注意：①实时统计每次提问都现算（与本次检索同一批数据），不存在缓存滞后。②本地无 Gemini Key、无法实测 AI 回答的变化，线上生效后需再问一次「有多少篇日志」验证。 |
| 2026-11-22 | 后台导航手机端改为两行网格：`app/studio/studio.css` 的 ≤800px 媒体查询里，导航改为首行左 C/ STUDIO、右退出，次行 9 个入口排成 3 列 × 3 行网格全部可见（`display:grid;grid-template-columns:repeat(3,1fr);overflow-x:visible`），入口最小高 44px、居中显示、加 `touch-action:manipulation`；每 3 个去右边框、末行去下边框以免边框重叠。本地构建通过，构建产物中三条新规则均已确认，`/studio` 返回 200。 | 根因有两个：①入口容器是 `display:flex;overflow-x:auto` 的横向滚动条，9 个入口一行放不下、要左滑才看得到后三个；②手机上点横向滚动容器里的链接时，浏览器常把第一次点按当作滚动手势的开始而吞掉，导致点后没反应、要反复点。改后不再横向滚动、入口都是 44px 高的整块可点区域，点按直接触发跳转。注意：仅改手机端（≤800px）布局，桌面端三栏（标志｜入口｜退出）不变；入口顺序与未读气泡逻辑未动。 |
| 2026-11-22 | AI 对话加「归属铁律」：`app/api/ask/route.js` 的 systemPrompt 新增一条铁律——检索片段来自 Chris 的文章，但文章里写的不全是他本人的经历，很多是他在文章中记录、采访或描写的他人经历（笔下人物、受访者、故事主角）；只有明确是作者本人的第一人称经历时才可用「我」表述，凡是他人的人生经历、遭遇与言行一律不得说成是「我」做过、经历过的事，必须明确归属到那个人身上（如「我在文章里写过一位……」）；无法确定时宁可归属到文章/人物身上，也不要用第一人称认领。本地构建通过，`/search?mode=ask` 返回 200，构建产物中已确认新规则。 | 根因：AI 对话被读者问到年龄、地域时，把文章里写到的他人经历（年轻时在劳务市场奔波、为几百块中介费讨价还价、开饭店、卖零件、被邻居视为「扶不上墙的烂泥」等）当作作者本人的第一人称经历来讲，属于引用错误。系统提示词之前只要求「像作者本人一样对话」「不要编造原文之外的事实」，没有区分「作者本人经历」与「文章中他人的经历」，模型便把检索到的他人经历认领为「我」。注意：①此修复只改提示词，三个模型（Gemini/OpenAI/Anthropic）共用同一份 systemPrompt，一次改动全生效。②本地无 Gemini Key、无法实测 AI 回答的变化，线上生效后需用原问题再问一次验证；若仍有认领他人经历的情况，需再收紧提示词或给检索片段加「作者本人/他人」标注。 |
| 2026-11-22 | 首页四个栏目小标全部加上数字：微博改为 `TWEETS / {weiboCount} POSTS`、最新日志改为 `LOGS / {posts.length} ENTRIES`，与书单（`THE SHELF / N VOLUMES`）、轨迹（`ROUTES / N PATHS`）一致。`app/page.js` 新增微博总数查询（`weibos` 表 `status='published'` 的 `count`，与书单总数同款写法）并把 `weiboCount` 传给首页；`app/home-client.js` 接收 `weiboCount` 并用于小标。本地构建通过，首页 HTML 中四处小标及数字均已确认（本地演示数据：TWEETS / 2 POSTS、LOGS / 5 ENTRIES）。 | Paul 要求四栏都带数字，数字常更新显得更有活动感。注意：微博总数是 `weibos` 表已发布条数；日志总数是已发布日志条数（`posts.length`，含全部年份）；书单总数仍为已读书（`bookCount`），轨迹数仍为展示的轨迹条数（`trails.length`，上限 10）。 |
| 2026-11-22 | 首页四个栏目英文小标统一：`app/home-client.js` 的微博、最新日志两栏标题上方各加一行英文小标（`<small>WEIBO</small>`、`<small>LOGS</small>`），与书单（`THE SHELF / N VOLUMES`）、轨迹（`ROUTES / N PATHS`）同款；`app/home.css` 里 `.home-section-heading` 改为 `align-items:flex-end`（使「查看全部」与大标题底部对齐）、新增 `.home-section-title small` 样式（与书单/轨迹小标同款苔藓绿等宽字体）并把它加入统一变色规则。本地构建通过，首页 HTML 中四处小标均已确认。 | 之前首页上两栏（微博、最新日志）标题上方没有英文小标，下两栏（书单、轨迹）有，视觉上不统一。注意：微博、日志小标没有加数量（书单/轨迹有数量），因首页只取了 2 条微博、没有微博总数，日志总数虽有但为保持两栏对称暂未加；如需数量可再改。 |
| 2026-11-22 | 书单手机分页不再换行：`app/books/books.css` 的 ≤600px 媒体查询里给分页加了紧凑规则——`.books-pagination` 间距收至 `.5rem`、字号 12px，`.page-numbers` 改为 `flex-wrap:nowrap`，页码与上下页按钮最小宽收至 28px、`.page-step` 加 `white-space:nowrap`。本地构建通过，构建产物中三条新规则均已确认。 | 根因：手机上分页太宽，`.page-numbers` 允许换行（`flex-wrap:wrap`）且「上一页」「下一页」按钮内文字会拆行，导致末页数字（如 59）掉到第二行单独成行、按钮文字也被拆散。改后整行分页保持在一行内。注意：点页码/上下页后本来就会平滑滚回书单顶部（`books-client.js` 的 `goPage` 已有 `scrollIntoView`），本次只改换行布局，未动翻页逻辑。 |
| 2026-11-22 | 「返回顶部」改为 JS 滚动：新增客户端组件 `app/components/back-to-top.js`（点按时 `preventDefault` 后 `window.scrollTo({top:0,behavior:'smooth'})`），页脚 `app/components/site-footer.js` 的 `<a href="#top">返回顶部 ↑</a>` 改为 `<BackToTop/>`；外观与文案不变（仍渲染为同一个链接样式）。本地构建与实测通过：首页、`/logs`、`/weibo` 均 200，页脚仍含「返回顶部 ↑」。 | 根因：之前是纯锚点跳转，目标是 `position:sticky` 的页眉（`<header id="top">`），sticky 元素的锚点定位在各页面经常不滚动，点按后停在原地。改用 JS 直接滚到顶，不依赖锚点定位，各页面均可靠；平滑滚动，视觉上能看到回到顶部。 |
| 2026-11-22 | 首页微博折叠条目隐藏点赞与评论：`app/components/weibo-feed.js` 的点赞/评论操作栏（`.weibo-actions`）与评论区（`.weibo-comments`，含已通过评论与评论输入框）改为仅在正文展开（`bodyExpanded`）时渲染；折叠状态下只显示时间、正文摘要与「展开全文 ↓」，点开后才出现点赞/评论。本地构建通过；本地无 Supabase 数据故未做带数据的页面实测，逻辑上仅影响首页折叠条目。 | Paul 要求折叠的微博不要提前露出点赞与评论数，保持首页清爽、只在点开后才互动。注意：`/weibo` 内页 `compact=false`，条目永不折叠（`bodyExpanded` 恒真），点赞/评论始终显示，不受影响；短微博（不可折叠）也始终显示。阅读计数规则不变（仍只在点「展开全文」时记一次）。 |
| 2026-11-22 | 微信分享改用静态 logo 做 og:image：`lib/seo.js` 的 `ogImage()` 改为返回 `https://www.chrisreading.ink/field-notes-mark.png`（仓库已有的 512px PNG logo），不再生成动态 `/api/og?title=…`；`pageMetadata` 与 `app/layout.js` 首页的 og 图尺寸由 1200×630 改为 512×512；日志页 `app/logs/[slug]/page.js` 的 `images` 改为 logo 在首位、正文首图在后（无正文图时只有 logo）。本地构建与实测通过：首页与 `/logs/formidable` 的 `og:image`、`twitter:image` 均已是静态 logo 地址。 | 根因：分享到微信朋友圈时卡片显示灰色通用链接图标。原 og:image 是动态 Edge 接口 `/api/og` 生成的标题卡片（1200×630 纯文字、无 logo 图），URL 带中文 query、冷启动慢，微信爬虫常取不到而回退灰色占位；且卡片里本就没有 logo 图。改后所有分享卡片首图均为静态 logo，可达、快速。注意：①`/api/og` 路由文件未删（暂无调用，留作备用）。②微信会缓存已分享过的链接卡片，同一篇文章旧链接可能仍显示灰色，需分享新链接或等缓存过期才看到 logo。 |
| 2026-11-22 | 补齐浏览器标签页 favicon：`next.config.mjs` 的 `rewrites()` 增加 `{source:'/favicon.ico',destination:'/field-notes-mark.png'}`，`/favicon.ico` 由原先 404 改为返回 200（即仓库已有的 512px PNG logo，`image/png`）。本地构建与实测通过：`/favicon.ico` 返回 200 且为有效 PNG，`/field-notes-mark.png` 与首页均 200。`app/layout.js` 的 icons 与 `app/icon.svg`、`public/field-notes-mark.png` 未动。 | 根因：`/favicon.ico` 一直返回 404，网站只有 SVG 图标与 512px PNG；Chrome（尤其 iOS 新标签页快捷方式）默认取 `/favicon.ico`，取不到就显示灰色首字母占位图标（灰底白 C）。注意：①本方案未生成真正的 `.ico` 二进制文件——推送工具只支持 UTF-8 文本，无法推送二进制 ICO，曾误传 base64 文本版后已删除（提交 c39b26c、cfdcc6d）；改用 rewrite 让 `/favicon.ico` 返回 PNG，现代浏览器按内容识别均可正常显示。②浏览器会缓存旧的灰色图标，部署后需在 Chrome 里删掉旧快捷方式重加，或等缓存刷新，才会看到新 logo。 |
| 2026-11-22 | 修复「AI 作者对话记录」后台页导航重复与内容贴边：`app/studio/ask/ask-logs-client.js` 删掉自己渲染的 `<StudioNav/>`（`app/studio/layout.js` 已为所有后台子页渲染一份导航，重复导致手机端出现两条一模一样的导航栏）；根元素由无样式的 `<div className="studio-page">` 改为 `<main className="studio">`，与互动审核页同款式，内容恢复正常内边距、标题与说明不再贴住屏幕边缘。 | 根因是 Antigravity 新增页面时在客户端组件里又渲染了一份导航，且用了未定义样式的 `studio-page` 容器。注意：导航本身是横向滚动的（9 个入口放不下时可左右滑），不是 bug；本改动只去重与补内边距，不改导航行为。 |
| 2026-11-22 | 全站功能升级与历史档案激活：①`/logs` 增加 10 篇/页分页（支持 `?page=` 与页码导航，方便直达早期文章）、年份筛选（`2026`–`2009`）及 `/logs/random` 随机读一篇；②新增「年度盘点」`/annual`（按年份汇总日志、微博、总字数、栏目分布与目录）；③新增「往期通信」`/newsletter`（归档专刊群发与新日志推送期数，页脚订阅旁提供入口）；④`/search` 新增「问问档案」模式（`POST /api/ask`，带 IP 限流与 `noindex` 头，从日志、书单与微博抽取最相关观点并附原文链接，若配置 `GEMINI_API_KEY` 自动升级为大模型总结）；⑤`/studio/weibo` 新增「导出卡片图」（`WeiboCardExporter` Canvas 生成 900px 纸靛蓝二维码卡片 PNG）。另在生产库完成 98 篇历史文章（2009–2025）清洗排版并导入 `posts`（已置 `notification_sent_at = now()`，不触发推送）。 | 结合 138 篇历史文章沉淀，补齐分页、年份切片、随机漫步、年度盘点、往期通信、档案问答与卡片导出功能。 |
| 2026-11-21 | 微博评论区与正文视觉区隔：`app/weibo/weibo.css` 把 `.weibo-comments` 改为深纸色（`paper-deep`）底 + 细边框的独立区块（替代原来只有一条上边框线），评论文字略缩小（0.92rem）；嵌套的站长回复卡片在评论区内改用主纸色底，与深纸色评论区形成反差。仅改微博评论区，日志页评论样式不动。 | 原先评论与微博正文同字号同版式、只隔一条细线，容易被当成另一条微博。参照微博/Twitter 的做法：评论区用底色 + 边框明确划出，文字略小、层级更低，一眼就能看出是评论不是正文。 |
| 2026-11-21 | 微博浏览量改为终身去重（同一 IP 只计一次）：`app/components/weibo-feed.js` 删掉 30 分钟窗口，localStorage 改为永久标记（同一浏览器对同一条微博只记一次，不再按时间窗口重记）；`app/api/views/route.js` 把微博的服务端限流改为每 IP 每条 1 次、窗口 10 年（`weibo-view-once:<slug>`，借用现有 `check_rate_limit`，无新迁移），同一 IP 换浏览器也不再重计。日志浏览量口径不变（仍 24/小时）。 | 用户要求：不能过一段时间又重新开始算；同一 IP 以后再看多少次都只算一次。注意：改后浏览量只反映去重后的独立访客数，数字会比之前更低；已记过的 localStorage 时间戳仍为真值、继续视为已记。 |
| 2026-11-21 | 微博点赞/评论操作栏移到正文下方：`app/components/weibo-feed.js` 把 `.weibo-actions`（点赞、评论按钮）从顶部时间行移出，放到 `.weibo-body` 之后、评论区之前；`app/weibo/weibo.css` 给 `.weibo-actions` 加 `margin-top:12px`，`.weibo-meta` 仅剩时间、不再两端对齐。 | 参照新浪微博 / Twitter 的版式：时间在上、正文居中、操作栏在正文下方、评论再往下，符合用户习惯；桌面端原先按钮挤在时间行里位置不好。 |
| 2026-11-21 | 微博评论改为常驻显示：`app/components/weibo-feed.js` 把已通过的评论列表移出「评论」按钮的折叠区，改为只要有已通过评论就直接显示在微博正文下方；点「评论」按钮只展开输入框（无评论时显示“还没有人留下评论。”再加输入框）；无评论且未点开时不渲染评论区、不留空边框。 | 用户反馈桌面端评论藏在按钮后面位置不好、通过后还得点开才看得见。改后通过的评论直接可见，输入框仍由「评论」按钮展开。 |
| 2026-11-21 | 修复微博浏览量一直为 0：`app/api/views/route.js` 调 `record_weibo_view` 时传参名错写成 `p_post_slug`，而函数签名是 `record_weibo_view(p_weibo_slug)`，PostgREST 找不到对应签名的函数而报错，又被“目标缺失则不计”的兜底逻辑静默吞掉、返回 counted:false。改为按函数分流传参（微博用 `p_weibo_slug`，日志用 `p_post_slug`）。 | 该 bug 自 31cf3bfe 起就存在，微博浏览量从未真正记上过；不是部署延迟。修后需重新点展开/进内页验证计数。 |
| 2026-11-21 | 微博浏览量口径改为按“展开 / 点进读”计：`app/components/weibo-feed.js` 把记一次的逻辑抽为 `recordView()`（去重不变：每条每页一次、localStorage 30 分钟内不重复）；折叠条目（首页紧凑模式）不再用 IntersectionObserver，滑过不记，只在用户点「展开全文 ↓」（或点折叠正文展开）时记一次；不折叠条目（`/weibo` 内页全文展示）仍用 IntersectionObserver（可见一半记一次）。 | 首页折叠预览滑过不再虚增阅读。`/weibo` 内页无折叠按钮，用户是点「更多」进来读的，故仍按进入视野计。 |
| 2026-11-21 | 微博浏览量统计与审核三栏：①浏览量：新增 `public.weibo_views`（总表）与 `public.weibo_view_days`（按日表）及 `record_weibo_view()` RPC（见 `supabase/migrations/20261121_weibo_views.sql`），复用日志浏览量模式；`POST /api/views` 的 `weibo-` 开头 slug 改走新 RPC；公开页 `weibo-feed.js` 用 IntersectionObserver（可见一半记一次、每条每页一次、localStorage 30 分钟去重）记录浏览；后台 `/studio/weibo` 列表与编辑头显示每条微博的总浏览与今日浏览。②审核三栏：`app/studio/comments/comment-moderation.js` 把“日志评论 / 网站留言”两栏改为“日志评论 / 微博评论 / 网站留言”三栏（微博评论为 kind='comment' 且 post_slug 以 `weibo-` 开头），状态筛选仍全局一个，卡片渲染、通过/拒绝/删除/回复、疑似重复与回复嵌套不变；`moderation.css` 三栏布局（≤1200px 两栏、≤900px 一栏）。 | ①迁移 `supabase/migrations/20261121_weibo_views.sql` 已于 2026-11-21 晚在生产库执行并核实（weibo_views、weibo_view_days 两表与 record_weibo_view 函数均已存在），浏览量即日起按新口径记录。②今日浏览按数据库日期（UTC）取，与 RPC 的 `current_date` 同口径。 |
| 2026-11-21 | 浏览量统计兼容大小写 slug：`app/api/views/route.js` 保留原 slug 传参（仅限流键转小写），`record_post_view()` RPC 改为 `!~*` 与 `lower(p.slug) = lower(p_post_slug)` 大小写不敏感匹配（见 `supabase/migrations/20261121_case_insensitive_post_view.sql`，已在生产库执行）。 | 解决《Apple in China》（slug 为 `Apple-in-China`）因含大写字母被转小写后匹配不到、浏览量一直为 0 的问题。 |
| 2026-11-21 | 微博折叠范围收紧为仅限首页：仅首页（`compact` 模式）最近 2 条微博默认折叠为 2 行紧凑预览并提供“展开全文 ↓ / 收起 ↑”，`/weibo` 内页直接完整展示全文与配图、不折叠。 | 用户明确只需首页折叠省空间，`/weibo` 内页直接展示全文。 |
| 2026-11-21 | 新增「微博」模块（`/weibo`、首页最近 2 条紧凑展示、后台 `/studio/weibo`）：①公开页：顶部与页脚导航新增“微博”；首页首屏下方、“最新日志”上方新增“微博”区块（无装饰说明文字，与“最新日志”同构标题栏 + 双列展示最近 2 条）；`/weibo` 页采用与 `/logs` 一致的单行标题 + 条数版式；每条微博显示精确到分钟的发布时间、正文（复用 `PostBody` 支持 Markdown 与 R2 装裱配图）、点赞（`♡/♥`，`localStorage` + `POST /api/weibo/like` 服务端 IP 限流）及原地展开评论区（含站长回复卡片）；②后台与评论打通：Studio 导航新增“微博”（`/studio/weibo`），无需标题即可直接输入正文、上传 R2 图片并保存（不触发订阅邮件群发）；微博评论复用 `comments` 表（`post_slug` 为 `weibo-<id>`），后台“互动审核”自动标识“微博：摘要 ↗”并支持站长回复与邮件通知（链接直达 `/weibo#weibo-<id>` 并自动展开评论区）；全站搜索与 Sitemap 同步收录；③数据层：`lib/weibo.js` 优先读写 `public.weibos` 表（见 `supabase/migrations/20261121_weibos.sql` 与 `supabase/schema.sql`），若线上尚未执行建表迁移则自动回退到 `site_content`（`key='weibos'`），确保代码部署即刻可用。 | 用户希望增加类似微博/备忘录的短内容功能，用于发布日常细碎想法，支持显示时间、点赞和评论（无转发），且不加装饰说明文字、不打破现有版式。 |
| 2026-11-12 | 生产库执行 `20261111_security_and_campaigns.sql`（版本 `20261112000728`）并验证匿名 REST/RPC；执行 `20261112_restrict_rls_event_trigger.sql`（版本 `20261112000941`），撤销 API 角色对 RLS 事件触发器函数的直接执行权限。 | 修复公开 `site_content` 401 与私下留言公开 RPC 边界、创建逐人邮件投递表；安全顾问指出事件触发器函数不应直接暴露给匿名/普通登录角色。Vercel 修复分支预览 `839ea49` 已 success，发布 main 后须核对正式部署。 |
| 2026-11-11 | 删除首页 ISR 请求中遗留的 `getSiteAdmin(db)` 调用。 | Vercel 带 Supabase 环境变量预渲染首页时调用了已移除的函数，导致预览部署失败；本地无数据库变量时的构建无法覆盖该路径。 |
| 2026-11-11 | Next.js 升至 15.5.29；字体由 `next/font/google` 构建下载改为锁定的 Fontsource 自托管资源，保留中文 unicode-range 切片与原字体变量。 | 安全修复分支在 Vercel 预览构建时，`next/font/google` 解析字体 URL 报错；新方式不依赖构建期间访问 Google Fonts。生产 SQL 迁移仍需先执行，且须确认预览构建成功后再发布 main。 |
| 2026-11-11 | 审查整改：升级 Next.js 15.5.28、锁定 sharp 0.35.5/PostCSS 8.5.23；留言提交强制清空文章链接并新增 `kind='comment'` 公开 RPC 边界；已退订邮箱改用 24 小时邮件确认恢复；手动群发增加逐人记录、固定任务 ID、断点重试与退订检查；首页恢复 5 分钟 ISR 并减少正文查询、管理员入口客户端单独识别；平板首屏卡片压缩、手机横向列表加提示、页脚返回顶部补锚点。 | `npm audit --omit=dev` 为 0 告警。**上线前须在 Supabase SQL 编辑器执行 `supabase/migrations/20261111_security_and_campaigns.sql`**；只读实测旧 `site_content` 匿名查询因函数权限返回 401，新 SQL 改为公开行单独策略，并包含前次 RLS 修正。真实邮箱发送和登录态后台仍需在受控环境验证，不能用测试文章触发生产群发。 |
| 2026-11-11 | 前后端安全加固、Bug 修复与体验优化：①修复 `interaction-form.js`、`subscribe-form.js`、`subscriber-manager.js` 在 `await fetch` 后调用 `e.currentTarget.reset()` 抛空指针导致表单不清空、评论提交成功提示不显示的问题，补齐同步 `busy` 防重锁；②修复 `/studio` 首页顶部导航栏缺失未读数字气泡（`StudioPage` 补查 `getStudioBadgeCounts` 传入 `Studio`），并在 `StudioNav` 客户端记录已访问板块即时消退气泡；③区分“网站留言”与“日志评论”的审核文案（标记已读/已归档 vs 通过并公开/已公开）及回复邮件按钮（`lib/comment-reply.js` 留言回复不再显示“在网站查看回复”）；④安全加固：收紧 `site_content` RLS 公开 SELECT 仅限 `home` / `about`（见 `supabase/migrations/20261111_site_content_rls.sql`），防止匿名读取 `studio_seen_*` 站长活动时间；`lib/security.js` 优先取 `cf-connecting-ip` / `x-vercel-forwarded-for` 防伪造 IP 绕过限流，收紧无 `Origin` 头的 `originGuard`；`next.config.mjs` 为 `/api/studio/*` 和 `/api/uploads/*` 补齐 `noindex` 头；R2 预签名锁定 `ContentLength`；⑤缓存与后台体验：`lib/supabase/server.js` 新增不读 Cookie 的 `createPublicClient()` 恢复 `/logs/[slug]`、`/books`、`/trails`、`/about`、`/feed.xml`、`/sitemap.xml` 的 ISR 缓存；后台删文改走 `DELETE /api/posts`，评论审核补齐 `revalidatePath`；日志编辑器增加未保存离开提醒，轨迹编辑器补齐键盘无障碍与移动端滚动定位，页脚 `#message` 锚点自动展开，分享弹窗支持 `Esc` 关闭，文章页相关书籍补齐短评展示。 | 代码审查发现的线上报错、逻辑错位与安全隐患一次性收敛。**注意**：上线后可在 Supabase SQL 编辑器执行 `supabase/migrations/20261111_site_content_rls.sql` 收紧线上 `site_content` 表的匿名读取权限。 |
| 2026-11-10 | 隐私政策第 02、03 段改为按数据用途和服务类型说明，去掉 Vercel Web Analytics、Google Analytics、Supabase、Resend、Cloudflare 的品牌列举。 | 用户担心公开技术栈信息成为攻击者线索；文案继续说明第三方托管/存储/邮件处理、保存与退订方式，实际服务配置未变。 |
| 2026-11-10 | 隐私政策由九个章节精简为四段，按实际访问统计、订阅、评论、服务商和退订方式说明；页脚“给我留言”增加 `id="message"`，修复隐私页 `/#message` 联系入口；更新页面日期和 SEO 描述。 | 用户要求简洁并反馈留言链接失效。锚点落在全站页脚的留言折叠区，点击“给我留言”即可展开表单；政策仍保留信息种类、用途、保存与联系人等必要说明。 |
| 2026-11-09 | Studio 手机端适配：重排功能导航、日志/书单/轨迹记录列表、编辑表单、审核与订阅页面；日志和书单点选记录后直接滚动到表单；格式工具改为横向滚动且按钮达到 44px，输入框使用 16px 字号；长图预览适应屏宽，保存按钮在表单内保持可见。 | 解决手机端导航拥挤、列表挡住表单、触控目标过小和预览横向溢出。基于 `3e433a0` 修改；构建通过。生产登录态的手机实机交互仍需上线后核对。 |
| 2026-11-08 | 后台导航未读气泡：顶部导航栏的「互动审核」「订阅用户」旁加数字气泡——自上次查看后新增的留言（日志评论 + 网站留言，顶层，站长自己的回复不算）或新增的有效订阅（status='active'），有几条就显示几（>99 显示 99+）；点进对应页面后气泡清零。实现：新增 `lib/studio-badges.js`（读数 + 标记已看）；`app/studio/layout.js` 登录后读数传给 `StudioNav`；`app/studio/studio-nav.js` 渲染气泡（当前页面不显示）；`app/studio/studio.css` 加 `.studio-nav-badge`（砖红底白字小圆 pill）；`app/studio/comments/page.js` 与 `app/studio/subscribers/page.js` 进页面后把查看时间记为现在。查看时间存在 `site_content` 的 `studio_seen_comments` / `studio_seen_subscribers` 两条记录（value 为 `{"seen_at": "..."}`），复用现有 key-value 表、不新增表、不改 migration；首次没有记录时计数为 0（不把历史存量当成新的）。 | ①计数只在登录后做，读数失败时按 0 处理、导航栏不受影响。②气泡只在导航栏可见时出现——`/studio` 首页不显示导航栏（hideOnRoot），气泡在各子页面的导航栏上可见。③本地构建通过、临时测试页实测气泡渲染正确（互动审核 2、订阅用户 1）；生产实测用 Supabase SQL 编辑器把查看时间临时拨回过去、确认气泡出现且进页面后清零（见正文）。 |
| 2026-11-08 | 评论区多余上边距修复：`app/interaction.css` 加 `.log-page .comment,.log-page .comment-reply{margin-top:0}`。根因是 `app/logs/[slug]/log.css:3` 的 `.log-page article{margin:clamp(3rem,8vh,5.5rem) auto 0}` 漏到了评论的两个 `<article>` 上（DevTools 实测各 60.64px），导致「评论」标题与首条评论之间、卡片顶与回复标题之间各多出约 60px 空白（随视口高度变化，旧版式截图里约 105px 的间距也是它造成的）。清掉后标题到首条评论约 26px、卡片内边距恢复正常 17.6px。 | 只清评论两个 `<article>` 的上边距，正文 `<article>` 的间距不受影响；列表内多条评论的间距仍由 `.comment-list` 的 `gap:1rem` 提供。②卡片本身（纸色深底、边框、苔藓绿左边框）已上线，见上一条。 |
| 2026-11-08 | 后台审核分栏 + PC 端站长回复版式：①后台 `app/studio/comments/comment-moderation.js` 改为左右两栏（`moderation-panels`，左“日志评论”右“网站留言”），状态筛选仍为全局一个，两个板块各显示当前筛选下的条数与空态；卡片内的 kind 标记去掉（板块标题已说明）。②公开页站长回复在 PC 端改为卡片式（`app/interaction.css` 的 `.comment-replies`：纸色深底 `paper-deep`、1px 边框、3px 苔藓绿左边框、内边距、相对原评论缩进 1.2rem，回复头部与正文加间距）；移动端（≤600px）用媒体查询完整还原旧版式（细竖线 + 缩进、无底色），与改前一致。 | ①后台改动只改展示分组，不改审核/回复/邮件逻辑；两栏在 ≤900px 时上下堆叠。②本次构建通过，本地生产服务实测 `/logs/formidable` 返回 200、评论区正常渲染；后台页 `/studio/comments` 返回 200（需登录才能看到真实列表，本地未做登录态实测）。③本地测试用的演示评论/回复只在 `cfn-build` 测试副本里，未进仓库。 |
| 2026-11-08 | 热修复：日志页 `topComments` / `commentReplies` 在 `if(isConfigured())` 块内用 `const` 声明、块外引用，生产环境所有 `/logs/[slug]` 报 Application error（`ReferenceError`）。改为在函数顶部与 `comments` 一起用 `let` 声明、块内赋值。构建未发现此问题，因该页为动态页（ƒ），构建时不执行组件；修复后本地起生产服务实测 `/logs/formidable` 返回 200、评论区正常渲染。 | 2026-11-07 那次改动引入的回归。动态页的改动不能只靠构建验证，须起服务实测一遍渲染。 |
| 2026-11-07 | 评论审核与回复：①根因：审核按钮本身只是 UPDATE，不会产生重复行；公开页只显示 `approved` 行。重复出现是因为同一条评论在库里有两行——提交表单的 busy 锁只在 React 重渲染后生效，两次快速点击会发出两次 POST，接口限流 4 次/小时也放行。现 `/api/interactions` 入库前查 10 分钟内完全相同的内容（kind / post_slug / email / body），命中直接返回 ok 不再入库。②审核改走服务端 `POST /api/studio/comments`（service role + `getSiteAdmin` 校验），不再依赖浏览器会话与 RLS；通过 / 拒绝只做单向状态迁移，重复点是 no-op。③后台列表：文章显示标题并链接到 `/logs/{slug}`（新窗口）；内容与文章相同的行打“疑似重复”标记，可删多余的一条。④站长回复：后台每条主评论下可写回复，保存为 `parent_id` 指向原评论的子行（`comments` 新增 `parent_id` 列 + `get_public_comments` 返回 `parent_id`，见迁移），`status` 直接 approved，前台嵌套在原评论下显示“站长回复”；同时经 Resend 从 `comments@chrisreading.ink`（`COMMENTS_FROM` 可改）给评论者邮箱发提醒，邮件带原文引用、回复内容和文章链接（`#comments` 锚点）。回复待审核的评论时先将其公开。 | ①迁移已在 2026-11-08 凌晨执行（桌面 Chrome 登录 Supabase SQL 编辑器运行 `supabase/migrations/20261107_comment_replies.sql`，返回 Success；随后 `select * from get_public_comments('__no_such_slug__')` 验证函数可用）。注意：改返回类型不能用 `create or replace`（报 42P13），文件已改为先 `drop` 再 `create`，`drop` 会连同授权删掉、建完需重新授权（文件里已含）。审核修复、防重、文章链接不依赖迁移，部署后即生效。②当前库里那条重复评论：待审核区多余的一行直接点删除（或拒绝），不要再点通过。③回复邮件用站内 `RESEND_API_KEY`（与订阅推送同一把），发件域已验证；`COMMENTS_FROM` 未设置时默认 `Chris <comments@chrisreading.ink>`。④`get_public_comments` 改动后，旧部署的公开页仍能工作（缺 `parent_id` 时全部按主评论显示）。 |
| 2026-10-26 | R2 上传 `safename` 修双扩展名：先去掉文件名自带扩展名再按 contentType 追加（`app/api/uploads/sign/route.js`） | 2026-10-18、2026-10-26 两篇文章出现 `xxx.png.png`；已发布旧链接能正常显示，全部不动，只修以后上传 |
| 2026-10-18 | ①`*.vercel.app` 地址 308 跳转到正式域名；②旧 Vercel 项目 `chris-field-notes` 断开 GitHub、停止部署（未删除）；③删除根目录早期静态站文件；④关于页“这里写什么”按实际内容重写 | 用户要求清理。核实：chrisreading.ink 只绑定 chris-field-notes-web；Vercel 环境变量中本就没有 `NEXT_PUBLIC_GA_MEASUREMENT_ID` |
| 2026-10-18 | 移除 Google Analytics（脚本、默认测量 ID、CSP 中的 googletagmanager / google-analytics，隐私政策同步），只保留 Vercel Web Analytics；评论区空状态：没有评论时不再显示“0 条”和“暂无评论”，改为一段引导语，表单紧随其后 | 用户要求。Vercel 后台的 `NEXT_PUBLIC_GA_MEASUREMENT_ID` 环境变量已无用，可删除 |
| 2026-10-18 | 文章页：①相关文章固定凑满 3 篇（同栏目 → 标签重合 → 最新文章）；②署名行加“约 N 分钟 · N 字”（按每分钟 450 字计）；③超过 3000 字的长文顶部显示 2px 靛蓝阅读进度线（`reading-progress.js`） | 用户确认的优化顺序第 2、3 项。“执行”等文章少的栏目此前只显示 1 篇相关文章 |
| 2026-10-18 | 字体改为 `next/font` 自托管（去掉 Google Fonts `@import`），长图导出读取同一字体变量；移除 AdSense（脚本、验证 meta、`ads.txt`、CSP 中的广告域名），隐私政策改为“不投放广告”；CSP 收紧：style/font 只允许本站，`frame-src 'none'`（提交 `8aa718f`） | 国内访问 Google 字体常被卡住导致首屏空白；用户决定不放广告。字体名仍为 “Noto Serif SC”，页面外观不变 |
| 2026-10-18 | SEO 文案按网站实际内容重写（整站、首页标题、关键词、6 个栏目、书单、轨迹、关于、作者结构化数据）；轨迹详情页介绍改为由轨迹内容自动生成；`/about` 顶部不再显示 SEO 介绍，改为 ABOUT 文本并去掉重复小节 | 用户确认文案。线上审查：canonical、h1、alt、结构化数据、robots、RSS 均正常，站点地图 51 个地址全部 200 |
| 2026-10-18 | `/logs` 页去掉标题下的栏目说明句（如“按时间浏览关于阅读……”），标题与篇数改为同一基线一行，筛选栏紧接其下；手机端同样保持一行。说明文字仍保留在页面 meta description 中供搜索引擎使用 | 用户要求，去掉后无多余空白 |
| 2026-10-18 | 长图页码只在超过 1 页时显示，并加单位“页”（如 `02 / 05 页`）；单页只显示日期 | 用户要求，让页码一看就懂。单页、多页第 3 页和摘要图本地实测 |
| 2026-10-18 | 长图/摘要图去掉抬头横线下的“栏目 + 日期 + 页码”一行，标题上移到横线下（可见间距约 56px）；第二页起不再画第二条分隔线，正文直接接在抬头横线下；日期与页码移到底部“日志原址”下方 | 用户要求。用 1 万字长文第 1、2 页和摘要图本地实测 |
| 2026-10-17 | 网页日志配图改为与长图一致的相框效果（衬纸 + 细边线 + 纸面投影 + 暖白正片叠底，相框随图片收紧，图注居中），PC 与手机端分别设置衬纸和投影尺寸 | 用户要求网页阅读与长图效果一致。已用白底截图、彩色照片、竖图和真实日志在 1440px / 390px 下截图检查，无横向滚动 |
| 2026-10-17 | 订阅邮件改版：新日志邮件和手动群发共用新模块 `lib/email-template.js`，配色换成纸靛蓝，版式与网站手机端日志页一致（栏目 → 标题 → 署名日期 → 分隔线 → 正文），去掉标题下的摘要（摘要仅保留为收件箱预览文字）；去掉“NEW ENTRY”“CHRIS / OPEN INDEX”和迁移时期的历史说明；纯文本版本改为标题 + 正文 | 用户反馈邮件仍是旧版配色且保留摘要。已用真实日志（含 R2 配图与引用）在 390px 和 1280px 宽度渲染对比网站手机页 |
| 2026-10-17 | 长图配图装裱：衬纸 + 细边线 + 纸面投影 + 暖白正片叠底，图注居中显示；图注规则抽到 `post-format.js` 的 `imageCaption()`，网页、邮件、长图共用（三篇旧文里的占位图注“Alt”不再显示）；编辑器上传图片不再把文件名写进图注 | 用户反馈白底配图放在米色长图里突兀。已用白底截图、彩色照片、竖图三类测试图本地实际生成长图检查 |
| 2026-10-17 | 修复 Muse 当天改动的遗留问题：①CSP `connect-src` 放行 `https://*.r2.cloudflarestorage.com`，否则编辑器直传 R2 会被浏览器拦截；②长图竖图不再被压扁（超高时按比例缩宽并居中）；③长图分隔线移到标题与正文正中，图片与上下文字留出一致间距；④图片加载加 8 秒超时与缓存；⑤`package-lock.json` 同步，AWS SDK 固定为 3.1152.0（此前 `npm ci` 会失败）；⑥上传签名接口加来源检查与请求体限制；⑦文章标题与正文字号下调一档、手机标题不再被拆成两行，各索引页标题同步降一档 | 用户反馈“整体视觉像放大了”和长图横线不协调。实际原因：文章页去掉摘要后标题直接压在正文上显得过大，CSS 并无全站放大。长图在本地用真实日志 + 600×1200 竖图实测 |
| 2026-10-17 | R2 图床基础设施配好（均不在 Git 中）：① R2 订阅激活（$0/月免费档）；② 建桶 `chris-field-notes-images`（WNAM）；③ 自定义域名 `img.chrisreading.ink` 已接通并生效（DNS 已解析）；④ CORS 已配（`https://www.chrisreading.ink` + `https://chrisreading.ink`，GET/PUT/HEAD，MaxAge 3600）；⑤ API 令牌（Object Read & Write，仅限该桶，S3 凭证已取）；⑥ 两个 Vercel 项目（chris-field-notes、chris-field-notes-web）各加 5 个 `R2_*` 环境变量（Production）。本提交推送后两项目自动重新部署，编辑器上传按钮即生效 | 临时 Admin 令牌（设 CORS 用）已删除；首个令牌因未记 S3 密钥已作废。注意：`_dmarc` 仍无记录、邮件转发测试仍未通过 |
| 2026-10-17 | 图片上传与摘要显示调整：①编辑器新增“⤒ 上传图片”按钮，本地图片经 `/api/uploads/sign` 拿一次性签名直传 Cloudflare R2，自动插入 markdown（`@aws-sdk/client-s3` + `s3-request-presigner`，`.env.example` 新增 5 个 `R2_*` 变量）；②日志正文页去掉标题与正文之间的摘要段落，显示变为标题→正文；摘要字段保留，继续用于 SEO、首页卡片、搜索、相关文章和编辑器；③长图导出同步：全文模式不再绘制摘要（标题→正文），正文中的图片开始渲染进长图（预加载 `crossOrigin=anonymous`，按比例缩放、最大高度 640px，加载失败则跳过）；摘要图模式保持标题+摘要不变 | 用户要求。注意：①需在 Cloudflare 建 R2 桶、配 API 令牌、开公共访问并设置 CORS（`PUT`/`GET` 允许本站域名，否则浏览器直传和长图 canvas 会失败），再在两个 Vercel 项目配置 `R2_*` 环境变量；②推送后跑 `npm run build` 验证 |
| 2026-10-17 | 域名迁移与收信切换（均不在 Git 中）：① `chrisreading.ink` 从 Namecheap 转入 Cloudflare，转入费 $25.20 已付，Namecheap 侧已点 Approve 放行（转入完成后到期延至 2027-11-28）；② NS 已切到 Cloudflare（colette/marek），域名 Active；③ 收信迁到 Cloudflare Email Routing：根域 MX 改为 route1/2/3.mx.cloudflare.net，删除 Namecheap eforward 两条旧 MX，catch-all 规则 → 站长 Gmail（已验证、Active）；发信记录保留未动（`send.updates` MX → amazonses，`resend._domainkey.updates` TXT） | 注意事项：① `_dmarc` 尚无记录；② 端到端转发测试未通过——测试邮件发出 26 分钟后转发副本仍未到达（收件箱/垃圾箱均无），收信链路需复测后再视为可用 |
| 2026-10-02 | 去掉书单、轨迹的说明句（首页两个区块和 `/books`、`/trails` 页），首页区块标题改为单列；“关于”改回弹窗，只保留一段介绍文字 | 用户要求去掉装饰语、恢复弹窗式介绍；`/about` 页面保留用于 SEO，只是不再出现在导航里 |
| 2026-10-02 | 前端设计整理：①所有公开页面共用新的页眉导航和深色页脚（订阅、留言、链接），首页 ABOUT 弹窗改为直接进入 `/about`；②“核心判断”功能全部移除（文章页、后台编辑器、首页详情抽屉、搜索、SEO 描述；数据库列保留不读写）；③文章标题缩小、去掉负字间距，正文与末尾区块统一 760px 列宽，分享改为一行按钮；④书单页改为封面网格（手机为紧凑列表）并补上标题，短评可展开，高度从约 35000px 降到约 12600px；⑤轨迹页补标题与说明，节点改为“3 篇日志 · 10 本书”文字；⑥最新日志卡片显示真实编号；⑦信息类小字统一提到 12px 以上；⑧新增带页眉页脚的 404 页面，IndexNow 验证文件改用 rewrite；⑨修复 `align-items: end` 构建警告 | 用户要求统一导航、去掉核心判断并同步考虑移动端；所有页面在 1440px 和 390px 宽度下截图检查过，无横向滚动 |
| 2026-10-02 | 按代码审查修复：①AdSense 不再加载到后台和带令牌页面；②推送改为原子领取 + Resend 批量发送 + 幂等键，保存按钮防重复提交；③后台不能恢复已退订用户、有效订阅数只计 `active`；④首页不再把全部正文发给访客（270KB→73KB）；⑤网页正文改用 `post-format.js`，与邮件/长图一致；⑥手动群发改批量发送；⑦`CRON_SECRET` 未设置时拒绝定时接口，新增 `vercel.json` 每日定时任务；⑧已发布日志锁定 slug；⑨定时清理 `rate_limits`。另按用户要求把订阅改为单次确认（提交即生效） | 审查发现的安全、重复发信和一致性问题。**需要手动操作**：在 Supabase SQL 编辑器执行 `supabase/migrations/20261002_single_opt_in.sql`（激活历史待确认订阅者）；在两个 Vercel 项目设置 `CRON_SECRET`。网页渲染统一后，`legacy-5sal6qv1aqvcyaf7eu9u` 中以 `*` 开头的几行从错误的 “undefined” 变为斜体正文（原意可能是列表，需在后台把 `*` 改成 `- `） |
| 2026-10-02 | 第 0 节新增 0.1“给下一位 agent 的开场提示词”，替换原先的简短提示 | 用户在不同 agent 之间切换，需要一段可直接复制、包含读取远端文档和更新变更记录要求的提示词 |
| 2026-10-02 | 第 2.1 节改为“以实时核对为准”，不再写死远端提交 SHA；新增第 22 节变更记录；第 0 节加入“同一提交更新本文件”的规则 | 写死的 SHA 每次提交后都会过时；变更记录让下一位接手者快速了解最近变化 |
| 2026-10-02 | 新增 `PROJECT_HANDOFF.md` 到仓库根目录（提交 `533d273`） | 让其他开发者或大模型无需历史对话即可接手；仅文档变更，线上代码不变 |
