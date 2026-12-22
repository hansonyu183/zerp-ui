# ZERP UI

`@zerp/ui` 是独立发布的 Vue/Vuetify 业务界面库。唯一公开组件 `App` 接收一个完整的响应式 `BusinessModel`。固定普通属性、集合、对象、有序成员及有限操作共同组织界面，正式规格见 [#152](https://github.com/hansonyu183/zerp-ui/issues/152) 和 [#159](https://github.com/hansonyu183/zerp-ui/issues/159)。

## 固定版本安装

[ui-v0.55.5](https://github.com/hansonyu183/zerp-ui/releases/tag/ui-v0.55.5) 将单据「完成」和「取消完成」收进更多菜单，沿用[单号和账户链接](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/interfaces/README.md)的访问权限。下载 `zerp-ui-0.55.5.tgz` 和 `SHA256SUMS`，复验时另取 `evidence.json`。

```sh
shasum -a 256 -c SHA256SUMS && pnpm add ./zerp-ui-0.55.5.tgz
```

### 0.52.0 历史安装包

[ui-v0.52.0](https://github.com/hansonyu183/zerp-ui/releases/tag/ui-v0.52.0) 同时提供原包和两个修复包，包内版本号相同。按发行说明，手机摘要表格修复包已包含窗口修复。安装时下载同一行的安装包和校验文件，复验时另取该行的证据文件。

| 安装包                              | 校验文件                    | 复验证据                       |
| ----------------------------------- | --------------------------- | ------------------------------ |
| `zerp-ui-0.52.0-mobile-summary.tgz` | `SHA256SUMS-mobile-summary` | `mobile-summary-evidence.json` |
| `zerp-ui-0.52.0-window-fix.tgz`     | `SHA256SUMS-window-fix`     | `window-fix-evidence.json`     |
| `zerp-ui-0.52.0.tgz`                | `SHA256SUMS`                | `evidence.json`                |

例如，在消费者项目中安装手机摘要表格修复包。

```sh
shasum -a 256 -c SHA256SUMS-mobile-summary && pnpm add ./zerp-ui-0.52.0-mobile-summary.tgz
```

原包对应的接口与依赖见 [0.52.0 模型接口](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.52.0/docs/interfaces/README.md)、[版本迁移说明](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.52.0/docs/interfaces/static-migration.md)和[依赖版本](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.52.0/package.json)。

[主分支接口](https://github.com/hansonyu183/zerp-ui/blob/main/docs/interfaces/README.md)跟随源码更新。上述三个包均未提供 `valueScale` 和 `runPublishedScript`。

## 公开入口与迁移

自 0.52.0 起，业务节点通过构造器声明。单据使用 `VOU`，只读展示字段使用 `LabelField`，工作区窗口可通过底部状态栏恢复。迁移步骤见[静态模型迁移清单](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/interfaces/static-migration.md)。

```vue
<script setup lang="ts">
import { App } from "@zerp/ui";
import "@zerp/ui/style.css";
import { model } from "./consumer";
</script>
<template><App :model="model" /></template>
```

`@zerp/ui/model` 导出业务节点构造器和业务数据类型，原生 Node 可直接加载，无需 Vue、Vuetify 或 CSS。业务节点在源码中通过 `new` 构造。`App` 初始化 Vuetify。可用 `model.brand.primary` 和 `model.brand.secondary` 设置品牌色，并通过 `model.theme.value/change` 持久化主题。包根入口还导出默认主题值 `defaultThemeChoice`。完整静态对象在登录前构造；登录、退出、再次登录沿用同一根引用。

认证表单归 `authentication`，账户、工作台和业务成员归 `work`。`work.members` 包含业务栏目 `Category`、领域 `DomainGroup` 或直属 `ListCollection`。领域内的集合独立查询、授权和保存。普通对象通过 `new ObjectNode(...)` 构造，单据通过 `new VOU(...)` 构造并声明只读单据种类 `type`。`RecordsNode` 所属明细随父对象保存。字段、列和其他固定属性见[静态模型接口](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/interfaces/README.md)。

输入直接更新字段值；`Operation` 提供 `disabled` 和 `run(input)`。同步操作返回 `void`，异步操作返回代表完成的 `Promise<void>`，UI 自动管理忙碌状态。业务回调处理 API、冲突、请求有效性和未知结果恢复。记录窗口直接编辑原响应式对象，业务方可监听变更。窗口保留最近读取或保存确认的业务值快照，用于同类记录切换时判断未保存变更。旧公开结构没有兼容入口。仍有效的流程、处理、批次、报表与输出分别使用固定能力属性；不是任意命令、页面模板或组件映射。

消费者在模型上更新节点的 `readable`、表单的 `readOnly` 和操作的 `disabled`。UI 响应这些值更新呈现，后端负责实际鉴权。`session` 只携带状态和 `owner`。退出时消费者清空会话业务数据和缓存并使旧回写失效，库清理旧忙碌状态及反馈。

侧栏和 /app 下的集合页路由从业务模型的栏目、分类、领域和集合派生，由 UI 库管理。业务方可通过组件引用调用 `App.openUrl(url)`。集合地址切页，带 `id` 的记录地址只开窗。参数和返回值见[从地址打开页面或记录](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/interfaces/README.md#从地址打开页面或记录)。工作台是可选的首页集合，固定展示 `information/vouchers/reports/masters` 四块，桌面一横三竖、手机纵排。未配置工作台时，首页进入第一个可见领域的首个获权集合。已配置但不可读时，首页显示空态。集合首次成为当前可读目标时调用可选 `load`，成功后返回同一集合复用结果。记录每次打开窗口或切入同类窗口时执行已声明的 `load(id)`。

引用选择、服务端检索和关联打开的声明见[引用与格式](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/interfaces/README.md#引用与格式)。日期、日期时间与精确十进制 `format` 只改变显示，不回写值。集合 `itemPrintTemple/printTemple` 使用有限 JSON 自动生成单条/当前页打印入口，不预取其他页、不打印 draft；无权值和秘密不输出。预览和打开系统打印窗口不等于实体打印成功。

## 独立消费者与验证

[运行消费者](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/examples/model/README.md)直接定义合成业务模型，仅绑定 App。[类型示例](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/examples/model-contract/README.md)仅参加编译。

命令以 `package.json` 的 scripts 为准。发行验证及原包复验使用对应版本的 Node 和 pnpm，在发行源码检出目录执行 `pnpm install --frozen-lockfile`，安装 Playwright Chromium 及其系统依赖，并安装[打印契约列出的任一种中文字体](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/printing/contract.md)。CI 安装示例见 [.github/workflows/check.yml](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/.github/workflows/check.yml)。`check:release` 在干净源码提交上运行相关类型、模型、UI、lint 和格式检查，只 pack 一次，将同一 tgz 物理安装到全新消费者，核对声明、原生 Node、样式/字体、唯一宿主及公开行为；逐命令退出码和摘要记录于 `.scratch/release/<SHA>/evidence.json`。

PR 并行验证独立安装包和构建示例的模型、打印及记录窗口。合入 `main` 时，工作流从同仓候选提交的成功 PR 运行读取验收报告。实际验收的 Git 树与主线一致、包摘要匹配时，主线运行摘要链接到原 PR 工件，保留原 `sourceSHA`。缺少匹配证据时执行完整检查并上传新工件。

复验下载包时，按上表选择证据文件，检出其中 `sourceSHA` 对应的干净提交并准备上述依赖。将证据文件复制为 `.scratch/release/<源码SHA>/evidence.json`，再运行 `node scripts/check-release.mjs --tgz <下载包路径>`。脚本核对源码 SHA 和包摘要，复验同一份下载包，在该目录写入 `distribution-evidence.json`。

UI 规范与逐条部分覆盖边界分别见[规范](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/ui-preferences.md)和[验证覆盖](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/ui-preferences-coverage.md)。桌面、手机布局和工作台布局验收使用 `pnpm check:ui-preferences`。发行门禁在模型主场景检查代表性桌面、手机和工作台布局。附加 UI 场景跳过重复执行，只记录实际执行的检查。所有例子使用合成数据，真实 ZERP/OIT API/E2E、部署及产品接入各自验收。

## 脚本交互、导航与打印

脚本菜单和树项支持业务回调及集合关联，下载支持集合导出和独立文件。入口与资格见[脚本交互接口](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/interfaces/README.md#脚本菜单与树动作)。

引用字段可通过 `scopeKey` 表达候选目录业务依赖；变化会清除旧目录并按需重新读取，历史选值继续回显。消费者负责在 load 回写前核对依赖有效性，owner 隔离由宿主完成。

工作台 `targets` 使用原记录引用。集合目标生成页面链接；记录目标直接打开相应类型的窗口，保留当前页面、URL、筛选和分页。同种业务类型共用一个窗口，切换同类记录时，如有未保存变更，须确认是否继续。确认后离开的对象保留当前值，切回时由其读取回调写回。可用工作区底部状态栏的「窗口」图标恢复或关闭收起的记录窗口。

栏目和折叠分类使用有序成员数组。每个可见领域在侧栏只显示一条链接，打开首个获权集合，切换集合 Tab 保持领域高亮。直属集合可用于路由直达及业务关联。权限裁剪隐藏无权领域和空分类、空栏目。

### 单据打印

在 `ListCollection` 上提供有限 JSON `itemPrintTemple` / `printTemple`，即可通过公开 App 使用单条或当前页打印。明细 `rowHeight`、`headerHeight` 为最小高度；文字按真实浏览器字体自动换行撑高并分页。`kind: "pageNumber"` 输出“第 X / Y 页”，明细后的 `record` 区域可放置只出现一次的合计及签字栏。

合成 A4 送货单见示例导航“打印示例”，模板和数据定义见 `examples/model/print-demo.ts`。使用 `pnpm check:print` 定向验收独立安装及真实 PDF。完整边界见[打印契约](https://github.com/hansonyu183/zerp-ui/blob/ui-v0.55.5/docs/printing/contract.md)。

合成示例站的[部署与回退手册](https://github.com/hansonyu183/zerp-ui/blob/main/docs/demo-site.md)记录发行原包的复验和部署来源。

## 本机运行数据

本机 `.scratch` 物理目录为 `/Volumes/ESSD/AgentData/zerp-ui/scratch`，通过项目根符号链接使用。ESSD 未挂载时停止相关命令，不建立本机替代目录。宿主维护记录见 `/Users/hansonyu/workspace/Mac运维/tools/colima-storage/README.md`。
