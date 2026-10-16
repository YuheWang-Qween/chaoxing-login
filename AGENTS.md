# 项目上下文

### 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4

## 目录结构

```
├── public/                 # 静态资源
├── scripts/                # 构建与启动脚本
│   ├── build.sh            # 构建脚本
│   ├── dev.sh              # 开发环境启动脚本
│   ├── prepare.sh          # 预处理脚本
│   └── start.sh            # 生产环境启动脚本
├── src/
│   ├── app/                # 页面路由与布局
│   ├── components/ui/      # Shadcn UI 组件库
│   ├── hooks/              # 自定义 Hooks
│   ├── lib/                # 工具库
│   │   └── utils.ts        # 通用工具函数 (cn)
│   └── server.ts           # 自定义服务端入口
├── next.config.ts          # Next.js 配置
├── package.json            # 项目依赖管理
└── tsconfig.json           # TypeScript 配置
```

- 项目文件（如 app 目录、pages 目录、components 等）默认初始化到 `src/` 目录下。

## 包管理规范

**仅允许使用 pnpm** 作为包管理器，**严禁使用 npm 或 yarn**。
**常用命令**：
- 安装依赖：`pnpm add <package>`
- 安装开发依赖：`pnpm add -D <package>`
- 安装所有依赖：`pnpm install`
- 移除依赖：`pnpm remove <package>`

## 开发规范

### 编码规范

- 默认按 TypeScript `strict` 心智写代码；优先复用当前作用域已声明的变量、函数、类型和导入，禁止引用未声明标识符或拼错变量名。
- 禁止隐式 `any` 和 `as any`；函数参数、返回值、解构项、事件对象、`catch` 错误在使用前应有明确类型或先完成类型收窄，并清理未使用的变量和导入。

### next.config 配置规范

- 配置的路径不要写死绝对路径，必须使用 path.resolve(__dirname, ...)、import.meta.dirname 或 process.cwd() 动态拼接。

### Hydration 问题防范

1. 严禁在 JSX 渲染逻辑中直接使用 typeof window、Date.now()、Math.random() 等动态数据。**必须使用 'use client' 并配合 useEffect + useState 确保动态内容仅在客户端挂载后渲染**；同时严禁非法 HTML 嵌套（如 <p> 嵌套 <div>）。
2. **禁止使用 head 标签**，优先使用 metadata，详见文档：https://nextjs.org/docs/app/api-reference/functions/generate-metadata
   1. 三方 CSS、字体等资源可在 `globals.css` 中顶部通过 `@import` 引入或使用 next/font
   2. preload, preconnect, dns-prefetch 通过 ReactDOM 的 preload、preconnect、dns-prefetch 方法引入
   3. json-ld 可阅读 https://nextjs.org/docs/app/guides/json-ld

## UI 设计与组件规范 (UI & Styling Standards)

- 模板默认预装核心组件库 `shadcn/ui`，位于`src/components/ui/`目录下
- Next.js 项目**必须默认**采用 shadcn/ui 组件、风格和规范，**除非用户指定用其他的组件和规范。**

## 外部服务依赖

- **Supabase**：项目使用 Supabase 做认证和数据存储，需要配置以下环境变量：
  - `COZE_SUPABASE_URL`：Supabase 项目 URL
  - `COZE_SUPABASE_ANON_KEY`：Supabase 匿名 Key
  - `COZE_SUPABASE_SERVICE_ROLE_KEY`（可选）：服务端 Role Key
- **超星 OAuth**：需要配置 `CHAOXING_APPID`、`CHAOXING_SECRET`、`CHAOXING_FIDS`、`CHAOXING_REDIRECT_URI`（见 `.env.example`）。**回调地址按访问环境分离（2026-10-16 终版）**：超星校验发起的 redirect_uri 与后台登记一致（errorCode 10003=域名未登记），且 FaaS 容器内动态 origin 不可靠（转发后是 0.0.0.0:5000），必须显式——**生产（g4g5szpyn9）**由平台线上环境变量注入（超星后台已登记，一直可用）；**预览**由 `scripts/dev.sh` 从 `.env` 注入预览域名 `3593e6a4-...dev.coze.site`（超星后台已登记，登录开箱可用）；教师口令登录不依赖超星

## 预览与运行

- **预览脚本**：`scripts/dev.sh`（开发模式，tsx watch）→ 从 `.preview` 读取端口，绑定 `0.0.0.0`
- **构建脚本**：`scripts/build.sh`（next build + tsup 打包 server）
- **生产启动**：`scripts/start.sh`（node dist/server.js）
- **自定义 Server**：`src/server.ts` 是自定义 HTTP 入口，使用 `http.createServer` + Next.js request handler
- 预览需配置 Supabase 环境变量，否则页面返回 500

