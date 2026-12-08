# 2026-12-05 工具链依赖安全修复

本机收尾再次执行`pnpm licenses list --json`，盘点354个包名，未出现UNKNOWN/UNLICENSED条目；按锁文件hash保存去除本机路径的[名称、版本与许可证清单](research/licenses-2026-12-05.json)。MPL-2.0条目为axe工具与lightningcss（含本机平台包），Python-2.0为argparse；保留它们的来源和许可证材料，不把盘点结果描述为发布法律审查结论。当前最终页面回归见progress（121项单元/组件/契约、35项UI），无需因文档盘点再次安装无变化的依赖。

维护者授权修复本机验收发现的依赖告警。以下精确覆盖位于pnpm-workspace.yaml，解析结果由pnpm-lock.yaml固定；直接框架、Vue测试工具和OpenAPI生成器版本保持不变。

| 路径 | 原版本 | 修复版本 | 范围 |
| --- | --- | --- | --- |
| cross-spawn | 7.0.6 | 7.1.1 | Windows命令/参数注入，ESLint和OpenAPI工具链 |
| js-yaml | 4.2.0 | 4.3.2 | YAML资源消耗，OpenAPI引用解析器 |
| minimatch | 11.0.9 | 11.0.10 | 缓存键处理，ESLint工具链 |
| js-beautify 2.0.3 → glob | 13.0.7 | 14.0.6 | ignore模式处理；只覆盖该父依赖 |
| editorconfig 3.0.2 → minimatch | 10.2.6 | 11.0.10 | 匹配资源放大/转义；只覆盖该父依赖 |

glob同时将path-scurry由2.0.2带到3.0.3。当前官方最新Vue测试工具与OpenAPI生成器仍带入受影响范围，因此使用最小范围的传递依赖覆盖；代价是上游升级时需复核覆盖是否仍必要。未批量运行audit fix，未忽略告警或放宽peer检查。

官方npm registry和精确发布包README已核对：minimatch/glob保留CommonJS和ESM导出，实际调用的globSync、hasMagic、Minimatch、escape仍存在。glob/minimatch/path-scurry的Node引擎兼容本项目24.22.3，cross-spawn要求>=8；js-yaml未声明engines。以上包无peer约束、未标deprecated，许可证分别为MIT或BlueOak-1.0.0。详细元数据及公告保存在后端docs/research/security-dependencies-2026-12-05.json和docs/dependency-audit.md。

跨主版本专项实际验证带空格、花括号、方括号、井号的临时目录，覆盖glob列表和ignore、EditorConfig同步/异步配置匹配、HTML格式化及js-beautify CLI按文件规则格式化，结果通过。首次辅助脚本对inline span的换行假设不成立，明确inline=[]后复核通过，不涉及项目测试修改。

锁文件生成与冻结安装通过；修复后`pnpm audit --json`为所有等级0。类型检查、Lint/格式、119项测试、构建与首屏预算、32文件静态产物检查和35项UI回归通过，详细结果见progress。npm零告警不替代生产静态产物检查、镜像OS审计或真实模型质量验收；原验收失败记录保留。
