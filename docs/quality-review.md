# F3.2本地质量核对（2026-11-28）

2026-12-08状态同步：12月7日目标服务器浏览器、正式TLS/HSTS、严格CSP、真实合成报告、前端回退和重启持久化均通过，见[部署说明](deployment.md)及[进度](progress.md)。人工读屏、Rubric/模型/推荐质量、多用户/长期负载与费用仍待验收；成功报告六维均为unknown。下文保留本机检查范围，目标部署结果单独记录。

2026-12-05最终收尾：F2.1与F2.4的两项已知展示缺口均补齐；121项单元/组件/契约、35项UI、4项真实简历冒烟、最终nginx3项与内置浏览器历史报告验证通过，详见[收尾清单](local-completion-2026-12-05.md)。入口gzip105055字节，32文件产物检查通过。当时待完成的目标部署已由上述12月7日证据更新，人工读屏仍待验收。

2026-12-05已完成本机复核：119项单元组件契约、35项UI、15项真实后端冒烟、nginx3项与本地回滚通过；真实模型流程完成但发现后端证据判断缺陷，npm依赖审计也有未修复严重/高危公告。完整证据与边界见[本机验收记录](acceptance-2026-12-05.md)，不将下文历史检查当作当前整体已通过。

同日修复复验已完成：工具链audit0、冻结安装与119/35回归通过；后端analysis-v4的新报告正确采用CI原文，证据展开、重算/刷新/历史与退出通过。详见[进度](progress.md)和[依赖安全说明](dependency-security.md)，不据此宣称人工质量或目标部署已验收。

## 可访问性

@axe-core/playwright 4.14.1按wcag2a/wcag2aa/wcag21aa/wcag22aa扫描登录、简历列表/详情、岗位列表/新建/详情、分析创建、任务、报告列表/详情共10页面，0违规；另测768×900视口无横向溢出、Tab首焦点为“跳到内容”、Enter聚焦主内容，共11项通过。数据为MSW合成夹具，覆盖扫描时可见状态，不等于所有动态状态已认证。

人工/代码核对：原生按钮/select/checkbox/details可键盘操作；原生确认框有明确后果；表单可见label；错误aria-live/role=alert，字段错误建立aria-invalid与aria-describedby并在消失/卸载清理；图表有完整表格和文字替代，unknown与unmet的文字/颜色不同。内置浏览器已核对报告概要/雷达/表格、纯文本证据和焦点定位。

尚未运行NVDA/JAWS等真实读屏软件的听读验收，列为人工验收缺口；自动AX语义、键盘与对比度检查不替代读屏全流程。不宣称已获WCAG 2.2 AA认证。目标服务器浏览器/TLS已验证，真实模型报告质量仍待人工验收。

## 构建预算

生产manifest递归核对index.html、动态启动createApplication及/resumes路由静态依赖，去重后门槛307200字节（300KiB）；已纳入CI。初测103501字节，严格CSP启动拆分后104800字节，最终以build-analysis.json与progress记录为准。报告图表独立动态加载。Node gzip默认设置与构建工具压缩等级可能略有差异；体积不代表实际网络时延或生产性能保证。

`pnpm run build:analyze`输出dist/build-analysis.json，列出每个计入块；预算超限非零退出。首次使用src/main.ts查manifest失败，按实际Vite入口index.html修正后通过。

## 安全与部署本地证据

nginx官方Windows稳定1.30.8实际提供生产dist；安全头、所有已实现页面和表单的严格CSP（无unsafe-inline/eval）、缓存、深链与真实API404通过。Zod使用jitless且动态应用装配保证先配置。本轮本机Compose叠加仅config --quiet语法核对，未拉镜像或启动容器；独立8090发布A→B→A成功，原dist不变。12月7日另行完成目标Linux、固定镜像、受信TLS/HSTS及前端回退，后端跨版本回滚仍待验收。

## 已知契约与验收缺口

- 2026-12-05已接入后端新增的文件显示名/解析状态；历史null和UNKNOWN明确显示，不推断成功或回填名称。检查结果见progress。
- 2026-12-05报告接入后端presentation的最终名次和两位小数文本；保持top10顺序，不以前端编号、召回rank或toFixed替代后端结果。
- 原简历映射通过analyses/options查询后跳双ID版本详情，找不到则保留报告内原文，未伪造resumeId。
- 2026-12-04真实模型分析终态、报告/重算已用三页合成PDF完成本地浏览器联调；12月7日目标部署与合成DOCX业务通过，真实读屏听读仍待验收。
- `.smoke-runs/auth-Wzin4r`诊断manifest已cleaned，业务数据清理完成；临时TLS目录删除被自动审批拒绝，未绕过，需维护者手工清理。`auth-2XtTJf`、`auth-II7RTp`两轮曾因夹具提前退出遗漏清理，最终已按精确manifest清理账号/owner及业务记录，目录保留；这两轮匿名会话hash未持久记录，不能确认其即时物理清理，按后端匿名过期策略处理。此限制不冒充清理全通过，详见progress更正。

## 证据入口

- 自动化与键盘：[accessibility.spec.ts](../tests/e2e/accessibility.spec.ts)
- 字段错误关联：[FieldError.test.ts](../src/shared/ui/FieldError.test.ts)
- 原始测试与失败记录：[progress.md](progress.md)
