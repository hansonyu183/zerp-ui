# 静态响应式业务模型接口

静态模型规格见 [#152](https://github.com/hansonyu183/zerp-ui/issues/152)，窗口及构造器的本地验收见 [#22](https://github.com/hansonyu183/zerp-ui/issues/22)。本文描述当前源码。使用 [0.52.0 原包或修复包](../../README.md#固定版本安装)时，按对应发行证据的 `sourceSHA` 查阅接口。相较于 [0.52.0 原包](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.52.0/docs/interfaces/README.md)，当前源码扩展了桌面分组、可编辑日期显示和只读单据操作。三个 0.52.0 包均不含 `valueScale` 和 `runPublishedScript`。固定安装 `0.51.1` 请查阅[该版本的接口](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.51.1/docs/interfaces/README.md)。

- [完整类型](../../src/model/business-model.ts)：固定普通属性、字段、统一对象、所属明细、独立集合、领域分组、打印、权限、工作台及应用生命周期。
- [完整合成对象](../../examples/model-contract/static-application.type-example.ts)：直接定义客户、AA、AB、子明细、引用、格式、模板、工作台及完整匿名应用。
- [类型验收](../../examples/model-contract/static-application.type-test.ts)：拒绝旧属性、错误值和错误操作层级，只参加编译。

`@zerp/ui/model` 导出的构造器和类型，可在无 Vue、Vuetify 或 CSS 的环境中使用。完整静态示例只参加编译，不作为可运行应用导入；可运行的合成消费者位于 examples/model。下述行为的验收以 #159 及关联工单的确切提交、公开入口与独立安装证据为准，类型编译本身不证明行为。

## 应用、认证与工作区

`App` 接收同一个响应式 `BusinessModel`。应用级品牌、主题、会话和消息留在根上。`authentication` 持有登录表单及 `operations.signIn`。`work` 持有业务成员、账户和可选首页集合。登录页使用固定模板，从认证表单的直接成员分别读取第一个单选引用、文本和密码字段，对应账套、账号和密码。工作页接收工作区节点与共用呈现属性。匿名使用登录页，就绪与强制改密使用工作页。

`App` 在宿主 Vue 应用内统一安装 Vuetify。消费者导入 `@zerp/ui/style.css` 并提供模型。可选的 `brand.primary` 和 `brand.secondary` 指定品牌色，更新这些值时主题随模型响应。主题预设和明暗选择沿用 `theme.value/change`。

浏览器同一 JavaScript 运行环境同时挂载一个 `App`。卸载后可挂载新的根模型。库在模块内保存当前界面状态和操作，卸载时释放。不同浏览器标签页各自持有自己的状态。

从旧版升级所需的模型及回调调整见[迁移清单](static-migration.md)。

### 常驻聊天

按 [#222](https://github.com/hansonyu183/zerp-ui/issues/222)，在登录前从 `@zerp/ui/model` 导入 `Chat`，用 `new Chat(...)` 定义可选的 `work.chat`。消费者提供受信且无凭证的 `src`，为每次挂载生成唯一的 `instanceId`，维护 `status` 和非负整数 `unread`。无节点、实例为 null、匿名或强制改密时不加载。

- 有效工作区无需点开就加载 iframe。每次 load 调用 `attach(instanceId, frame)`，其中 frame 是 contentWindow。消费者校验来源、窗口及实例，处理握手、订阅与迟到事件。页面重载时废弃旧握手并换新实例。
- 仅 `ready` 显示内容和非零角标。`connecting` 遮蔽内容，`unavailable` 提供重试。消费者在 `retry(instanceId)` 中重置状态并换新实例。
- 底栏聊天按钮切换侧窗，手机占满两栏间区域。收起、切页和调整尺寸保留原 frame。切换身份、撤权、登出或卸载时移除旧 frame，对已 attach 的实例调用一次 `detach(instanceId)`。消费者按 id 释放订阅并清理旧数据，不得覆盖新实例。同一根模型可以再次登录。

## 领域、对象与集合

`ObjectNode` 构造普通对象，`VOU` 构造单据。构造器提供各自的 `family` 识别值。`ListCollection` 承载独立查询、权限和保存边界。公开类型 `Collection` 包含 `ListCollection` 和首页 `Workbench`。栏目、分类与领域组织业务入口。

- `BusinessModel.work.members` 的类型为 `(Category | DomainGroup | ListCollection)[]`。工作区栏目和领域按数组顺序呈现。
- `Category.members` 是有序的领域与折叠分类数组。`DomainSection.members` 是有序领域数组。键在同层唯一，分类固定一层。
- `DomainGroup.members` 的类型为 `ListCollection[]`。Tab 和默认可读集合按数组顺序确定。各层成员使用自身的唯一 `key`。每个集合只定义一次，路由、工作台、关联和权限使用原集合引用。

```text
BusinessModel.work.members
├─ 基础资料（Category）
│  └─ 客户（DomainGroup）
│     ├─ 客户（ListCollection）
│     ├─ 账款设置（ListCollection）
│     ├─ 联系人（ListCollection）
│     └─ …
└─ 单据（Category）
   └─ 采购（DomainSection）
      ├─ AA 采购订单（DomainGroup，持有 AA 集合）
      └─ AB 采购收货（DomainGroup，持有 AB 集合）
```

侧栏显示栏目的折叠结构及领域链接。领域标签与可选有限语义图标由 `DomainGroup` 提供，链接以该领域第一个可读集合为目标。不可读的领域、空栏目和空分类自动隐藏。消费者可用 `hiddenFromNavigation` 表达单据类型停用等业务事实，已授权的集合链接仍可直达。根直属集合可通过路由、工作台或关联进入。

领域内容区按模型顺序用 Material Tabs 呈现多个获权集合，单集合直接展示。直达链接选中对应 Tab，切换 Tab 保持侧栏领域高亮。切换保留集合输入、条件和分页，已访问集合在 Tab 间往返时不重复查询，只挂载当前集合。各集合独立持有条件、结果、选择、分页、草稿及操作。字段分组及 RecordsNode 所属明细保留各自语义。

2026-11-18 接口修订规定，字段、分组、记录及其他有先后顺序的内容用数组表达。对象 `members` 数组决定字段和分组的顺序，同一对象内 `key` 唯一。`label` 是必填的显示名称，类型为字符串。`ListCollection` 按 `columns` 数组的顺序、`key` 和 `label` 呈现，空表也有表头。已获权字段可以被独立集合的显式列或打印路径引用。缺少显式列所指的成员时应给出可定位的模型错误。

### 单据 VOU

从 `@zerp/ui/model` 导入 `VOU`，在业务源码中使用 `new VOU(...)`。单据表头以 `new ObjectNode({ ...配置, voucherRole: "header" })` 构造。记录仍通过 `App`、集合和记录窗口入口打开。桌面和手机共用记录窗口及分组 Tab，桌面用明细表格，手机用可点开的连续摘要行。下述底部流程与创建下级入口适用于手机单据窗口。

- 首个 `members` 成员是 `voucherRole: "header"` 的标准对象。直属 `RecordsNode` 用 `voucherRole: "details"` 标识主明细，标准对象用 `voucherRole: "tail"` 标识表尾。主明细行中的所属 `RecordsNode` 可以用 `voucherRole: "subdetails"` 标记子明细。各角色节点唯一，子明细在各行中声明同一结构。手机端把直属普通字段和关联内容放入可读的表头区块。桌面端和表头不可读时，可读的直属内容显示在区块上方。原有列表列和打印路径仍可引用直属字段。
- 单据可声明 `singleSection: true`，表示表头、主明细和表尾同属一个区块。无可读子明细时，桌面和手机按成员顺序连续显示，不生成区块导航。直属字段沿用上条规则。有可读子明细时保留分组页签。
- 分组 Tab 取对应节点的 `label`。桌面和手机均根据可读子明细分组显示独立 Tab，一次显示一条主明细所属的子明细组。改名使用同一个 `key`，组件保留选中区块和原值。手机明细行使用可读成员的格式化值。描述放在左侧，整数、小数及金额靠右。业务方可通过 `voucherSummary` 提供补充文本。
- `number` 和 `status` 显示在手机单据的标题区。可用 getter 从既有业务字段取值。可选 `totals.quantities` 及 `totals.amount` 由业务方提供十进制字符串，UI 只格式化。声明 `forwardAction` 指定唯一的当前流程动作，操作资格仍以操作的 `disabled` 为准。
- `children` 有序列出创建下级的类型名、目标集合及回调。回调接收来源 `VOU`，成功时将由源码定义的新单写入目标集合的 `draft`。目标集合须在应用静态工作区声明。子单和来源单的 `businessType` 不同时，UI 在原页面打开独立子窗口并保留来源窗口。模型负责编号、保存、子明细随主行删除、流程资格和写回。
- 最小化保留窗口、原模型和编辑快照。恢复时继续使用同一窗口。桌面和手机标题栏的上一项和下一项按当前集合的可读结果定位，保留列表分页。单据窗口分别显示为上一单和下一单。

### 所属明细与工作台行

0.48.0 移除 `RecordsNode.columns`。消费者在源码中一次声明有序的行成员，创建每条记录时据此构造独立的 `ObjectNode.members`。同一明细的各行使用相同的成员结构、顺序和标题。

明细先裁剪无权行。桌面表格和手机摘要表格使用同一组字段，只显示在每条可读行上均可读的成员。字段按 `members` 的顺序呈现，按 `key` 对应，标题使用成员的 `label`。可见字段保留空字符串、空值和零的位置。字段因某一行无读取权限而被裁剪时，两端都隐藏该字段，不报模型错误。库检查可读行的成员键是否重复，并对比各可读行的成员结构、顺序和标签。发现不一致时反馈行位置。消费者负责保证每行都符合源码中的静态定义。

没有可读行时显示空态。首条可读行出现后，用既有成员呈现表格。工作台也按各行 `members` 的顺序呈现可读的摘要字段。独立集合列和打印模板列继续按各自的有序数组工作。0.47.0 使用原有的 `RecordsNode.columns` 和对象式根成员及领域成员。

明细增删只改变本地模型，随父对象保存。新增回调按同一份静态定义构造独立行及字段。嵌套对象只有分组含义时，保存由父对象负责。

## 集合路由与记录窗口

库管理浏览器历史和页面路由。`/app/` 定位到工作台集合，普通集合路径由静态集合键及层级推导。唯一键使用 `/app/<集合键>`，重名使用完整静态层级，每个路径段分别编码。部署服务器将 `/app` 和 `/app/*` 交给前端应用入口。已知但不可读的集合不会读取数据。未配置工作台时，首页进入首个可见领域的首个可读集合。已配置但不可读时，首页显示空工作区。未知页面显示 404。认证及强制改密优先呈现，登录后恢复原页面地址。

资料和单据的正式记录窗口复用集合的 `operations.create.run()` 打开新增草稿。可选的 `operations.create.copy(source)` 提供「复制新增」，由消费者选取可复制业务值并设置独立的 `draft`。两者共用新增资格。

记录查看、编辑和新增属于工作区窗口。消费者在可打开窗口的 `ObjectNode` 上提供静态 `businessType`，记录的 `identity` 表示同一类型中的具体对象。每种类型只有一个窗口。工作台、关联或列表入口可直接打开窗口，当前页面地址和集合分页保持原样。窗口按记录当前资格直接开放编辑，无需切换模式。编辑时直接修改原响应式对象，消费者可用 Vue 监听字段和明细变化。保存调用 `operations.update.run(record)`，所属明细的 `create/remove.run` 接收原 `RecordsNode`，本地明细随父对象提交。保存成功后消费者写回确认值，窗口更新本次保存范围的快照。切换同类记录时对比当前业务值与快照。有差异时先确认，取消则留在原记录，继续切换时离开的对象保留当前值。普通对象与单据共用位于 App 顶栏和底栏之间的记录窗口。标题栏和操作区持续可达，正文独立滚动。消费者通过有序成员和分组声明内容，UI 库根据窗口类型和视口决定呈现。桌面普通对象在同一正文依序展示各组，手机普通对象和单据窗口以 Tab 呈现多个区块。普通对象的直属字段与分组并存时，直属字段归「基本信息」。拖动窗口标题可在工作区域内移动窗口。底部状态栏的「窗口」菜单列出已最小化的窗口，手机也列出后台窗口。菜单可按名称恢复或关闭窗口，关闭含未保存变更的窗口须先确认。窗口状态随会话结束清除。

### 从地址打开页面或记录

宿主通过组件引用调用 `App.openUrl(url: string): boolean`。例如 `openUrl("/app/customers")` 切页，`openUrl("/app/AB?id=560009")` 打开单据窗口并保留地址栏、浏览器历史及列表上下文。记录 `id` 由此方法解析。直接在地址栏访问集合深链会打开集合页。调用须在工作区就绪后进行，并使用同源且符合部署基路径的地址。空或重复 `id`、未知参数、片段、不可读目标或正在等待确认的交互会返回 `false`。

UI 依次从当前选中对象、当前页 `items` 和可选的 `ListCollection.resolveRecord(id)` 查找记录。回调同步返回原业务对象或 `undefined`。需要构造记录时，按消费者源码中的完整静态定义创建。对象须有相同的 `identity`、有效的 `businessType` 和当前读取资格。需要请求业务数据时由记录的 `load(id)` 读取并回写。返回 `true` 表示请求已受理，仍可能等待同类记录切换确认或异步读取。

### 按需读取

工作台和分页列表均属于集合层。工作台作为可选的首页集合保留有序呈现的四个固定区块。三个读取回调均可省略：

| 目标 | 回调 | 数据范围 |
| --- | --- | --- |
| 分页集合 | `load({ page, pageSize })` | 读取指定页，查询条件来自所属集合 |
| 记录 | `load(id)` | 读取该记录的字段和所属明细 |
| 工作台集合 | `load()` | 读取四块中当前获权的内容 |

集合、工作台及窗口外的对象按会话复用首次读取结果。正式记录每次打开窗口或切入同类型窗口时执行已声明的 `load(id)`，回调完成前将业务值写回原对象。读取中暂停编辑，失败时可以重试，成功后窗口复制业务值作为未保存比较快照。无 `load` 的记录及身份为空的新增记录用打开时的业务值建立快照。重复打开当前记录和切换到已打开的其他类型窗口只激活窗口。分页调用集合 `load`。显式「查询」从第一页开始，调用已配置且启用的 `operations.query.run`，未配置查询操作时调用 `load`。分页成功后消费者一起更新 `page`、`items`、`total`，失败时保留已有结果。消费者校验迟到结果的会话、目标和请求有效性，再更新数据或消息。

## 操作与会话

节点读取资格及会话修订自 0.49.0 起适用。固定使用 0.48.0 的消费者可查阅[该版本的接口](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.48.0/docs/interfaces/README.md)。

消费者把业务状态和权限直接反映到同一个响应式模型。集合和业务节点提供可选的 `readable: boolean`，在会话允许访问时省略表示可读。`readable: false` 隐藏节点及其所属内容，并阻止经由列表列、链接和打印读取该内容。表单沿用 `readOnly`，操作沿用 `disabled`。实际请求的鉴权和状态校验由后端负责。

UI 只显示可读节点上已配置且 `disabled` 为 false 的业务操作按钮。入口隐藏时不得调用 `run`。UI 调用前读取当前模型状态并防止同一目标重复执行。`Operation.run(input)` 同步返回 `void` 时直接结束，返回 `Promise<void>` 时由 UI 自动管理忙碌状态直到 Promise 完成。发起请求的回调返回代表请求完成的 Promise。需要解释业务阻塞或核实结果时，由模型 `messages` 提供信息。实现及验证状态见 [UI 规范验证覆盖](../ui-preferences-coverage.md)。

单据可以通过 `VoucherOperations.undo` 提供「撤销」。UI 按可用操作规则调用回调，消费者决定是否允许回退、回退的业务范围及结果，并把确认后的状态和值写回原模型。打印窗口不呈现撤销。

桌面单据窗口的表单只读时，仍可显示已配置且启用的 `undo`、`send`、`withdraw`、`approve`、`unapprove`、`complete` 和 `uncomplete`。这些操作不会授予字段编辑权限。手机单据窗口通过 `forwardAction` 从 `submit`、`send`、`approve` 中指定一项可用的主流程操作，这三项不进入更多菜单。单据列表不显示 `complete` 和 `uncomplete`，桌面和手机单据窗口只在「…」菜单提供这两项操作。

`messages` 中设置 `blocking: true` 的消息逐条以模态弹窗呈现。用户点击「确定」后结束这次提示；等待确认时应用背后的界面不可操作。确认只处理消息呈现，实际业务操作及资格仍由消费方模型决定。同一目标、级别和文案同时待确认时合并为一次。普通消息和交互节点中无需回答的 `message` 共用界面顶部的提示位，新消息替换上一条，3 秒后自动消失。当前操作的阻塞原因或待核实提示保留就近入口，最多显示最近一条。提示消失后不会因界面重新挂载而重播同一条消息；消费方仍持有和管理 `messages` 数组。

登录前一次定义完整集合及认证结构并传入同一个响应式根对象。UI 管理当前目标的读取、等待和重试呈现。消费者实现读取、业务校验及结果回写。`Session` 只声明会话状态和 `owner`。匿名状态的 `owner` 为 `null`，就绪和强制改密状态的 `Owner` 由账套 `ledger`、操作员 `operator` 和会话代际 `generation` 组成。同一账号重新登录也应更新代际，使上一会话的迟到结果失效。

登录时由消费者更新业务数据、节点和操作状态，再写入 `model.session`。匿名时隐藏受保护内容并显示可用的登录操作。工作区账户使用 `work.account.profile`、`work.account.password` 和 `work.account.operations`。消费者可用 `password-required` 进入强制改密流程，成功后由消费者更新会话状态。

登出由消费者注销后端会话、清空身份/权限、输入、记录、条件、分页、选择、消息和作用域缓存，并使迟到回写失效；UI 清理自己的 busy/反馈并返回认证。直接裁剪对象时，本次宿主保留完整静态结构，仅裁剪呈现；消费者清除旧会话业务数据。再次登录或增权须恢复新获权内容，根对象引用不变；清理不删除后端业务记录或历史审计/恢复证据。

工作台至少有一块可读区块且存在 load 时提供「刷新」。四块随权限分别裁剪。桌面重要信息在上方横跨，下方单据、报表和资料三等宽列，手机依次纵排。

## 引用与格式

业务方从 `@zerp/ui/model` 导入构造器，完整模型以 `new BusinessModel(...)` 构造。业务栏目、分类、领域、独立集合、工作台分别使用 `Category`、`DomainSection`、`DomainGroup`、`ListCollection`、`Workbench`。对象和局部节点使用 `ObjectNode`、`VOU`、`RecordsNode`、`InteractionNode` 和 `OutputNode`。字段构造器决定 UI 行为，源码可用 `instanceof` 按构造器识别字段。

| 用途 | 构造器 |
| --- | --- |
| 文本和只读展示 | `TextField`、`LongTextField`、`LabelField` |
| 数字和布尔 | `IntegerField`、`DecimalField`、`MoneyField`、`BooleanField` |
| 日期和时间 | `DateField`、`DateTimeField` |
| 密码、密钥和文件 | `PasswordField`、`SecretField`、`AttachmentsField` |
| 引用与跳转 | `SelectField`、`ReferenceField`、`TreeReferenceField`、`TableReferenceField`、`CascadeReferenceField`、`RecordLinkField`、`CollectionLinkField` |

候选项、格式、回调、打印模板和目标引用仍是普通业务数据。复制业务节点时把复制的值传给原节点对应的构造器，保留其类别及 UI 行为。节点声明由构造器确定类别，初始化参数无需提供 `kind`。

| 字段 | 组件行为 |
| --- | --- |
| `LabelField` | 使用 `new LabelField({ key, label, value })` 声明纯文本展示字段，适用于对象、所属明细、列表和打印 |
| `SelectField` | 固定选项下拉，直接使用 `options` |
| `ReferenceField` | 平面搜索下拉 |
| `TreeReferenceField` | 展开树节点的搜索下拉 |
| `TableReferenceField` | 多列搜索下拉，按 `columns` 顺序显示候选。列键 `id` 和 `name` 对应候选编号和名称，其余列从候选的 `cells` 读取 |
| `CascadeReferenceField` | 按 `options` 树逐级选取，选到可选叶节点后写入从根到叶的路径，清空写入空数组 |
| `RecordLinkField` | 使用带 `record` 的 `CollectionTarget` 打开记录窗口，记录身份必须与字段选值 ID 一致 |
| `CollectionLinkField` | 使用集合 `CollectionTarget` 进入集合页面 |

`LabelField` 从 `@zerp/ui/model` 直接导入。传入字段键、标题和用于展示的字符串，按需提供 `readable: false`。构造后的字段始终只读。它和其他节点一样可放入响应式模型，消费者更新 `value` 后界面随之更新。展示值不参与窗口未保存变更的比较。

引用选值及候选的业务名称通过 `name` 提供。表单、列表和打印优先显示名称，缺少名称时使用 `id`。候选缺失时保留历史选值，`selectable: false` 的条目不能作为新选值。打开入口只读，目标失效或没有资格时回显原值。

缓存型候选直接提供 `options`。完整目录的请求型候选同时提供 `options` 和 `load`，按会话、字段与 `scopeKey` 复用读取，前端搜索和分页。平面和多列引用也可声明服务端 `search({keyword, page, pageSize})`，返回 `{options, total}`。服务端检索与完整目录互斥。首次展开请求第一页，关键字变更回到第一页，禁用、关停或切换作用域后隔离迟到结果。候选权限和业务上下文由消费者处理。目录作用域见 [#165](https://github.com/hansonyu183/zerp-ui/issues/165)。

`MoneyField` 使用精确十进制字符串，`currency` 省略时采用 `CNY`。人民币不显示币种符号，其他币种显示对应符号。编辑只更新金额字符串，格式只影响展示。

`DecimalField` 和 `MoneyField` 可声明 `valueScale`，取 10 的整数次幂，缺省为 `1`。呈现时先按十进制精确计算 `value × valueScale`，再应用展示格式。编辑使用未经展示舍入的缩放值，输入有效十进制值时精确除以 `valueScale` 并写回模型。空字符串仍表示未填。缩放因子不为 `1` 时，单独的符号或小数点仅在当前编辑中保留。因子为 `1` 或省略时，输入原样写回，消费者处理中间值。缩放不限制原值的小数位。例如 `valueScale: 0.01` 时模型值 `"1234"` 显示为 `12.34`，输入 `12.345` 回写 `"1234.5"`。

固定小数位也用于金额输入框未聚焦时的显示，聚焦时恢复未舍入的缩放值。其他格式选项只作用于只读展示、列表和打印，修改显示格式不会写回业务值。查询起始字段的 `periodEndKey` 引用同组结束日期的键，`periodLabel` 可指定该组标题，省略时显示「期间」。可编辑的 `DateField` 统一以 `YYYYMMDD` 显示。日期选择器根据 `navigator.language` 显示简体中文（`zh` 或 `zh-*`）或英文（其他语言），并响应 `languagechange`。各处日期选择写入无时区的 `YYYY-MM-DD`。`DateTimeField` 使用浏览器的本地日期时间输入控件，编辑后写入带 UTC 时区的 ISO 8601，未编辑时保留原值。未填用空字符串。列表、打印及采用通用格式的只读视图在省略 `format` 时使用本地语言，日期显示年月日，日期时间增加时分秒。显式提供的年月日或时分秒选项决定显示分量。日期按无时区日历值格式化。日期时间的 `timeZone` 缺省采用本机时区，`hour12` 缺省遵循语言。decimal 缺省保留原精度、不分组、不附加单位；显式 maximumFractionDigits 可对展示按十进制四舍五入，不能经 Number 损失精度；显式最大小数位关系不合法时反馈格式错误，不修改 value。

## 打印 JSON

`itemPrintTemple` 为满足资格的记录行及记录窗口提供单条打印入口。列表打印通过记录窗口打开，记录须声明 `businessType`。单条打印只使用当前读取到且 `printable` 为 true 的正式记录，排除 `draft`。`printTemple` 为满足资格的当前页提供集合打印入口，只使用 `items`。缺少模板、没有可打印记录或资格不满足时，入口隐藏。符合资格且相关操作正在处理时，入口禁用。模板采用可序列化的有限 JSON。[UI-PRINT-01 的 XLSX 设计输入](../ui-preferences.md#打印)尚未实现。

`ObjectNode.printable` 是消费者对正式对象及所属明细当前值的权威确认。新增、未确认的模型值、提交中和未知结果应为 `false`，经有效读取、保存或核实后的权威值才可置为 `true`。窗口编辑直接更新模型值，消费者监听变更并更新 `printable`。打印读取正式记录及当前页既有结果。当前页中任一获权记录不可打印时，整页入口不可用。预览及系统打印调用前再次重检，具体业务原因由消费者通过 `messages` 提供。

纸张、页边距、区域坐标和尺寸单位为毫米，字号为 pt。页眉/页脚每页重复，正文在其剩余高度内按 band 顺序布局。record band 相对当前单条记录绑定字段；records band 的空路径只在集合模板中表示 items，非空路径在单条模板中逐级查找对象 members 的 key，最终指向 RecordsNode。列路径相对每行记录。页眉/页脚字段只在单条模板中绑定当前记录；集合模板的页眉/页脚使用固定内容。

字段按节点格式输出，布尔值输出“是/否”，空值输出空文本。对象、明细、附件、密码或 `secret` 不能作为普通 `field` 打印。没有读取权限的内容不得进入打印结果。行高、固定区块、页码和分页规则见[模板布局与分页](../printing/contract.md#measured-json-voucher-templates-179)。

字段路径、尺寸、颜色、字体或位图无效时阻止打印并反馈，不跳过错误或显示原始对象。图片仅允许内嵌 PNG/JPEG/WebP/GIF；颜色和字体沿现有有限打印能力，颜色为六位十六进制。UI 负责绑定、分页、预览及用户明确点击后的原生打印调用；打开/关闭对话框不证明实体打印成功，也不自动更改业务打印次数。库解释模板并生成有限文档。关闭预览、修改数据或切换会话会使旧排版失效。正式发行及真实产品接入分别验收。

## 有限业务能力

对象只区分 standard/voucher。既有资料审批、流程、处理、批次、报表及输出通过固定的 document/workflow/processing/batch/report/output 能力表达，各自 operations 的键由类型封闭。它们不改变对象成员结构，不构成另一个宿主或任意命令配置。

`OutputNode` 接收已经生成的有限文档，并提供显式实体结果确认，详见[打印契约](../printing/contract.md)。`InteractionNode` 提供有限问题、目录和网格。`ListCollection.report` 接收消费者提供的合计、呈现结构及带目标的单元格。集合列 `link: "record"` 将本行编辑或查看移到列值，`link: "openVoucher"` 将同名操作移到列值。仅可用操作和非空列值生成链接，已有报表目标优先。单元格 `kind: "rowDetail"` 指定本行的明细链接，桌面双击普通数据格时优先激活本行唯一可用的指定链接。没有指定链接时激活本行唯一的记录或原单链接，否则尝试本行获准的 `openVoucher` 操作。关联和报表下钻的权限边界见[工作台与记录目标链接](#工作台与记录目标链接)，各业务族的能力对应见[迁移清单](static-migration.md)。

## 验收边界

通过唯一公开 App/model 入口、同一候选 tgz 的物理独立安装、合成模型及模拟回调验证。仅对新精确格式与模板算法补必要的纯函数检查；不导出私有 VM。UI 条款逐项核对，实际命令与退出码、确切源码 SHA、tgz 摘要及缺口回写 GitHub #159 及实施票。

合成消费者仅用于库的公开行为验收，使用合成数据和浏览器打印。正式发行原包见[固定版本安装](../../README.md#固定版本安装)。真实产品接入、API/E2E 及部署结果以消费者对应工单的验收记录为准。

## 脚本菜单与树动作

`menu` 和 `tree` 项可以关联真实独立集合，或提供 `InteractionAction`。自 0.49.0 的节点资格修订起，动作要求所属 `InteractionNode` 在当前会话可读可写，并且条目与操作均未禁用。UI 防止重复执行，条目或操作替换、节点移除及会话或模型切换后隔离迟到失败反馈。业务回调在实际回写前验证有效性。`related` 使用 `CollectionTarget`，`download` 使用集合导出或独立文件下载。能力来源见 [#164](https://github.com/hansonyu183/zerp-ui/issues/164)。

## 独立脚本文件下载

`download` 的目标可为执行集合导出的 `CollectionTarget`，或调用独立文件回调的 `InteractionDownload`。独立文件下载要求所属节点可读、条目与操作可用，因此也可出现在只读详情中。UI 在调用前重检资格并防止执行中重复调用。文件内容和下载端口由消费者负责。下载目标用于 `download`，`menu` 和 `tree` 的写入动作使用 `InteractionAction`。能力来源见 [#167](https://github.com/hansonyu183/zerp-ui/issues/167)。

## 工作台与记录目标链接

集合目标保留真实页面链接和原生修饰键行为。带记录的目标只打开该记录的窗口，工作台和其他页面保持原路由。此规则修订了 #173 的详情 URL 约定。

Workbench.targets 是从快捷行到 CollectionTarget 的可选 ReadonlyMap，manageReports 提供“管理常用报表”入口。目标只保存已有业务节点引用；外页记录经当前公开有限目标关系归属到其独立集合，定义目标时不预取，也不把记录加入当前页。实际打开记录窗口时更新目标集合的 `selected`。实际成员归属优先，已属于另一个根的记录目标拒绝；权限仍沿当前 owner/集合/记录授权。移除目标边、撤权或切换身份后旧链接失效。无可打开目标的可读行只呈现摘要。

按钮、密度、主题和领域 Tab 的呈现要求见 [UI 规范](../ui-preferences.md)。

## 已发布脚本执行

`@zerp/ui/model` 的 `runPublishedScript` 接收消费者已授权取得的单个 JavaScript 模块正文、输入、取消信号和 API 调用回调。TypeScript 与多模块源码由发布端编译打包为单个模块。模块默认导出函数，接收 `{ input, api }` 并返回可结构化克隆的结果。脚本通过 `api(method, path, input)` 请求消费者调用服务。消费者负责服务端授权、会话、凭据和写入结果核对。

调用签名为 `runPublishedScript(run: PublishedScriptRun): Promise<unknown>`，参数类型也从 `@zerp/ui/model` 导出。传入 `source`、`input`、`signal` 和异步回调 `call(method, path, input, signal)`。脚本输入及 API 往返数据须可结构化克隆。运行前已取消时不会创建 Worker。运行结束或取消时，库中止传给 `call` 的信号、终止 Worker 并释放模块 URL。消费者负责响应取消信号，已发出的业务请求仍须核实结果。

模块在独立 Worker 中运行。部署页面的内容安全策略需要允许该同源 Worker 及 Worker 加载发布正文的 Blob 模块。发布程序来自受信源码。退出或切换会话时，消费者取消运行并丢弃迟到的业务结果。

### 期间与资金划转

筛选起始日期的 `periodEndKey` 指向同一对象的结束日期键。两者都可读写时组合为期间，仍分别读写原日期值。资金划转表头可在节点上声明 `transferRole`，按顺序提供转出及转入账户（source、destination）、科目（outSubject、inSubject）、金额和票号（principal、ticket）、费用组（fee、feeSubject、feePayer）及备注（note）。承担方使用单选引用的静态选项。
