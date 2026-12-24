# UI 规范验证覆盖

由 `docs/ui-preferences.coverage.json` 与原规范生成；修改清单后运行 `pnpm check:ui-preferences:inventory --write`。本文件不维护第二套规范或正式实施状态，工单见 [#159](https://github.com/hansonyu183/zerp-ui/issues/159)。

共 66 条：53 条有自动断言映射（均为部分覆盖），13 条尚无自动断言。映射存在不代表本次执行通过，也不代表整条符合；执行结果以本次命令退出码、Vitest 报告及 tgz evidence.json 为准。

验证策略：流程条款由任务审查；消费者专属条款由真实消费者验收；文案及常规 UI 语义审查由 Agent 按现有要求判断，不逐项询问用户；仅业务含义不明或需改变已确认要求时，在完成其余开发后按 UI-GOV-06 留一份交付清单。本库检查使用合成模型，不是实际 OIT/ZERP API/E2E。定向检查不是数学证明或全状态穷举。

[UI 细节判断与交付清单](ui-preferences-quantification.md) 明确常规取舍由 Agent 处理，历史量化提议未成为强制标准。浏览器既有 1–2 CSS px 的测量容差用于子像素/同排判断，不授权内容位移或成为新的间距标准。既有 390/1440px 视口只是样本，不定义响应断点。

## 条款映射

| 编号 | 现有证据 | 未完成 / 验收边界 |
| --- | --- | --- |
| UI-GOV-01 | 无自动断言 | 流程验收：任务开始时记录受影响编号及当前工单/父规格。 |
| UI-GOV-02 | 无自动断言 | 人工审查：迁移逐路径保留呈现；测试通过不代替全部条款证据。 |
| UI-GOV-03 | 无自动断言 | 流程验收：用户修订与规范同任务同步，来源可追溯。 |
| UI-GOV-04 | 无自动断言 | 由 Agent 审查用户决定的时序及冲突；仅业务含义不明或需改变已确认要求的未决项按 UI-GOV-06 在开发交付时集中列出。 |
| UI-GOV-05 | 无自动断言 | 流程审查：按共用组件实际复用关系记录受影响页面族/容器/状态、相关桌面/手机路径、已检/未覆盖范围及源码/安装、合成/真实证据面；清单通过不等于任务已遵守，不固定全量检查数量。 |
| UI-GOV-06 | 无自动断言 | 流程审查由 Agent 执行：常规文案/UI自主判断；仅将业务含义不明或要求变更在开发交付后合并为一份清单，不逐项询问用户。 |
| UI-THEME-01 | 无自动断言 | 布局所有权及消费者不补模板仍需架构审查；未穷举业务族。 |
| UI-THEME-02 | [package-theme](#package-theme)、[package-workbench](#package-workbench)、[unit-vuetify-host](#unit-vuetify-host) | 合成宿主直接挂载 App 验证 Vuetify 初始化和品牌色更新。认证与业务外壳、工作台、领域 Tab 和查询按钮有主题响应证据。尚未逐个验证弹层、反馈和输入控件的主题色。 |
| UI-THEME-03 | [unit-theme](#unit-theme)、[package-theme](#package-theme) | 默认 MD3 浅色与主题和明暗独立切换有断言。ZERP 截图作为人工视觉参考，菜单顺序与真实消费者持久化另验收。 |
| UI-THEME-04 | [unit-buttons](#unit-buttons)、[package-theme](#package-theme)、[package-auth-alignment](#package-auth-alignment) | 覆盖公开业务按钮层级、代表性主题响应及登录按钮宽度；各认证状态、业务族和弹层的按钮呈现尚未逐路径穷举。 |
| UI-THEME-05 | [package-layout](#package-layout) | 覆盖表格12px及手机编辑输入16px；正文、菜单、导航、反馈及认证品牌字号与其他标题尚未逐类验证。 |
| UI-THEME-06 | [package-layout](#package-layout)、[package-auth-alignment](#package-auth-alignment)、[package-mobile-detail-close](#package-mobile-detail-close)、[package-related-navigation](#package-related-navigation) | 覆盖代表性桌面动作、48px 顶栏、手机登录触控、认证与业务内容区留白、390px 客户工具栏同排、详情关闭和关联链接。登录卡片阴影、不同字段数量及窄屏换行情形另核对。 |
| UI-SHELL-01 | [package-chat](#package-chat)、[package-layout](#package-layout)、[package-application-alignment](#package-application-alignment)、[package-object-window](#package-object-window) | 合成对象窗口验证固定顶底栏、对齐高度和短视口，另覆盖工作台空窗口状态。真实设备的软键盘及宿主嵌入组合另行验收。 |
| UI-SHELL-02 | [package-chat](#package-chat)、[unit-home-link](#unit-home-link)、[package-object-window](#package-object-window)、[package-navigation-drawer](#package-navigation-drawer) | 品牌首页、窗口紧随导航、聊天靠右、导航和窗口图标主题色及窄窗口关闭导航后的焦点有断言。顶栏完整子项顺序与品牌内容尚未逐项检查。 |
| UI-SHELL-03 | [unit-shell](#unit-shell)、[package-application-alignment](#package-application-alignment) | 慢页面读取期间账户菜单可达有断言，独立安装场景覆盖账户菜单及账户设置页面边界。窄屏文字收起尚未定向检查。 |
| UI-SHELL-04 | [package-related-navigation](#package-related-navigation) | 核对代表性关联目的集合的可见标题；所有导航目标和业务名称重复仍需按路径审查。 |
| UI-SHELL-05 | [package-vou-window](#package-vou-window)、[package-feedback](#package-feedback)、[package-full](#package-full)、[package-reference-feedback](#package-reference-feedback)、[package-field-alignment](#package-field-alignment)、[package-query-states](#package-query-states)、[package-save-qualification](#package-save-qualification) | 覆盖代表性保存、查询失败和长引用错误的布局、去重、正文可操作及重试；所有字段和反馈组合未穷举。 |
| UI-SHELL-06 | [unit-feedback](#unit-feedback)、[unit-overlay](#unit-overlay)、[package-readonly-reference-feedback](#package-readonly-reference-feedback)、[package-query-states](#package-query-states)、[package-save-qualification](#package-save-qualification) | 覆盖代表性只读引用、保存阻塞原因及查询重试；所有核实操作和业务族状态组合未穷举。 |
| UI-SHELL-07 | [package-notice-lifecycle](#package-notice-lifecycle)、[unit-interaction-notice](#unit-interaction-notice) | 覆盖独立安装的代表性手机与桌面合成记录编辑路径；实际 OIT 接入另验。 |
| UI-DESKTOP-01 | [package-layout](#package-layout)、[unit-table-totals](#unit-table-totals) | 仅代表表格存在/字号；字段完整性与超宽策略未穷举，尽量避免横滚处理方式由 Agent 按现有要求判断，见Q3。 |
| UI-DESKTOP-02 | [unit-actions](#unit-actions)、[package-layout](#package-layout)、[unit-number-link](#unit-number-link) | 第二操作列有断言；排序必须在相关表头且不占筛选栏尚无定向证据。 |
| UI-DESKTOP-03 | [package-reference-feedback](#package-reference-feedback)、[package-vou-window](#package-vou-window) | 合成单据覆盖桌面明细单行、完整长值及编辑前后行高。各字段触发校验后的行高组合另行验收。 |
| UI-MOBILE-01 | [package-layout](#package-layout)、[unit-actions](#unit-actions)、[package-application-alignment](#package-application-alignment)、[package-object-window](#package-object-window)、[unit-mobile-interaction-grid](#unit-mobile-interaction-grid)、[unit-mobile-totals](#unit-mobile-totals) | 合成模型覆盖手机列表摘要表格、普通对象逐行操作和桌面明细表。其它字段组合及真实消费者另验收。 |
| UI-MOBILE-02 | [package-vou-window](#package-vou-window) | 覆盖单据描述与数值分列。通用摘要行的多种长值与宽度组合尚未穷举。 |
| UI-MOBILE-03 | 无自动断言 | 现有列表行操作继续可达。各选择组合、全选半选与窄屏换行尚未穷举。 |
| UI-MOBILE-04 | [unit-vou-window](#unit-vou-window)、[package-vou-window](#package-vou-window) | 公开 App 的合成 VOU 验证移动窗口、业务区块标签、所属明细及窗口状态。单元测试还覆盖单区块表头、明细编辑、表尾顺序和子明细页签。真实业务字段与权限组合另行验收。 |
| UI-ACTION-01 | [unit-actions](#unit-actions)、[unit-mobile-action-overflow](#unit-mobile-action-overflow) | 操作可用性、手机详情主操作与更多入口有代表性证据；图标语义及各类宽度和流程组合未穷举。 |
| UI-ACTION-02 | [unit-actions](#unit-actions)、[package-layout](#package-layout) | 手机短文字已验，桌面图标及hover/focus hint尚未完整验证。 |
| UI-ACTION-03 | [unit-actions](#unit-actions)、[unit-review](#unit-review)、[package-readonly-reference-feedback](#package-readonly-reference-feedback)、[package-save-qualification](#package-save-qualification)、[package-auth-alignment](#package-auth-alignment)、[unit-auth-session-actions](#unit-auth-session-actions)、[unit-available-operations](#unit-available-operations)、[unit-operation-pending](#unit-operation-pending)、[unit-reference-sync-load](#unit-reference-sync-load)、[unit-direct-edit](#unit-direct-edit) | 覆盖代表性撤权、禁用、查询及保存的运行中互斥、按回调返回值呈现忙碌、匿名登录操作。互斥覆盖未穷举全部后端回调。 |
| UI-ACTION-04 | 无自动断言 | 新增各入口、标题与成功提示的一致性，以及其他动作文案尚无统一断言。 |
| UI-ACTION-05 | [unit-voucher-undo](#unit-voucher-undo)、[unit-vou-window](#unit-vou-window)、[package-vou-window](#package-vou-window) | 合成 VOU 验证上下级窗口、恢复与关闭、撤销及标题图标单排。真实单据流程和权限组合另行验收。 |
| UI-FORM-01 | [unit-model](#unit-model)、[unit-review](#unit-review)、[package-mobile-readonly-values](#package-mobile-readonly-values)、[unit-display-label](#unit-display-label)、[package-vou-window](#package-vou-window) | 直接编辑、复杂结构和手机只读长值有代表用例；查看、新增与编辑的完整字段顺序组合未穷举。 |
| UI-FORM-02 | [unit-overlay](#unit-overlay)、[package-layout](#package-layout)、[package-application-alignment](#package-application-alignment)、[package-mobile-detail-close](#package-mobile-detail-close)、[package-object-window](#package-object-window) | 手机长详情的焦点、筛选、页码及非零滚动有代表用例。弹层标题分隔线及其主题响应尚无独立断言，所有新增及复杂弹层路径未穷举。 |
| UI-FORM-03 | [unit-login-fields](#unit-login-fields)、[package-layout](#package-layout)、[package-auth-alignment](#package-auth-alignment)、[package-field-alignment](#package-field-alignment)、[package-application-alignment](#package-application-alignment)、[package-mobile-readonly-values](#package-mobile-readonly-values)、[package-object-window](#package-object-window) | 覆盖固定登录字段顺序、认证品牌、同列输入、代表性编辑弹层标题与正文的对齐，以及合成业务导航、账户和工作台的代表性桌面手机布局。真实消费者和全部字段、尺寸及隐藏状态组合未穷举。 |
| UI-FORM-04 | [package-vou-window](#package-vou-window)、[unit-tabs](#unit-tabs)、[package-layout](#package-layout)、[unit-review](#unit-review)、[unit-domain-tabs](#unit-domain-tabs)、[package-domain-tabs](#package-domain-tabs)、[package-object-window](#package-object-window) | 合成普通对象覆盖桌面同页分组、目录焦点定位和手机 Tab 恢复。领域 Tab 覆盖顺序、查询、键盘和链接、撤权以及输入和分页保持。完整七集合、全部窄屏滚动组合及真实消费者另验收。 |
| UI-FORM-05 | [package-vou-window](#package-vou-window)、[unit-tabs](#unit-tabs)、[unit-review](#unit-review)、[unit-reactivity](#unit-reactivity)、[unit-ordered-navigation](#unit-ordered-navigation)、[unit-owned-detail-members](#unit-owned-detail-members)、[package-owned-detail-members](#package-owned-detail-members)、[unit-readable-columns](#unit-readable-columns)、[package-object-window](#package-object-window) | 逐行权限差异、空值和零值、空态及结构错误反馈有公开源码入口断言。独立安装覆盖桌面列、手机编辑字段和归属操作，真实消费者及其它字段组合另验收。 |
| UI-FORM-06 | [unit-model](#unit-model)、[unit-tabs](#unit-tabs)、[unit-review](#unit-review)、[package-tab-input](#package-tab-input)、[package-full](#package-full)、[unit-domain](#unit-domain)、[unit-domain-tabs](#unit-domain-tabs)、[package-domain-tabs](#package-domain-tabs)、[package-object-window](#package-object-window) | 领域Tab顺序、按需读取、单集合、键盘/真实链接、撤权和输入/分页保持有映射；手机宽度有代表性检查，完整七集合和全部窄屏滚动组合及真实消费者另验收。 |
| UI-FORM-07 | [unit-reactivity](#unit-reactivity)、[unit-domain](#unit-domain)、[unit-domain-tabs](#unit-domain-tabs)、[package-domain-tabs](#package-domain-tabs) | 领域Tab顺序、按需读取、单集合、键盘/真实链接、撤权和输入/分页保持有映射；手机宽度有代表性检查，完整七集合和全部窄屏滚动组合及真实消费者另验收。 |
| UI-FORM-08 | [unit-model](#unit-model)、[unit-reactivity](#unit-reactivity)、[unit-overlay](#unit-overlay)、[unit-save-money](#unit-save-money) | 普通输入和未知结果限制有代表性断言。记录窗口直接写入和确认切换由 UI-FORM-10 的公开入口用例覆盖。 |
| UI-FORM-09 | [unit-record-loading](#unit-record-loading) | 永久断言覆盖合成编辑弹窗的读取和保存；真实消费者接入另验收。 |
| UI-FORM-10 | [unit-workspace-windows](#unit-workspace-windows)、[unit-vou-window](#unit-vou-window)、[package-vou-window](#package-vou-window)、[package-object-window](#package-object-window)、[unit-save-money](#unit-save-money) | 公开 App 验证状态栏收起与恢复、关闭确认、上下级窗口、两端的前后项入口和手机窗口切换。真实消费者的权限与会话联动另行验收。 |
| UI-FORM-11 | [unit-calendar-language](#unit-calendar-language)、[package-voucher-dates](#package-voucher-dates)、[package-vou-window](#package-vou-window) | 合成单据明细覆盖桌面和手机日期选择。查询条件的日期显示及表格空字符串留白未在本条单独验证，真实消费者字段格式及设备日历另行验收。 |
| UI-FORM-12 | [package-typed-fields](#package-typed-fields) | 合成模型验证人民币和美元金额及精确值。其他币种、浏览器语言和真实业务写回另验。 |
| UI-FORM-13 | [package-vou-window](#package-vou-window) | 公开 App 以合成模型验证按单位提供的数量合计。真实业务汇总结果另行验收。 |
| UI-FORM-14 | [unit-value-scale](#unit-value-scale)、[package-value-scale](#package-value-scale) | 覆盖合成对象列表与表单、独立安装移动单据窗口，打印沿用相同格式入口。真实消费者及 API 另验。 |
| UI-NAV-01 | [unit-domain](#unit-domain)、[package-navigation-drawer](#package-navigation-drawer) | 覆盖分组默认收起及独立入口的实际链接。不显示导航标题及切换提示仍需定向检查。 |
| UI-NAV-02 | [unit-navigation-icons](#unit-navigation-icons)、[unit-home-link](#unit-home-link)、[package-navigation-drawer](#package-navigation-drawer) | 覆盖代表性语义图标、未知文本、首页修饰键和手机选择后关闭抽屉。桌面收起和全部导航链接的新标签行为仍需逐项检查。 |
| UI-NAV-03 | [unit-model](#unit-model)、[unit-reactivity](#unit-reactivity)、[package-full](#package-full)、[unit-domain](#unit-domain)、[package-domain-tabs](#package-domain-tabs)、[unit-open-url](#unit-open-url)、[unit-unreadable-home](#unit-unreadable-home) | 公开源码覆盖领域单链接、切换高亮、授权裁剪、旧链接失效、工作台首页入口及 `App.openUrl`。公开源码验证无工作台时回退、不可读工作台保留首页空态及增权后读取。 当前侧栏只显示可读工作台入口，品牌始终返回首页。真实 OIT 的静态菜单、部署深链和权限另验。 |
| UI-NAV-04 | [package-related-navigation](#package-related-navigation) | 合成手机详情检查有序关联入口及真实导航目标；其它消费者的页面和目录路径需逐项审查。 |
| UI-NAV-05 | [package-full](#package-full) | 新普通引用按需完整目录及本地分页/过滤有包场景；树形和多选另由字段测试覆盖，真实消费者的目录有效性及作用域联动另验。同一选值在真实消费者各入口的业务名称及字段类型另核对。 |
| UI-NAV-06 | [unit-model](#unit-model)、[package-full](#package-full)、[unit-shell](#unit-shell)、[unit-workbench-load](#unit-workbench-load)、[unit-passive-record](#unit-passive-record)、[unit-workspace-windows](#unit-workspace-windows) | 源码公开入口覆盖首次读取、返回已访问集合、手动刷新及记录窗口重复读取。真实消费者的模型构造和启动请求另核对。 |
| UI-NAV-07 | [package-typed-fields](#package-typed-fields) | 合成单据验证候选列顺序、按规格搜索和回显。真实目录、更多列和真实业务保存另验。 |
| UI-NAV-08 | [package-typed-fields](#package-typed-fields) | 合成单据验证固定选项、级联和远程分页检索。真实服务端查询权限及业务上下文另验。 |
| UI-NAV-09 | [package-typed-fields](#package-typed-fields)、[unit-record-link-style](#unit-record-link-style) | 合成单据验证打开入口和记录窗口。真实业务权限及跨会话目标另验。 |
| UI-WORK-01 | [package-workbench](#package-workbench) | 发行模型主场景与独立安装的 UI 定向场景覆盖四角色桌面和手机布局、主题及细边框。首页集合统一定位及首次读取见相关源码断言。各主题具体表面色和空角色等业务状态另验收。 |
| UI-WORK-02 | 无自动断言 | 由 Agent 结合业务语境审查简短业务中文与同名一致性，不引入任意字数上限；常规文案不要求用户确认，见Q5。 |
| UI-WORK-03 | 无自动断言 | 由 Agent 审查内部实现文案、业务影响与下一步、单位/不可逆提示；只有业务含义不明或需改变已确认要求时按 UI-GOV-06 留交付清单。 |
| UI-WORK-04 | [package-full](#package-full)、[row-detail](#row-detail)、[unit-number-link](#unit-number-link) | 独立安装包场景在翻页后打开并关闭关联窗口，确认地址、查询输入、当前页结果、页码、非零滚动位置及查询次数均保持。真实消费者的数据有效性另验。 |
| UI-WORK-05 | [unit-report-references](#unit-report-references)、[package-report-references](#package-report-references) | 源码组件与独立包公开 App 均覆盖失效报表引用。真实消费者的权限及数据组合另验。 |
| UI-PRINT-01 | [package-print-template](#package-print-template)、[unit-print-current-page](#unit-print-current-page)、[unit-print-record-qualification](#unit-print-record-qualification)、[unit-print-template-binding](#unit-print-template-binding)、[unit-print-template-overflow](#unit-print-template-overflow) | 包场景覆盖合成 A4 单据与 Chromium PDF，系统打印调用使用替身。源码另覆盖当前页读取边界、记录资格、绑定和行高错误。跨平台字体度量、真实消费者权限、业务汇总及实体打印另验。XLSX 设计输入与自动转换待实现及验收。 |
| UI-SCOPE-01 | 无自动断言 | OIT 分类、类型码与首字母排序、停用类型、历史直达及独立配置由真实消费者验收。合成导航场景即使在报告中标注 UI-SCOPE-01，也只证明库的导航行为。 |
| UI-SCOPE-02 | [unit-domain](#unit-domain)、[unit-domain-tabs](#unit-domain-tabs)、[package-domain-tabs](#package-domain-tabs) | 领域Tab顺序、按需读取、单集合、键盘/真实链接、撤权和输入/分页保持有映射；手机宽度有代表性检查，完整七集合和全部窄屏滚动组合及真实消费者另验收。 |
| UI-SCOPE-03 | [unit-workflow-actions](#unit-workflow-actions) | 合成流程动作直接可达有代表证据；真实ZERP放行意见契约由消费者验收，不泛化免确认。 |
| UI-BOUND-01 | 无自动断言 | 人工规范审查：不恢复失效要求；不擅自固定品牌色/字体族。 |
| UI-BOUND-02 | [unit-model](#unit-model)、[unit-passive-record](#unit-passive-record) | 公开入口的合成用例覆盖直接模型、同根会话切换、迟到反馈隔离和打开记录窗口时调用可选 load。oit-go 历史接入验收见 #155。脚本加载运行尚无自动断言，后续用公开入口和实际消费者验证获准版本、会话切换和调用结果。消费者的当前版本与生产行为按各自交付记录验收。 |
| UI-BOUND-03 | [unit-business-constructors](#unit-business-constructors) | 按消费者版本分别核对构造完整结构不依赖网络、响应不能改变结构及启动和实际业务路径。库的合成模型与包测试只覆盖库入口。 |

## 断言入口

### row-detail

[tests/static-application.spec.ts](../tests/static-application.spec.ts) · App

定位：`displays scalar summary values`。普通明细不响应行双击，指定明细从金额格双击打开同一目标。

### package-chat

[scripts/chat-smoke.mjs](../scripts/chat-smoke.mjs) · installed-tgz / built example

定位：`export async function chatSmoke`。底栏顺序、角标、两栏阴影、聊天分隔线及两栏间几何、跨页保留、故障重试和实例隔离。

### unit-interaction-notice

[tests/static-interactions.spec.ts](../tests/static-interactions.spec.ts) · source/public-entry

定位：`shares the latest three-second notice with script messages`。脚本消息与页面消息互相替换，3 秒后消失，节点重挂不重播，保留确认控件。

### unit-record-link-style

[tests/static-target-links.spec.ts](../tests/static-target-links.spec.ts) · unit/public-entry

定位：`mdi-dock-window`。可打开记录的引用显示窗口图标，撤权后保留名称并移除打开入口。

### unit-unreadable-home

[tests/static-target-links.spec.ts](../tests/static-target-links.spec.ts) · source/public-entry

定位：`keeps an unreadable configured workbench at home`。已配置但不可读的工作台使用原首页空态，保持集合未读取，增权后正常读取工作台。

### package-report-references

[scripts/direct-model-smoke.mjs](../scripts/direct-model-smoke.mjs) · tgz/browser

定位：`无效报表分组`。通过公开 App 呈现有效报表正文与合计，自动跳过缺失行列引用和缺少边界行或父组的分组。

### unit-login-fields

[tests/static-application.spec.ts](../tests/static-application.spec.ts) · source/public-entry

定位：`keeps the same root through sign-in and hides business collections when anonymous`。账套、账号、密码按固定顺序呈现，排除未采用的内容成员。

### unit-report-references

[tests/report.spec.ts](../tests/report.spec.ts) · source/component

定位：`keeps the list and valid report facts when row and column references disappear`。跳过缺失行列、无效分组与对应小计，保留正文及其他有效报表事实。

### unit-print-current-page

[tests/static-fields.spec.ts](../tests/static-fields.spec.ts) · source/public-entry

定位：`generates template-controlled current-page printing without querying more records or confirming physical output`。当前页模板打印不追加查询，不调用实体结果确认。

### unit-print-record-qualification

[tests/static-fields.spec.ts](../tests/static-fields.spec.ts) · source/public-entry

定位：`blocks edited and uncertain values from printing until consumer confirms the same formal record`。已修改和结果未确认的记录不可打印，确认后恢复资格。

### unit-print-template-binding

[tests/static-print-template.spec.ts](../tests/static-print-template.spec.ts) · source/template

定位：`refuses unauthorized and secret bindings instead of leaking raw values`。模板绑定拒绝无权字段和秘密值。

### unit-print-template-overflow

[tests/static-print-template.spec.ts](../tests/static-print-template.spec.ts) · source/template

定位：`names an oversized row and rejects invalid measurements`。整行与表头超过纸张可用高度时提示明细位置并拒绝输出。

### package-layout

[scripts/direct-presentation-smoke.mjs](../scripts/direct-presentation-smoke.mjs) · tgz/browser

定位：`export async function directPresentationSmoke`。发行模型主场景和 `pnpm check:ui-preferences` 均执行。代表性客户页包括业务区留白、桌面四列及手机两列筛选、桌面三列编辑、第二操作列、12px表格、32/48px动作、16px手机输入、手机查询与新增同排、手机摘要行分隔线、弹层标题与正文对齐、弹层边界/焦点、手机无溢出。

### package-workbench

[scripts/direct-presentation-smoke.mjs](../scripts/direct-presentation-smoke.mjs) · tgz/browser

定位：`export async function workbenchPresentationSmoke`。发行模型主场景和 `pnpm check:ui-preferences` 均执行。工作台四卡片桌面1+3、手机纵排，验证刷新按钮与卡片间距、卡片细边框、标题分隔线随明暗切换、三主题暗色及恢复浅色。

### package-theme

[scripts/ui-preferences-smoke.mjs](../scripts/ui-preferences-smoke.mjs) · tgz/browser

定位：`default-and-independent-theme-transitions`。认证与业务外壳默认 MD3 浅色，业务外壳全部主题和明暗组合独立切换，各暗色预设实际渲染不同的主色和表面色。

### package-feedback

[scripts/ui-preferences-smoke.mjs](../scripts/ui-preferences-smoke.mjs) · tgz/browser

定位：`success-error-appearance-and-dismissal-preserve-field-and-row-geometry`。成功/失败消息出现与关闭前后字段或表格行四维几何稳定。

### package-tab-input

[scripts/ui-preferences-smoke.mjs](../scripts/ui-preferences-smoke.mjs) · tgz/browser

定位：`query-input-retained-across-collections`。客户查询输入跨根集合往返保持。

### package-full

[scripts/direct-model-smoke.mjs](../scripts/direct-model-smoke.mjs) · tgz/browser

定位：`export async function directModelSmoke`。新静态模型消费者：引用一次加载及分页/过滤、单据明细跨Tab、权限、固定业务能力、报表链接透明无边框及下钻返回位置。

### unit-theme

[tests/shell-preferences.spec.ts](../tests/shell-preferences.spec.ts) · source/public-entry

定位：`defaults to MD3 light`。默认MD3浅色，切明暗后切MD2仍保持暗色。

### unit-feedback

[tests/app-direct.spec.ts](../tests/app-direct.spec.ts) · source/public-entry

定位：`retains failed-save input`。保存失败保持输入与覆盖式编辑。

### unit-tabs

[tests/editor-direct.spec.ts](../tests/editor-direct.spec.ts) · source/public-entry

定位：`uses ordered Material groups`。手机按模型顺序显示分组，首组默认激活，方向键切换保留输入。切到桌面后按顺序显示嵌套分组，隐藏不可读内容。

### unit-ordered-navigation

[tests/static-navigation.spec.ts](../tests/static-navigation.spec.ts) · source/public-entry

定位：`uses array order for root links and domain tabs`。数字形态的根和集合键仍按声明顺序生成侧栏和领域 Tab，并选择首个可读入口。

### unit-owned-detail-members

[tests/editor-direct.spec.ts](../tests/editor-direct.spec.ts) · source/public-entry

定位：`shares ordered readable detail members`。桌面和手机的空态、行成员标题及顺序、空值和零值、跨行字段权限以及行结构错误反馈。

### package-owned-detail-members

[scripts/ui-preferences-smoke.mjs](../scripts/ui-preferences-smoke.mjs) · tgz/browser

定位：`owned-detail-table-and-row-editor-use-the-same-member-labels`。独立安装的桌面明细表和手机行编辑器验证共同成员标签及引用可访问性。

### unit-overlay

[tests/list-preferences.spec.ts](../tests/list-preferences.spec.ts) · source/public-entry

定位：`opens detail over retained conditions`。第二操作列、覆盖式编辑、保留条件和页码。

### unit-direct-edit

[tests/app-direct.spec.ts](../tests/app-direct.spec.ts) · source/public-entry

定位：`enables editing directly`。查看中的对象获准编辑后可直接修改保存。

### unit-actions

[tests/list-preferences.spec.ts](../tests/list-preferences.spec.ts) · source/public-entry

定位：`puts row actions in the second column`。第二操作列及打开编辑不自动写入。

### unit-shell

[tests/shell-preferences.spec.ts](../tests/shell-preferences.spec.ts) · source/public-entry

定位：`keeps the account menu reachable`。页面读取等待时账户仍可达。

### unit-home-link

[tests/static-application.spec.ts](../tests/static-application.spec.ts) · source/public-entry

定位：`uses the framework homepage URL`。品牌区及工作台入口使用库生成的首页链接，普通点击打开首页，修饰键点击保留链接行为。

### unit-navigation-icons

[tests/static-application.spec.ts](../tests/static-application.spec.ts) · source/public-entry

定位：`projects known finite domain icons and renders other domains as text links`。已知领域采用对应语义图标，未知领域保留文字链接。

### package-navigation-drawer

[scripts/ui-preferences-smoke.mjs](../scripts/ui-preferences-smoke.mjs) · tgz/browser

定位：`two-level-navigation-canonical-link-title-and-mobile-close`。二级分类默认收起，属下集合链接与当前标题可见，手机选择后抽屉收起，按 Escape 收起并将焦点还给导航按钮。

### unit-passive-record

[tests/static-application.spec.ts](../tests/static-application.spec.ts) · source/public-entry

定位：`reads the selected record only after the user opens its window`。模型已有选中记录时保持集合页，点击记录窗口入口才读取这条记录。

### unit-workspace-windows

[tests/workspace-windows.spec.ts](../tests/workspace-windows.spec.ts) · source/public-entry

定位：`opens an AA window directly from the workbench`。工作台打开记录保留 URL，直接编辑原模型，同类切换确认与重读，异类窗口激活及保存后的快照比较。

### unit-workbench-load

[tests/static-application.spec.ts](../tests/static-application.spec.ts) · source/public-entry

定位：`loads the workbench once per session and retries only on request`。工作台每个会话首次进入调用读取，返回复用，刷新可明确重试。

### unit-workflow-actions

[tests/list-preferences.spec.ts](../tests/list-preferences.spec.ts) · source/public-entry

定位：`keeps all qualified workflow actions directly reachable`。代表性流程行展示全部获准直接动作且不显示更多操作入口。

### unit-review

[tests/review-preferences.spec.ts](../tests/review-preferences.spec.ts) · source/public-entry

定位：`narrows field reads and writes`。普通用户只读、增权恢复、管理员尊重业务只读及owner失配。

### unit-model

[tests/app-direct.spec.ts](../tests/app-direct.spec.ts) · source/public-entry

定位：`edits the same model`。直接输入、失败保持、disabled与并发保护、退出同根引用及迟到错误隔离。

### unit-reactivity

[tests/business-model-reactivity.spec.ts](../tests/business-model-reactivity.spec.ts) · source/public-entry

定位：`keeps query, page and new-record input`。有序成员/列/权限响应式和跨导航输入保持。

### package-reference-feedback

[scripts/ui-preferences-smoke.mjs](../scripts/ui-preferences-smoke.mjs) · tgz/browser

定位：`long-reference-load-error-preserves-form-and-owned-row-geometry`。长引用读取错误通过字段浮层呈现，表单和所属明细行四维几何稳定；可访问错误描述、限定滚动及重试恢复。

### package-print-template

[scripts/template-print-smoke.mjs](../scripts/template-print-smoke.mjs) · 公开 tgz 独立安装和构建示例的合成单据及真实浏览器 PDF

定位：`export async function templatePrintSmoke`。动态行高、文字未裁切、纸张尺寸/页数、页码、重复表头、35条明细各一次、末尾汇总签字及测量容器回收。

### unit-domain

[tests/static-navigation.spec.ts](../tests/static-navigation.spec.ts) · source/public-entry

定位：`keeps domain collections independently authorized, queried and saved`。每个领域单侧栏链接，切换集合保持高亮；域内独立授权、按需查询、独立保存；移除领域后旧链接失效。

### unit-domain-tabs

[tests/static-navigation.spec.ts](../tests/static-navigation.spec.ts) · source/public-entry

定位：`uses Material domain tabs with real links`。领域多个获权集合用真实 Material Tabs；真实链接/修饰键/空格键、单集合隐藏Tab、撤权重检，以及输入/分页保持且返回不重复查询。

### package-domain-tabs

[scripts/ui-preferences-smoke.mjs](../scripts/ui-preferences-smoke.mjs) · tgz/browser

定位：`material-domain-tabs-keyboard-links-and-input`。公开独立安装消费者的领域Tab、真实href、方向键/Enter激活、查询输入保持。

### unit-buttons

[tests/shell-preferences.spec.ts](../tests/shell-preferences.spec.ts) · source/public-entry

定位：`restores Material primary, ordinary and destructive action hierarchy`。查询柔和主题色、保存实心主题色、删除危险色、关闭文字按钮，保留操作语义。

### package-auth-alignment

[scripts/auth-alignment-smoke.mjs](../scripts/auth-alignment-smoke.mjs) · tgz/browser

定位：`authentication-reference-text-password-alignment`。390/1440px 的公开认证页面覆盖卡片留白、品牌与字段左对齐、引用与文本和密码框的左右边界、全宽登录按钮及手动恢复入口移除。手机同时验证登录按钮的触控高度。

### unit-auth-session-actions

[tests/app-direct.spec.ts](../tests/app-direct.spec.ts) · source/public-entry

定位：`offers only sign-in when anonymous`。匿名时只提供登录按钮并调用登录回调。

### unit-mobile-interaction-grid

[tests/mobile-detail.spec.ts](../tests/mobile-detail.spec.ts) · source/public-entry

定位：`presents a business prompt grid as labeled table rows on a phone`。手机业务提示只读表使用表格行，保留字段标签和数量零值。

### package-field-alignment

[scripts/field-alignment-smoke.mjs](../scripts/field-alignment-smoke.mjs) · tgz/browser

定位：`export async function fieldAlignmentSmoke`。筛选、编辑/只读、所属明细表格与手机摘要表格的可见字段匹配所属容器；错误按钮位于控件内且不遮挡下拉箭头。

### package-readonly-reference-feedback

[scripts/field-alignment-smoke.mjs](../scripts/field-alignment-smoke.mjs) · tgz/browser

定位：`readonly-reference-feedback-reachable`。只读引用使用可读的只读文本、控件边界对齐，错误原因入口仍可正常点击查看。

### package-application-alignment

[scripts/application-alignment-smoke.mjs](../scripts/application-alignment-smoke.mjs) · tgz/browser

定位：`application-pages-and-components-alignment`。逐个访问全部合成业务入口及其详情/Tab、账户/改密、工作台、密钥修改和打印预览；390/1440px验证字段、操作区、Tab、表格、菜单及iframe边界，无文档横向溢出，弹窗位于顶栏下方。

### package-query-states

[scripts/interaction-smoke.mjs](../scripts/interaction-smoke.mjs) · tgz/browser

定位：`query-loading-single-feedback-retry-pagination-and-success-empty`。已有结果的查询显示读取中、一次失败反馈与未更新标识，原条件重试恢复分页，成功空结果隐藏分页。

### package-save-qualification

[scripts/interaction-smoke.mjs](../scripts/interaction-smoke.mjs) · tgz/browser

定位：`mobile-save-qualification-and-unobstructed-specific-feedback`。手机编辑的保存随资格隐藏及恢复；模型失败文案只出现一次，字段不位移且可正常触达。

### unit-available-operations

[tests/list-preferences.spec.ts](../tests/list-preferences.spec.ts) · source/public-entry

定位：`updates row operations when eligibility or permission changes`。业务操作资格及撤权即时反馈，调用前重检及执行互斥。

### unit-operation-pending

[tests/static-application.spec.ts](../tests/static-application.spec.ts) · source/public-entry

定位：`reserves synchronous operations without showing pending and guards later async runs`。同步回调防重入且不显示忙碌，普通函数返回 Promise 时防重复调用，旧会话的完成结果不清除新执行的忙碌状态。

### unit-reference-sync-load

[tests/static-fields.spec.ts](../tests/static-fields.spec.ts) · source/public-entry

定位：`presents synchronous reference candidates without showing a loader`。引用候选同步回调立即呈现结果且不显示加载提示。

### unit-mobile-action-overflow

[tests/editor-direct.spec.ts](../tests/editor-direct.spec.ts) · source/public-entry

定位：`keeps the primary record action in reach on phones`。手机详情最常用操作直达，次要操作收纳并可执行。

### package-mobile-detail-close

[scripts/mobile-detail-smoke.mjs](../scripts/mobile-detail-smoke.mjs) · tgz/browser

定位：`scrolled-mobile-record-close-and-context`。长详情独立滚动、标题区关闭、键盘关闭、焦点及列表上下文恢复。

### package-mobile-readonly-values

[scripts/mobile-detail-smoke.mjs](../scripts/mobile-detail-smoke.mjs) · tgz/browser

定位：`mobile-readonly-full-values-and-desktop-single-line`。手机只读文本完整换行，桌面短文本保留单行呈现。

### package-related-navigation

[scripts/mobile-detail-smoke.mjs](../scripts/mobile-detail-smoke.mjs) · tgz/browser

定位：`mobile-related-link-wrap-and-collection-heading`。手机关联入口的同行及换行、可点击尺寸、真实链接和目标集合标题。

### unit-readable-columns

[tests/list-preferences.spec.ts](../tests/list-preferences.spec.ts) · source/public-entry

定位：`excludes unreadable fields from explicit columns and detail`。字段读取资格恢复后，同步恢复列表列及已打开的详情字段。

### unit-record-loading

[tests/editor-direct.spec.ts](../tests/editor-direct.spec.ts) · source/public-entry

定位：`shows record loading only while the dialog reads the record`。编辑弹窗在记录读取期间显示提示，读取成功或失败后移除，保存期间不显示读取提示。

### package-notice-lifecycle

[scripts/interaction-smoke.mjs](../scripts/interaction-smoke.mjs) · tgz/browser

定位：`top-notice-expiry-and-blocking-acknowledgment`。顶部提示到时消失，桌面和手机模态阻塞背景并在确认后恢复焦点。

### unit-vuetify-host

[tests/app-direct.spec.ts](../tests/app-direct.spec.ts) · source/public-entry

定位：`installs Vuetify on mount`。公开 App 自动安装并在同一宿主重挂载，品牌主色和辅色随模型更新。

### unit-open-url

[tests/static-target-links.spec.ts](../tests/static-target-links.spec.ts) · source/public-entry

定位：`dispatches app URLs to page navigation or existing record windows`。公开 App 以 /app 地址切页或打开外页记录窗口，校验权限、参数、页面地址和未保存确认。

### unit-voucher-undo

[tests/editor-direct.spec.ts](../tests/editor-direct.spec.ts) · 公开源码入口

定位：`runs available voucher undo from a read-only record`。桌面只读单据窗口验证撤销、发送、撤回、审批、取消审批、完成和取消完成，执行中防重，资格取消后移除入口。

### package-typed-fields

[scripts/direct-model-smoke.mjs](../scripts/direct-model-smoke.mjs) · 独立安装浏览器

定位：`zerp-candidate-heading`。验证合成单据金额及固定选项、多列、级联、远程检索、关联打开。

### unit-calendar-language

[tests/editor-direct.spec.ts](../tests/editor-direct.spec.ts) · source/public-entry

定位：`localizes the calendar without changing compact dates`。日历随浏览器语言切换中英文，紧凑日期和模型值保持不变。

### package-voucher-dates

[scripts/direct-model-smoke.mjs](../scripts/direct-model-smoke.mjs) · 独立安装浏览器

定位：`2026-11-20T13:25:30`。桌面和手机单据明细从日历选取日期并验证 YYYYMMDD 显示，桌面另验证日期时间输入。

### unit-value-scale

[tests/editor-direct.spec.ts](../tests/editor-direct.spec.ts) · 公开源码入口

定位：`scales prices and amounts exactly before display and reverses edits before save`。合成价格和金额在列表先缩放再舍入，表单保留原精度并反向缩放后调用保存。

### package-value-scale

[scripts/voucher-window-smoke.mjs](../scripts/voucher-window-smoke.mjs) · 独立安装浏览器

定位：`foreignAmount.fill`。移动单据窗口验证缩放后的只读金额、可编辑金额及切换后回显。

### unit-vou-window

[tests/voucher-window.spec.ts](../tests/voucher-window.spec.ts) · source/public-entry

定位：`uses business group labels, edits and removes owned rows`。桌面和手机单据窗口新增与复制新增、业务分组改名不重置输入、从属明细随主行移除、最小化和下级窗口保留原编辑对象。

### package-vou-window

[scripts/voucher-window-smoke.mjs](../scripts/voucher-window-smoke.mjs) · installed-tgz/public-entry

定位：`shared-voucher-window`。窄屏 VOU 的双行标题、完整区块 Tab、空反馈零占位、合计、日期和窗口操作使用公开入口验收，以及两端主子明细 Tab、桌面单行编辑、标题栏前后项和手机摘要行的样式、数值位置、编辑、删除及返回焦点。

### package-object-window

[scripts/record-window-smoke.mjs](../scripts/record-window-smoke.mjs) · installed-tgz/public-entry

定位：`shared-object-record-window-and-status-popup`。普通对象窗口新增与复制新增、核对两栏间视口和正文滚动、拖动、工作台底栏高度、左侧相邻入口及导航和窗口图标主题色、窗口弹出恢复、未保存关闭确认、焦点恢复、桌面同页分组与明细、键盘目录定位、窗口缩小时的正文滚动及两端切换保留输入和区块状态。

### unit-display-label

[tests/static-fields.spec.ts](../tests/static-fields.spec.ts) · source/public-entry

定位：`displays a reactive LabelField as plain text without making a record dirty`。对象编辑中 LabelField 只呈现纯文本，消费者更新即时显示，权限隐藏且展示值变化不触发未保存提醒。

### unit-business-constructors

[tests/public-api.spec.ts](../tests/public-api.spec.ts) · source/public-entry

定位：`exports business constructors without a public kind on their instances`。公开模型入口导出构造器，读取字段实例时无需业务方声明 kind。

### unit-number-link

[tests/report.spec.ts](../tests/report.spec.ts) · DataList

定位：`moves %s action %s to the number`。单号链接移动对应操作，无剩余操作时移除空列，双击仅执行可用的原单操作。

### unit-save-money

[tests/voucher-window.spec.ts](../tests/voucher-window.spec.ts) · App

定位：`refreshes the baseline when saving`。金额固定两位、聚焦恢复精度、允许清空及保存转只读后正常关闭。

### unit-table-totals

[tests/table-layout.spec.ts](../tests/table-layout.spec.ts) · DataList

定位：`places the operation column second`。桌面合计标题和汇总值对齐。

### unit-mobile-totals

[tests/row-actions.spec.ts](../tests/row-actions.spec.ts) · DataList

定位：`keeps phone records`。手机小计、合计独立标题及有值字段。

## 执行与维护

- `pnpm check:ui-preferences:inventory` 只校验编号完整性、逐条原文摘要、覆盖引用及生成文档同步；不能证明行为。`--write` 更新此生成文件。
- `pnpm test:ui-preferences` 运行直接公开入口的相关源码定向用例。它们不是独立安装证据。
- `pnpm check:ui-preferences` 先校验清单并运行定向用例，再构建、打包、物理独立安装并运行 UI 定向浏览器场景。记录在 `.scratch/package-check-*/evidence.json` 的 `scenarios.installed.assertions`；不重跑全部业务场景。
- `package-full` 为既有完整包场景入口，本片定向命令不执行它。正式发行门禁运行新静态模型完整场景，并执行本片新增主题/反馈浏览器断言；CI校验清单。历史通过记录不当作本轮重新执行结果。
- 新增要求分配新编号；复合要求可用编号加语义后缀记录断言，禁止只验证一个子项就宣称整条通过。删除编号不得复用。新条款须有映射，即便暂时只能记录缺口。原文变更须先重审覆盖，再显式更新该行 requirementSha256（仅编号后的原文，UTF-8），防止旧断言悄悄沿用。
