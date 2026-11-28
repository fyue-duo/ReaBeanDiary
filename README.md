# 红豆日记

一个用**微信原生小程序**写的本地日记应用，带 DeepSeek AI 心情陪伴。

## 功能

- **写日记**：标题、正文、心情、天气、标签、图片（最多 9 张）
- **日历**：42 格月历、按日查看、从日历直接写指定日期的日记
- **统计**：总篇数、本月篇数、连续打卡天数、心情分布、近 7 天柱状图
- **搜索与筛选**：按标题 / 正文 / 标签关键词搜索，支持置顶筛选
- **备份恢复**：导出 JSON、分享到微信、按 ID 去重合并、字段白名单清洗
- **AI 心情陪伴**：云函数托管密钥，三种陪伴风格，结构化心情分析报告
- **数据安全**：全部本地存储，旧版数据自动迁移，导入前做大小 / 条数 / 字段校验

## 技术栈

- 微信小程序原生（WXML / WXSS / JavaScript / JSON）
- 微信云开发（云函数 + 云数据库）
- DeepSeek Chat Completions API
- Node.js 内置测试（`node:test`），前端零依赖

## 目录结构

```
pages/          页面：首页、日历、详情、统计、设置、写日记、AI 聊天
services/       业务层：DiaryService（CRUD）、StorageService（存储）、ImageService（图片）
utils/          纯函数：date、calendar、statistics、validation、backup、id
constants/      常量：存储 key、上限、默认设置
custom-tab-bar/ 自定义底部导航（「写日记」是 navigateTo 动作项）
cloudfunctions/aiAssistant/  AI 云函数（密钥只在服务端）
tests/          Node.js 单元测试
```

## 本地运行

1. 用微信开发者工具导入项目根目录。
2. 在 `project.config.json` 里换成自己的 `appid`。
3. 开通云开发，创建环境，把 `app.js` 里的 `env` 改成你的环境 ID。
4. 右键 `cloudfunctions/aiAssistant` → **上传并部署：云端安装依赖**。

### 云函数配置

| 配置项 | 值 |
|---|---|
| 运行环境 | Node.js 18 及以上（代码依赖全局 `fetch`） |
| 超时时间 | 30 秒（默认 3 秒会导致 DeepSeek 响应被掐断） |
| `DEEPSEEK_API_KEY` | 必填，DeepSeek API Key |
| `DEEPSEEK_MODEL` | 可选，默认 `deepseek-chat` |
| `AI_DAILY_LIMIT` | 可选，每个用户每天最大调用次数，默认 50 |

> 每日配额使用云数据库集合 `ai_usage`。在云开发控制台手动创建这个集合即可；集合不存在时云函数会**降级放行**，不会影响 AI 正常使用。

## 测试

```bash
npm test
```

测试覆盖：日期格式化、日历 42 格算法、连续打卡、心情分布、输入校验、备份清洗、存储迁移与 CRUD（用内存 Map 模拟 `wx` 存储）。

## 数据存储设计（v2）

- `DIARY_INDEX_V2`：索引，保存日记 ID 列表、标签、草稿、设置
- `DIARY_ITEM_<id>`：每篇日记单独一个 key，避免单 key 1MB 上限
- 启动时自动把旧版 `DIARY_DATABASE` 迁移到 v2，迁移幂等；索引写失败会保留旧数据，下次重试
- `getAll()` 带内存缓存，任何写操作后自动失效

## 已知限制

- 图片文件本身不进备份（备份只保存路径），换设备恢复后图片会失效。
- 没有云同步，数据只在本机。
- 单篇标题上限 100 字，正文上限 20000 字。

## 后续计划

- 图片随备份一起导出
- 软删除 + 回收站
- 端到端加密
- GitHub Actions 跑测试