## 线上部署（重要，2026-10-16 修正）

**存在两个部署入口，必须区分清楚，生产部署只走平台界面：**

- **生产 = `https://g4g5szpyn9.coze.site`**：用户在**平台界面**部署的应用（用户项目 project_id `7682270835771719680`），连 **product 库**，平台线上环境变量齐全（Supabase 三件套指向 product + CHAOXING_* 含回调地址），学生真实数据（黄开来、王雨荷等）都在这里。此前的"旧 yn9.coze.site 已 404"记录有误——生产域名一直是 g4g5szpyn9。
- **CLI 部署产物 = `https://8jjr4ydnfd.coze.site`（弃用）**：`coze-dev deploy` 创建的是**独立新应用**（project_id `7697088390600327203`，写入 `.coze`，app_id `7697132861370990601`），**不继承**用户项目的平台变量（线上仅 19 个 system_secret 变量，无 Supabase/CHAOXING），且打包排除 `.env`。曾用 next.config env 字面量内联救活它，但内联会屏蔽平台部署的运行时变量注入（见下），已于 c09ee44 撤销——**撤销后该站全站 500，属预期，勿再作为入口使用**。若未来要 CLI 部署生产，需先解决它绑定用户项目与平台变量注入的问题（`--project-id` 传用户 project_id 未验证）。
- **⚠️ 教训：勿在 next.config/构建期内联数据库连接值字面量**。平台界面部署打包含仓库里的 `.env`（develop 连接值），构建期被 `@next/env` 读入并替换进 bundle 后，运行时平台注入的 product 变量被屏蔽 → 生产被静默切到 develop 库 → 学生数据"消失"（实际都在 product 库，只是视图切换）。数据库与超星凭证一律**运行时读取**（真实环境变量优先，`.env` 仅本地/预览兜底，dotenv 不覆盖已存在的环境变量）。
- **线上变量机制**：平台界面部署的流水线在运行时（secret/env_file 阶段）注入线上环境变量，旧代码时代生产一直靠它工作；CLI 部署的 `build` 在 secret/env_file 之前执行，构建容器拿不到平台变量（这正是 CLI 应用曾 500 的根因）。
- **缺变量症状**：middleware（`src/proxy.ts` → `getSupabaseCredentials()` throw）同步崩 → 全站（含静态探针）500，空 body text/plain、FaaS 执行 16ms；server 启动日志正常（"Server listening ... as PROD"），极具迷惑性
- **探障路径**：`search_runtime_log` 对 CLI 部署应用返回 null；改用部署详情 API 拿日志——`POST https://code.coze.cn/api/coding/deployment/v2/deploy_history/get`（Bearer token 在 `/root/.coze/cli/config.json`，body `{"deploy_history_id": <int>, "app_id": <int>}`，必须 int）→ 响应 `data.deploy_log_url`（TOS 对象存储，含 build/vefaas 全阶段日志）；`/api/health` 探针已从 proxy matcher 排除，可独立探活并返回变量存在性布尔
- **加固**：`scripts/start.sh` 强制 `COZE_PROJECT_ENV=PROD`（防容器注入 DEV 误启 dev 模式）；`src/server.ts` 的 `app.prepare()` 有 catch 诊断退出

## 关键入口

- `src/server.ts`：自定义服务端入口（HTTP server + Next.js）
- `src/proxy.ts`：请求代理中间件
- `src/app/page.tsx`：首页（登录/用户信息）
- `src/app/api/`：API 路由
- `src/lib/supabase-client.ts`：Supabase 客户端封装
- 角色语义：profiles.role 随登录入口每次刷新——学生端登录一律 student，教师端口令（TEACHER_PASSCODE，默认 123）登录一律 teacher，不保留旧角色
- `src/lib/supabase-ssr.ts`：Supabase SSR 会话管理
- **产品页 `/workshop/[id]/preview`**：把学生任务流渲染成产品界面——`ProductRunner`（src/components/workshop/product-runner.tsx）从 graph 的 input 节点自动生成表单（label/varType/defaultValue），运行走 `POST /api/projects/[id]/execute`，输出节点 {变量} 插值文本渲染为结果卡；学生 owner 运行落 workflow_executions + learning event，教师试跑不落库；入口：工坊工具栏「产品页」、教师批阅列表「体验产品」

## 学生流程与知识体系解耦（重要）

