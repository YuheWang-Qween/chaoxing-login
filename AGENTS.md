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
- **超星 OAuth**：需要配置 `CHAOXING_APPID`、`CHAOXING_SECRET`、`CHAOXING_FIDS`、`CHAOXING_REDIRECT_URI`（见 `.env.example`）
- **学号密码登录（学生端主入口）**：`POST /api/auth/password` 接受 `{studentNumber, password}`，服务端把学号映射成 `studentEmail()`（`{学号小写}@cx-test.local`）后 `signInWithPassword`，经 `createSupabaseRouteClient().applyToResponse` 写会话 Cookie，档案 role 固定 student；登录页学生端默认学号+密码表单，超星 OAuth 为次级按钮
- **教师添加学生**：`POST /api/teacher/students`（教师守卫 + service role）——`parseStudentRoster()`（src/lib/student-accounts.ts）解析每行「姓名 学号」，行内逗号/顿号/分号可分隔多条；`listUsers` 建 email→id 索引幂等去重，新号 `admin.createUser`（初始密码 `STUDENT_INITIAL_PASSWORD` 缺省 `Cx@2026test`，email_confirm）+ profiles upsert；UI 是 `/teacher/students` 右栏 `AddStudentsForm`（client，router.refresh 刷新名单）。线上（product 库）添加学生必须走部署站点的该功能，auth.users 无法用 SQL 直接操作

## 预览与运行

- **预览脚本**：`scripts/dev.sh`（开发模式，tsx watch）→ 从 `.preview` 读取端口，绑定 `0.0.0.0`
- **构建脚本**：`scripts/build.sh`（next build + tsup 打包 server）
- **生产启动**：`scripts/start.sh`（node dist/server.js）
- **自定义 Server**：`src/server.ts` 是自定义 HTTP 入口，使用 `http.createServer` + Next.js request handler
- 预览需配置 Supabase 环境变量，否则页面返回 500

## 关键入口

- `src/server.ts`：自定义服务端入口（HTTP server + Next.js）
- `src/proxy.ts`：请求代理中间件
- `src/app/page.tsx`：首页（登录/用户信息）
- `src/app/api/`：API 路由
- `src/lib/supabase-client.ts`：Supabase 客户端封装
- 角色语义：profiles.role 随登录入口每次刷新——学生端登录一律 student，教师端口令（TEACHER_PASSCODE，默认 123）登录一律 teacher，不保留旧角色
- `src/lib/supabase-ssr.ts`：Supabase SSR 会话管理

## 学生流程与知识体系解耦（重要）

- 学生流程已完全脱离"章节/知识解锁"体系：知识中心页（`/knowledge`）与习题页（`/exercises`）重定向到 `/home`，导航不出现这两个入口；工坊节点全部直接可用（无锁定）；`validateGraph(graph)` 单参签名；execute/workflow 路由无解锁校验；教师中心无解锁管理 tab
- AI 导师提示词不引用教材章节，只按"输入输出/变量/运算/条件/循环/数组"等程序设计思想组织；导师对话覆盖 idea/analysis/build 三阶段，idea 阶段专属规则在 `buildMentorSystemPrompt`（解读学生构想、肯定亮点、引导性提问，绝不代写构想）
- chapters/knowledge_points/exercises 等表的 schema 定义与种子数据保留（库内有历史数据，避免 drizzle push 触发删表）；`listLearningEvents` 用 `not event_type like 'exercise_%'` 过滤历史答题事件
- AI 导师帮助等级 L1-L5 仍按讨论轮数/执行失败次数逐步解锁（这是支架机制，与知识解锁无关）

## 双数据库结构（重要）

dev 预览与线上部署连**不同的 Supabase 库**，用户（如王雨荷）的账号与项目数据都在线上库：

- **develop 库**（dev 预览用）：沙箱进程注入的 `COZE_SUPABASE_URL` 指向的库；种子脚本 `scripts/seed.ts` 直接写这里。
- **product 库**（线上部署用）：只能通过 `exec_sql(env=product)` 操作（仅 SELECT/INSERT 等受限语句）。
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
- `scripts/seed-test-students.ts`：8 个测试学生账号（李思远等，学号 20253101-108，`{学号}@cx-test.local`，密码 Cx@2026test，admin API 幂等）；develop 库另有验证造的林晚晴 20253201 / 沈知行 20253202
- 教材署名（书名/作者/出版社）不出现在任何 UI 与 AI 提示词中，textbooks 表数据仅作内部关联锚点
