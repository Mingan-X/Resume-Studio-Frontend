# API对接

2026-12-05 F2.1接入后端displayName与parseStatus：简历列表/详情按纯文本显示名称，null显示“历史文件（未记录名称）”；PARSED显示“已解析”，UNKNOWN显示“状态待核实”。字段来自生成契约，不根据HTTP成功、文件扩展名或页面状态推断。需先部署带此响应的后端，再发布前端。

本机完整登录验收使用后端显式 AUTH_LOCAL_HTTP_ENABLED 模式，只允许 development 与回环地址。前端经 http://127.0.0.1:4173 同源代理访问 API，Cookie 仍 HttpOnly，写请求继续带 CSRF。生产部署沿用 HTTPS。岗位建议响应兼容 jd-extract-v1/v2，该请求等待125秒以容纳本机模型120秒总期限，并关闭自动重发。

接口约定的唯一来源是后端的[接口契约规范](https://github.com/Mingan-X/Resume-Studio-Backend/blob/master/docs/api-contract.md)，已实现接口见后端[HTTP API](https://github.com/Mingan-X/Resume-Studio-Backend/blob/master/docs/api.md)。本文说明前端如何落实这些约定；两者冲突时以后端文档为准，并在前端提交问题记录。

## 1. 当前可对接的接口

F3.1已接入auth/session/login/logout、守卫与CSRF。先GET匿名session，登录POST附CSRF并接受轮换Cookie/CSRF；仅同源HTTPS能验证真实Secure Cookie。前端不传owner/不读取Cookie，CSRF仅内存，非GET/HEAD统一附头。生产必须后端AUTH_ENABLED；开发404兼容仅用于本机旧模式，不作为生产认证降级。

F2.5已接入POST reports/:id/recompute、GET reports及revisions和任务SSE。重算从results.weightsSnapshot复制表单，输入变化换键、同输入重试复用键，后端返回新ID才跳转；原缓存不覆盖。历史按后端游标排序，sourceReportId明确链接。SSE事件名task，Last-Event-ID由同一原生连接恢复携带；前端去重不补序号、不把事件计数算成百分比。

F2.4消费GET reports/:reportId不可变快照，按top10/pending/ineligible返回顺序显示，名次和总分/coverage/upperBound/贡献文本来自同一响应presentation，不用召回rank、不取整补零。结构化简历/画像/逐项执行与证据来自content。用户请求原简历详情时，通过analyses/options分页查询实际版本映射再跳双ID详情；找不到保留报告内文本核对。预算/失败/未执行不转成unknown。真实模型报告已有本机合成样本页面验证，质量指标仍待人工评测。

F2.3已接入GET analyses/options和POST analyses。简历选项由后端过滤为解析成功，corpus版本名/岗位数量/规则配置原样展示；两类游标分别分页，输入变更换幂等键。创建只消费taskId跳站内任务路由，不直接导航未经校验的URL。配置为null时提示不可创建。真实模型终态与报告链路已在2026-12-04用合成样本完成本机页面联调。

F2.2已接入岗位列表、详情/版本、创建、按kind编辑、建议、确认和发布。字段均来自快照生成，索引新增状态宽容显示但未知状态禁止编辑；缺模型仍显示后端message并按MODEL_UNAVAILABLE提示手工录入。JD引用使用用户实际选中文字的UTF-16区间，不猜测或解析message；权重不归一化。发布先confirm后带Idempotency-Key publish，同一版本重试复用键，编辑已发布版以返回的新草稿为准。

当前已对接health、任务查询/取消、简历上传/游标列表/双ID版本详情，全部消费生成契约；契约快照包含后端S3.3和jd-extract-v1/v2兼容变更。真实冒烟同时覆盖隔离开发身份和本机会话认证；独立真实模型流程已使用合成样本验证，目标部署与模型质量仍待验收。来源SHA见[SOURCE](../contracts/SOURCE.md)。

## 2. 契约同步

后端S1.4-T9交付OpenAPI产物后执行以下流程：

1. 把后端产物复制到 `contracts/openapi.json`，在 `contracts/SOURCE.md` 记录后端提交SHA、产物路径和复制日期。
2. 运行 `pnpm run api:generate`，用 @hey-api/openapi-ts 的typescript/zod插件生成到 `src/generated/`。目录不提交，`dev`、`build`、`typecheck` 和 `test` 前自动生成。F1.3实测生成Zod4 Schema满足当前契约，使用默认z.object忽略未知字段；类型等价与坏夹具拒绝由契约测试保证。
3. 运行类型检查。字段变化导致的编译错误逐一修复，不用类型断言绕过。
4. 快照更新单独提交，提交说明写明后端SHA。

F1.3已删除health临时手写定义。不得为尚未在后端合并的接口手写类型或字段。错误code字段对未知字符串保持兼容，其余结构来源于生成Schema。

## 3. HTTP客户端

F1.2已实现本节客户端核心、XHR上传与EventSource基础封装，后续简历上传和任务SSE已接入。`tests/mocks/transportPlugin.ts`只在Vite的e2e模式提供本地传输测试，不属于后端契约；不会进入生产构建。

`shared/api/client.ts` 是唯一调用 `fetch` 的位置，负责：

- 基础路径 `/api/v1`，`credentials: 'same-origin'`。
- 请求超时：默认15秒，使用 `AbortSignal.timeout`；组件卸载或查询取消时中止请求。
- 用生成的Zod Schema解析响应体。解析使用非严格模式，忽略未知字段，使后端新增字段不破坏旧前端；缺字段或类型不符时抛出 `kind: 'contract'` 的 `AppError`。
- 把非2xx响应解析为后端错误体并转换为 `AppError`；错误体本身无法解析时使用 `INTERNAL_ERROR` 文案并保留HTTP状态。
- 从响应头读取 `x-request-id` 并附在 `AppError` 上。
- S3.2之后为非GET请求附加CSRF头（具体名称以后端实现为准）。

feature中的调用方式（示意，实际实现另处理响应头与可见性）：

```ts
// features/tasks/api/useTask.ts
export function useTask(taskId: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => taskKeys.detail(toValue(taskId))),
    queryFn: ({ signal }) => apiRequest(`/tasks/${encodeURIComponent(toValue(taskId))}`, taskSchema, { signal }),
    refetchInterval: (query) => (isTerminal(query.state.data?.status) ? false : 2000),
    refetchIntervalInBackground: false,
  });
}
```

## 4. 错误码处理

| code | 前端行为 |
|---|---|
| VALIDATION_ERROR | 表单页：根据 `details.fields` 标注对应字段（后端提供后）；否则显示后端message |
| BAD_REQUEST、HTTP_ERROR | 显示后端message与requestId |
| NOT_FOUND | 详情页显示“不存在或无权访问”，不区分两种情况 |
| IDEMPOTENCY_CONFLICT | 提示请求内容已变化，生成新的Idempotency-Key后由用户重新提交 |
| INVALID_STATE | 刷新当前资源并提示状态已变化 |
| PAYLOAD_TOO_LARGE、UNSUPPORTED_FILE | 上传区域内显示原因，不进入全局错误 |
| UNAUTHENTICATED | S3.2后跳转登录页 |
| FORBIDDEN | 显示无权限页面 |
| RATE_LIMITED、INTERNAL_ERROR | 显示后端message；`retryable` 为true时提供“重试”按钮 |
| 未知code | 按通用错误显示message与requestId，并在开发控制台记录 |

规划中的错误码名称以后端实现时的 `src/contracts/` 为准，前端在对接时同步更新本表。

## 5. 幂等键

任务取消是后端已实现的可重复操作，不要求Idempotency-Key；前端不自动重试取消，用户可再次确认。202不表示已取消，最终状态由GET确定。

- 创建任务类请求（发起分析、调权重算、触发索引等）必须带 `Idempotency-Key`。
- 用户点击提交时用 `crypto.randomUUID()` 生成，保存在该表单的组件状态中；网络失败或超时后的重试复用同一键；用户修改输入后生成新键。
- 提交中禁用提交按钮，防止重复点击产生多个键。

## 6. 文件上传

F2.1已实现：文件字段file，10MiB上限仅在uploadRules定义；POST成功201表示同步解析产物已保存。失败手动重试保留同一Idempotency-Key，选新文件换键；取消不自动重试。reason直接来自生成契约，扫描/加密明确提示不支持。GET列表缺少文件名/解析状态，当前说明缺口并显示编号/时间/版本，不从其他字段推算。详情GET使用`/resumes/:resumeId/versions/:versionId`，保留后端文本块与位置，不展示语义结构化信息。

- `fetch` 无法报告上传进度，上传使用 `shared/api/upload.ts` 中基于 `XMLHttpRequest` 的实现，同样产出 `AppError`。
- 提交前检查扩展名（`.pdf`、`.docx`）与大小上限，提示文案说明后端仍会校验内容。上限数值从后端接口或文档获取，不在多处硬编码。
- 上传时可取消；取消后不自动重试。

## 7. Mock与夹具

- 使用MSW。handlers放在 `tests/mocks/`，只用于测试和本地开发的显式开关（`VITE_ENABLE_MOCKS=true`，生产构建中禁止开启）。
- 只能mock已经合并进后端契约（即出现在 `contracts/openapi.json` 中）的接口；夹具数据必须通过生成的Zod Schema校验，有测试保证夹具不漂移。
- 基于mock完成的页面在路线图中状态为“待联调”，与真实后端联调通过后才能标为“已完成”。
- 夹具只使用合成数据，不放入真实简历、姓名或联系方式。

## 8. 本地联调

1. 按后端README启动API（默认 `127.0.0.1:3000`）。
2. 前端运行 `pnpm run dev`，Vite把 `/api` 与 `/health` 代理到后端（F1.1配置，示意如下）：

```ts
// vite.config.ts（片段）
server: {
  proxy: {
    '/api': { target: 'http://127.0.0.1:3000', changeOrigin: false },
    '/health': { target: 'http://127.0.0.1:3000', changeOrigin: false },
  },
},
```

后端不开启CORS；联调失败时先检查代理目标和后端进程，而不是要求后端放开跨域。