- 学生流程已完全脱离"章节/知识解锁"体系：知识中心页（`/knowledge`）与习题页（`/exercises`）重定向到 `/home`，导航不出现这两个入口；工坊节点全部直接可用（无锁定）；`validateGraph(graph)` 单参签名；execute/workflow 路由无解锁校验；教师中心无解锁管理 tab
- AI 导师提示词不引用教材章节，只按"输入输出/变量/运算/条件/循环/数组"等程序设计思想组织；导师对话覆盖 idea/analysis/build 三阶段，idea 阶段专属规则在 `buildMentorSystemPrompt`（解读学生构想、肯定亮点、引导性提问，绝不代写构想）
- chapters/knowledge_points/exercises 等表的 schema 定义与种子数据保留（库内有历史数据，避免 drizzle push 触发删表）；`listLearningEvents` 用 `not event_type like 'exercise_%'` 过滤历史答题事件
- AI 导师帮助等级 L1-L5 仍按讨论轮数/执行失败次数逐步解锁（这是支架机制，与知识解锁无关）

## 双数据库结构（重要）

平台界面部署（生产 g4g5szpyn9）与 dev 预览连**不同的 Supabase 库**：

- **develop 库**（dev 预览用）：沙箱进程注入的 `COZE_SUPABASE_URL`（br-hunky-swan-...）指向的库；种子脚本 `scripts/seed.ts` 直接写这里。库内主要是种子任务/学生与测试账号（王雨荷 2026-10-08 早期账号、周书航等种子学生），**不是学生真实练习数据的所在地**。
- **product 库**（生产 g4g5szpyn9 用）：**学生真实数据所在地**——黄开来、王雨荷等账号、3 个学生项目、20 次 workflow 运行、50 条学习事件（截至 2026-10-14）。只能通过 `exec_sql(env=product)` 操作（仅 SELECT/INSERT 等受限语句）。生产环境变量由平台界面部署的流水线注入，只有用户持有其值。
- **同步方法**：改种子数据后，跑 `pnpm exec tsx scripts/export-seed-sql.ts` 从 develop 库导出幂等 INSERT SQL（`/tmp/seed-product.sql`），再拆条用 exec_sql 写入 product 库。绝不能凭记忆手写 ID——数据 ID 必须以导出数据为准。
- 表结构两库一致（同一 drizzle schema 推送）；auth 用户两边独立。

## AI 配套示例（教师生成 → 审核签发 → 学生消费）

- 链路：教师 `POST /api/tasks/example`（真实 LLM doubao-seed-2-0-pro 生成 WorkflowExample + HMAC 回执）→ 教师试运行审核 → `POST /api/tasks` 携带 example+exampleReceipt+exampleReviewed:true → 服务端 `verifyExampleDraft`（防篡改/防过期/绑定教师与任务摘要）+ `checkWorkflowExample`（结构+分支覆盖+测试实跑比对）→ `project_tasks.approved_example` jsonb 落库 → 学生工坊"本项目配套示例"消费
- 回执签名密钥 `TASK_EXAMPLE_SIGNING_SECRET`，缺省回落 `COZE_SUPABASE_SERVICE_ROLE_KEY`；示例 24h 过期，改动任务或示例即失效
- **数据库迁移**：`scripts/migrations/20261009-task-approved-example.sql`（ADD COLUMN approved_example jsonb）已于 2026-10-09 在 develop 与 product 两库执行并验证
- **引擎硬约束（生成示例必须遵守，提示词已写进 `src/lib/ai/task-example.ts`）**：
  - condition/compare 只支持数字比较，文本等值判断（哪怕两分支）必须用 switch
  - 输入节点的值在测试执行中固定不变（重复经过返回同一值），循环体内不能放 input 节点，不能设计"多轮不同输入直到退出"的结构；示例用"单次输入 → 分支 → 输出"可测结构，多轮交互写进 transfer 说明
- 联调脚本：`scripts/check-workflow-examples.ts`（校验 8 个内置示例 30 用例）、`scripts/check-task-example-review.ts`（mock 边界的路由级全链路检查，含 AI 修复重试/审核门/签名防篡改/过期/原子发布/库错误降级）
- 验证记录（2026-10-09）：真实 API 生成→发布→落库→学生页 RSC 载荷含 approvedExample 全部通过；篡改回执 400、未审核 400；develop 库留有一条带示例的演示任务"校园垃圾分类查询助手"（0f816b48）及其学生项目

## 种子数据

- `src/lib/seed-content.ts`：教材、章节、知识点（库内锚点数据，UI 已不读取）、示例任务与 `EXTRA_TASKS`（追加任务入口）
- `scripts/seed.ts`：按标题幂等写入 develop 库
- 教材署名（书名/作者/出版社）不出现在任何 UI 与 AI 提示词中，textbooks 表数据仅作内部关联锚点
