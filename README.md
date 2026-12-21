# dsh-redis-context

DeepSeek Harness 插件：直观查看并管理 `redis-context` MCP 写入 Redis 的跨会话上下文记忆（`dshctx:*`）。

一个插件包同时提供两个界面：

- **Web 端面板**：Harness Web UI 左侧栏的「Redis 记忆」入口（Cordis 客户端 + 宿主 HTTP 路由）。
- **dsh-go 原生界面**：手机 App 右侧栏「信息」里的「Redis 记忆」对话操作，以及对话详情「插件」页签、「全部功能」插件分组和输入框上方「插件」入口里的原生面板。

## 功能

- 概览：记录总数、分区数、标签数、带 TTL 的记录数。
- 搜索与筛选：按 key / 正文 / 标签 / 分区搜索，按分区、标签筛选，支持多种排序。
- 记录卡片 / 宫格：dsh-go 原生面板用真正的三列宫格（每 3 张卡片一行，共 4 行 12 条），一屏显示；每张卡片直接展示 key、正文摘要、分区、更新时间、重要度和 TTL，顶部只保留搜索框、操作按钮和一行状态；Web 端为卡片列表，展示标签与正文摘要。
- 详情：查看完整正文与元数据，复制正文。
- 新建 / 编辑：分区、key、正文、标签、重要度、TTL；修改分区或 key 会移动记录并保留 createdAt。
- 删除：带二次确认。
- Web 端导出当前筛选结果为 JSON、自动刷新。
- dsh-go 原生面板的编辑表单正文上限 2000 字（App 输入组件限制）；更长的记录可在详情里查看前 6000 字，完整编辑请用 Web 端面板。

## 数据格式

与 `redis-context` MCP 保持一致（默认前缀 `dshctx`）：

- `dshctx:e:<namespace>:<key>`：Hash，字段 `namespace`、`key`、`content`、`tags`、`importance`、`createdAt`、`updatedAt`
- `dshctx:ns:<namespace>`：Set，该 namespace 下的 key 索引
- `dshctx:namespaces`：Set，全部 namespace

Redis 访问由内置的零依赖 RESP 客户端完成（`lib/store.js`），无需安装额外 npm 依赖。

## 自动安装与配置 Redis

插件加载时会自动检查 `redisUrl` 是否可连接：

- 本机 Redis 已在运行：直接使用。
- 已安装 `redis-server` 但未运行：**优先复用 redis-context MCP 原有的数据目录**（从 profile 的 MCP 配置或运行中实例读取），按 `redisUrl` 的端口自动启动守护进程并加载原有数据；找不到时才用 `$DSH_HOME/storages/redis-context`。绝不会用空目录覆盖已有记录。
- 未安装 `redis-server`：在 Debian/Ubuntu 且以 root 运行时，自动执行 `apt-get install -y --no-install-recommends redis-server`，再启动并等待就绪。
- 远程 Redis 地址只做连通性检查，不会在本机安装。

面板首次读取会等待自动准备完成；失败时在面板状态行和引擎日志中给出原因。

## 安装

在 Harness Web / dsh-go 当前主机上安装本包即可同时获得 Web 端和 dsh-go 原生界面：

```sh
dsh plugin --profile web add dsh-redis-context
# 或从本地目录 / 压缩包安装
dsh plugin --profile web add /path/to/dsh-redis-context
```

## 配置

在 profile 的 `cordis.patch.yml` 中覆盖：

```yaml
- id: dsh-redis-context
  config:
    redisUrl: redis://127.0.0.1:6379
    prefix: dshctx
    defaultNamespace: global
```

未配置时依次读取环境变量 `DSH_REDIS_URL` / `REDIS_URL`、`DSH_REDIS_PREFIX` / `REDIS_PREFIX`、`DSH_CONTEXT_NAMESPACE`，最后回退到本机默认值。

## 宿主 API（Web）

- `POST /api/dsh-redis-context/overview`
- `POST /api/dsh-redis-context/save`
- `POST /api/dsh-redis-context/delete`

仅通过 DSH 的 owner 连接访问。

## 开发

```sh
pnpm install
pnpm run build    # 重新生成 lib/client.js（Web 客户端 bundle）
```

目录说明：

- `lib/index.js`：宿主入口（Web HTTP 路由 + dsh-go 原生面板注册）
- `lib/store.js`：共享 Redis 存储层（RESP 客户端与数据读写）
- `lib/client.js`：Web 客户端 bundle（由 `src/client.jsx` 构建）
- `src/client.jsx`：Web 面板源码
- `cordis.patch.yml`：Cordis bundle patch
