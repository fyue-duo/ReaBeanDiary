<div align="center">

# 红豆日记

**一个用微信原生小程序写的本地日记应用，带 DeepSeek AI 心情陪伴。**

[功能](#功能) · [截图](#功能截图) · [技术栈](#技术栈) · [项目难点](#项目难点) · [优化思路](#优化思路) · [快速开始](#快速开始) · [测试](#测试)

![WeChat MiniProgram](https://img.shields.io/badge/WeChat-MiniProgram-07C160?logo=wechat&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)
[![tests](https://github.com/fyue-duo/ReaBeanDiary/actions/workflows/test.yml/badge.svg)](https://github.com/fyue-duo/ReaBeanDiary/actions/workflows/test.yml)
[![release](https://img.shields.io/github/v/release/fyue-duo/ReaBeanDiary)](https://github.com/fyue-duo/ReaBeanDiary/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Storage](https://img.shields.io/badge/storage-local%20v2-DF83A7)

</div>

---

## 功能截图

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png?v=2" width="200" alt="首页" /><br/><sub>首页：问候、搜索、日记列表</sub></td>
    <td align="center"><img src="docs/screenshots/calendar.png?v=2" width="200" alt="日历" /><br/><sub>日历：42 格月历、按日查看</sub></td>
    <td align="center"><img src="docs/screenshots/editor.png?v=2" width="200" alt="写日记" /><br/><sub>写日记：心情、天气、标签、图片</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/stats.png?v=2" width="200" alt="统计" /><br/><sub>统计：连续打卡、心情分布</sub></td>
    <td align="center"><img src="docs/screenshots/ai-chat.png?v=2" width="200" alt="AI 陪伴" /><br/><sub>AI：多风格陪伴与心情分析</sub></td>
    <td align="center"><img src="docs/screenshots/settings.png?v=2" width="200" alt="设置" /><br/><sub>设置：备份、恢复、清空</sub></td>
  </tr>
</table>

> 截图为真机体验版实际运行效果。

---

## 功能

- **写日记**：标题、正文、心情、天气、标签、图片（最多 9 张）
- **日历**：42 格月历、按日查看、从日历直接写指定日期的日记
- **统计**：总篇数、本月篇数、连续打卡天数、心情分布、近 7 天柱状图
- **搜索与筛选**：按标题 / 正文 / 标签关键词搜索，支持置顶筛选
- **备份恢复**：导出 JSON、分享到微信、按 ID 去重合并、字段白名单清洗
- **AI 心情陪伴**：云函数托管密钥，四种陪伴风格（温柔 / 理性 / 朋友 / 混合），结构化心情分析报告
- **数据安全**：全部本地存储，旧版数据自动迁移，导入前做大小 / 条数 / 字段校验 / 图片路径白名单

---

## 技术栈

| 层级 | 技术 |
|---|---|
| 客户端 | 微信小程序原生：WXML / WXSS / JavaScript / JSON |
| 数据存储 | `wx.setStorageSync` + v2「索引 + 每篇日记独立 key」 |
| 云函数 | Node.js 18+ / `wx-server-sdk` |
| 云数据库 | 微信云开发（`ai_usage` 每日配额） |
| AI | DeepSeek Chat Completions（默认 `deepseek-chat`） |
| 测试 | Node.js 内置 `node:test` + `node:assert/strict` |
| 工程化 | Git / GitHub Actions / ESLint 配置 |

---

## 架构

```mermaid
flowchart LR
  subgraph Client[微信小程序]
    Pages[pages/*<br/>页面与交互]
    Services[services/*<br/>DiaryService / StorageService / ImageService]
    Utils[utils/*<br/>date / calendar / statistics / validation / backup]
    Constants[constants/config.js]
    TabBar[custom-tab-bar]
  end

  Storage[(本地存储<br/>DIARY_INDEX_V2 + DIARY_ITEM_id)]
  Cloud[cloudfunctions/aiAssistant]
  Usage[(云数据库<br/>ai_usage)]
  DeepSeek[DeepSeek API]

  Pages --> Services
  Pages --> Utils
  Services --> Utils
  Services --> Constants
  Services --> Storage
  Pages --> TabBar
  Pages -- wx.cloud.callFunction --> Cloud
  Cloud --> Usage
  Cloud -- HTTPS --> DeepSeek
```

---

## 项目难点

### 1. 单 key 1MB 上限：把本地存储拆成「索引 + 单篇日记」

微信 `wx.setStorageSync` 单个 key 上限是 **1MB**。原来所有日记存放在 `DIARY_DATABASE` 一个 key 里，5000 字正文约 15KB，**约 60 篇长文就会写失败**。

改造为 v2：

- `DIARY_INDEX_V2` 保存索引：日记 ID 列表、草稿、标签、设置
- `DIARY_ITEM_<id>` 保存每篇日记的完整对象
- 启动时自动把旧版 `DIARY_DATABASE` 迁移到 v2

迁移顺序是 **写每篇日记 → 写索引 → 写完成标记 → 删除旧 key**，任何一步失败都不会先删旧数据；迁移幂等，重复执行只会补齐缺失项。`getAll()` 增加内存缓存，写操作后失效。

相关代码：[services/DiaryService.js](services/DiaryService.js)、[services/StorageService.js](services/StorageService.js)

### 2. 日历 42 格算法

固定生成 6 行 × 7 列共 42 格，保证切换月份时高度不跳动：

- `(getDay() + 6) % 7` 把 JS 的「周日 = 0」转换成「周一 = 0」
- `new Date(year, month - 1, dayNumber)` 利用 Date 的溢出归一化，自动补齐上个月 / 下个月的日期
- 按 `YYYY-MM-DD` 建 Map，查某天有几篇日记是 O(1)

相关代码：[utils/calendar.js](utils/calendar.js)、[pages/calendar/calendar.js](pages/calendar/calendar.js)

### 3. 连续打卡的边界

连续天数不是简单的「数组长度」：

- 今天有记录 → 从今天往前数
- 今天没记录但昨天有 → 从昨天往前数（保护「今天还没打卡」的用户）
- 今天、昨天都没有 → 0 天

日期先归一化到 `Set`，同一日期写多篇只算一天；从起点逐天 `setDate(-1)`，遇到缺口立即停止。

相关代码：[utils/statistics.js](utils/statistics.js)

### 4. AI 云函数的安全与成本控制

- **密钥不下发**：`DEEPSEEK_API_KEY` 只存在云函数环境变量里，小程序包体中完全没有 key
- **输入防护**：单次输入限制 3000 字；历史消息只保留最近 12 条，且逐条校验 `role` 白名单，防止注入 system 角色
- **结构化输出**：心情分析要求模型返回 JSON，并设置 `response_format: { type: 'json_object' }`，解析失败有兜底
- **每日配额**：按 `openid + 北京日期` 在 `ai_usage` 集合计数，默认每天 50 次；集合不存在时降级放行，避免因为漏建集合导致 AI 完全不可用
- **运行时要求**：依赖 Node 18+ 的全局 `fetch`，`package.json` 已声明 `engines`

相关代码：[cloudfunctions/aiAssistant/index.js](cloudfunctions/aiAssistant/index.js)

### 5. 备份恢复的幂等与坏文件防护

导入前做四层校验：

1. 文件大小 ≤ 10MB
2. 外层结构（`app` / `backupVersion` / `database.diaries` / `database.tags`）
3. 条数 ≤ 10000
4. 逐条字段白名单清洗：`id` 和 `createdAt` 必须有效，标题 / 正文 / 标签做长度限制，未知字段直接丢弃

合并时用 `Set` 保存已有 ID，只添加本地没有的日记，**不会覆盖草稿和设置**。重复导入同一个备份不会产生重复数据。

相关代码：[utils/backup.js](utils/backup.js)、[pages/settings/settings.js](pages/settings/settings.js)

### 6. 图片生命周期

`wx.chooseMedia` 返回的是临时路径，重启小程序后会失效，必须 `copyFile` 到 `wx.env.USER_DATA_PATH` 才能长期访问。

编辑时用 `originalImages` 记录原图；**保存成功后**才删除用户移除掉的旧文件，避免取消编辑导致照片丢失。删除日记、清空日记时也会清理关联图片。

相关代码：[services/ImageService.js](services/ImageService.js)、[pages/editor-form/editor-form.js](pages/editor-form/editor-form.js)

### 7. 可测试性：把纯逻辑从页面里抽出来

把日历算法、连续天数、心情分布、备份清洗拆到 `utils/`，页面只负责渲染；存储层用内存 `Map` 模拟 `wx`，用 Node 内置 `node:test` 覆盖迁移、CRUD、排序、导入去重和快照导出。

相关代码：[tests/](tests/)

### 8. 「写日记」为什么不是 tab 页

tab 页只能用 `switchTab` 打开，不能带 query 参数，也无法用于「编辑指定 id 的日记」。所以把写日记页做成普通页面，用 `navigateTo` 打开：

- 新建：`/pages/editor-form/editor-form`
- 从日历：`/pages/editor-form/editor-form?date=2026-11-28`
- 编辑：`/pages/editor-form/editor-form?id=xxx`

底部导航里的「写日记」是一个动作项，点击时走 `navigateTo`，其他项才走 `switchTab`。

---

## 优化思路

优化不是「想到什么改什么」，而是**先量化、再改、再验证**。下面是我在这个项目里总结的优化方向，按优先级排列。

### 1. 先找瓶颈

- 用 `console.time` / 开发者工具 Performance 测 `getAll()` 的耗时
- 分别用 100 / 500 / 1000 篇日记压测首屏
- 用 `wx.getStorageInfoSync()` 看当前存储占用
- 看云函数日志里的耗时和 token 用量

先记录基线数字，改完再对比，否则不知道有没有真的变快。

### 2. 数据层

- **异步读取**：`getAll()` 现在是同步 `getStorageSync`，数据多会阻塞首屏。改用 `wx.getStorage` Promise 化，或分片索引。
- **分页 / 虚拟列表**：`PAGE_SIZE` 已定义但还没用；首页先渲染 20 条，滚动加载更多。
- **搜索防抖**：输入 200ms 后再过滤；标题 / 正文可预计算小写索引，减少重复 `toLowerCase()`。
- **索引分片**：`DIARY_INDEX_V2` 的 `ids` 过多时，按 500 个一片拆成 `DIARY_INDEX_0/1/...`。
- **精确缓存失效**：现在是写操作后全量失效，可以按 id 精确失效。

### 3. 渲染层

- 日历结果按月份缓存，避免每次 `onShow` 都重算 42 格。
- 长列表使用 `recycle-view` 或虚拟列表，控制节点数量。
- 列表图片加 `lazy-load`，只显示缩略图。
- 首屏加骨架屏，减少「白屏焦虑」。

### 4. 体验

- **草稿自动保存**：输入防抖 1s + `onHide` 落盘。
- **软删除 + 回收站**：删除先标记 `deletedAt`，支持撤销。
- **图片压缩**：选择后 `wx.compressImage`，减少 `USER_DATA_PATH` 占用。
- 统一加载态、空状态、失败重试。

### 5. 安全与成本

- 云函数配额改成原子自增（`_.inc`）+ 事务，避免并发少计。
- AI 输出做长度 / 敏感词过滤。
- 备份支持加密，或只导出文字、不导出图片路径。
- 图片随备份导出：`readFile` 转 base64，或打包成 zip。

### 6. 架构与可维护性

- 把 `settings.js` 里的备份逻辑抽成 `BackupService`。
- 把页面里重复的心情 / 天气映射收敛到 `utils/`。
- 引入轻量事件总线，解决跨页刷新。
- 用 JSDoc 或 TypeScript 给数据模型加类型。
- 全局错误处理：`App.onError` / `onUnhandledRejection`。

### 7. 工程化

- GitHub Actions 跑 `npm test`（已配置）。
- 用 `node --test --experimental-test-coverage` 输出覆盖率。
- 加 ESLint 脚本和 pre-commit。
- 用 `miniprogram-automator` 做端到端冒烟测试。

### 优化优先级

| 优先级 | 优化项 | 收益 | 成本 |
|---|---|---|---|
| P0 | 搜索防抖 + 首页分页 | 首屏速度 | 低 |
| P0 | 图片压缩 | 存储占用 | 低 |
| P1 | `getAll` 异步化 | 大数据量首屏 | 中 |
| P1 | 配额原子自增 | 限流准确性 | 低 |
| P2 | 软删除 + 回收站 | 数据安全 / 体验 | 中 |
| P2 | 图片随备份导出 | 换机可用性 | 中 |
| P3 | 流式输出 | AI 体验 | 高 |

### 面试时怎么讲

不要只说「我做了优化」，按这五步讲：

1. **优化前**是什么数字（例如 100 篇日记首屏 800ms）
2. **瓶颈**在哪（同步读 N 个 key + 全量渲染）
3. **改了什么**（异步 + 分页 + 缓存）
4. **优化后**是多少（例如 200ms）
5. **代价**是什么（复杂度、内存、首屏骨架）

---

## 目录结构

```
pages/
  index/          首页：列表、搜索、筛选
  calendar/       日历：42 格、按日查看
  detail/         详情：置顶、删除、编辑入口
  stats/          统计：连续天数、心情分布、周柱状
  settings/       我的：备份恢复、AI 入口
  editor-form/    唯一的写日记 / 编辑页（非 tab）
  ai-chat/        AI 心情陪伴
services/
  DiaryService.js   日记 CRUD、草稿、标签、迁移、缓存
  StorageService.js 本地存储封装（索引 + 单篇 key）
  ImageService.js   图片持久化
utils/
  date.js           日期格式化
  calendar.js       42 格月历算法
  statistics.js     连续天数、心情分布、周统计
  validation.js     日记字段校验
  backup.js         备份字段清洗与结构校验
  id.js             唯一 ID
constants/
  config.js         存储 key、上限值、默认设置
custom-tab-bar/     自定义底部导航（5 项，其中「写日记」是动作项）
cloudfunctions/
  aiAssistant/      AI 云函数（密钥、配额）
tests/              Node.js 单元测试（41 个）
docs/screenshots/   README 截图
```

---

## 数据存储设计

| 版本 | 结构 | 问题 |
|---|---|---|
| v1 | 所有日记放在 `DIARY_DATABASE` 一个 key | 单 key 1MB，长文约 60 篇就写失败 |
| v2 | `DIARY_INDEX_V2` 索引 + `DIARY_ITEM_<id>` 每篇一个 key | 首次读取需要读 N 个 key，用内存缓存抵消 |

v2 迁移规则：

- 先写 item，再写 index，再写完成标记，最后删除旧 key
- 索引写失败时保留旧数据，下次启动重试
- 迁移幂等，中断后可以继续
- `getAll()` 结果缓存，写操作后失效

---

## 安全边界

- **密钥**：DeepSeek Key 只存在云函数环境变量 `DEEPSEEK_API_KEY`，前端包体和小程序代码里没有 Key。
- **备份导入**：图片路径必须是 `USER_DATA_PATH` 下的图片，拒绝 `..`、网络地址和非图片扩展名；图片最多 9 张。
- **字段限制**：日记 id 只允许 `[A-Za-z0-9_-]` 且不超过 64 字符；标签最多 50 个、每个 20 字；标题 100、正文 20000。
- **云数据库权限**：`ai_usage` 必须设为「仅管理端可读写」，客户端不可读、不可写；否则用户可以改自己的配额。
- **配额**：当前是读-改-写，高并发下可能少计；严格限流需要原子自增 + 事务（见 Roadmap）。
- **隐私**：AI 聊天内容会发送给 DeepSeek；本地日记是明文存储，没有加密。上架前需要隐私政策和首次使用同意。
- **配置文件**：`project.private.config.json` 已 gitignore。

---

## 快速开始

### 1. 导入项目

```bash
git clone <你的仓库地址>
```

用微信开发者工具导入项目根目录，在 `project.config.json` 里换成自己的 `appid`。

### 2. 开通云开发

在 `app.js` 里把 `wx.cloud.init({ env: ... })` 改成你的云环境 ID。

### 3. 部署云函数

右键 `cloudfunctions/aiAssistant` → **上传并部署：云端安装依赖**。

云函数配置：

| 配置项 | 值 |
|---|---|
| 运行环境 | Node.js 18+（代码依赖全局 `fetch`） |
| 超时时间 | 30 秒（默认 3 秒会导致 DeepSeek 响应被掐断） |
| `DEEPSEEK_API_KEY` | 必填，DeepSeek API Key |
| `DEEPSEEK_MODEL` | 可选，默认 `deepseek-chat` |
| `AI_DAILY_LIMIT` | 可选，每个用户每天最大调用次数，默认 50 |

> 每日配额使用云数据库集合 `ai_usage`。在云开发控制台手动创建即可；集合不存在时云函数会降级放行，不会影响 AI 正常使用。

### 4. 运行测试

```bash
npm test
```

---

## 测试

使用 Node.js 内置 `node:test`，不引入 Jest，零依赖。

| 测试文件 | 覆盖内容 |
|---|---|
| `tests/date.test.js` | 日期格式化、闰年、周几、当天起止 |
| `tests/calendar.test.js` | 42 格、周一开头、跨月补齐、闰年 2 月 |
| `tests/statistics.test.js` | 连续打卡、本月篇数、心情分布、近 7 天 |
| `tests/validation.test.js` | 标题 / 正文 / 图片数量上限 |
| `tests/backup.test.js` | 字段白名单、长度限制、备份结构校验 |
| `tests/diary-service.test.js` | 迁移、CRUD、置顶排序、草稿、标签、导入去重、快照 |

```text
tests 41
pass  41
fail  0
```

---

## 工程化

- **Git**：`main` 分支，提交信息按 `feat/fix/chore` 组织
- **GitHub Actions**：推送和 PR 自动跑 `npm test`
- **ESLint**：项目根目录保留 `.eslintrc.js`
- **打包排除**：`tests/`、`docs/`、`README.md`、`package.json` 等不会打进小程序包
- **隐私**：`project.private.config.json` 已加入 `.gitignore`

---

## Roadmap

- [ ] 首页分页 / 虚拟列表，搜索防抖
- [ ] 图片随备份一起导出
- [ ] 草稿自动保存
- [ ] 软删除 + 回收站
- [ ] 日历左右滑动切月
- [ ] AI 流式输出
- [ ] 严格限流（事务 / 原子自增）

---

## 说明

- 本项目为个人练习 / 简历项目，数据全部保存在本地，没有云同步。
- AI 功能会调用 DeepSeek API，部署前请确认自己的 Key 和用量。
- 截图来自真机体验版实际运行效果。

---

## License

本项目基于 [MIT License](LICENSE) 开源。
