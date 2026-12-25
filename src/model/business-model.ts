/** 唯一公开静态响应式模型；接口决定见 #152，迁移及有限能力补齐见 #159。 */
import { nodeType } from "./node-type";
import { nodeConstructor, type NodeInput } from "./node-constructor";
import type { PrintBox, PrintDocument, PrintTextStyle } from "./print";
import type { Interaction } from "./collaboration";
import type { ReportPresentation, ReportSummary } from "./report";

export type NavigationIcon =
  "home" | "catalog" | "settings" | "report" | "voucher" | "workflow";

/** 操作缺省、所属节点不可读或 disabled 为 true 时省略入口和调用。 */
export interface Operation<T = void> {
  disabled: boolean;
  /** 同步操作返回 void，异步操作返回代表完成的 Promise。消费者负责业务有效性及迟到回写。 */
  run(input: T): void | Promise<void>;
}

/** 身份、账套及本次登录批次；不能仅以账号相同判断请求仍有效。 */
export interface Owner {
  ledger: string;
  operator: string;
  generation: string;
}

/** key 在同一所属对象内稳定且唯一，不随显示文案或数组重排变化。 */
interface NodeBase {
  /** 资金划转表头的业务角色。 */
  transferRole?:
    | "source"
    | "destination"
    | "outSubject"
    | "inSubject"
    | "principal"
    | "ticket"
    | "fee"
    | "feeSubject"
    | "feePayer"
    | "note";
  key: string;
  label: string;
  /** false 排除节点及其所属内容的读取、呈现和操作。缺省可读。 */
  readable?: boolean;
  /** 节点及所属表单输入的只读状态。 */
  readOnly: boolean;
}

/** 日期格式只影响显示；省略时使用本地语言的年月日格式。 */
export interface DateFormat {
  locale?: string;
  year?: "numeric" | "2-digit";
  month?: "numeric" | "2-digit" | "long" | "short";
  day?: "numeric" | "2-digit";
}

/** 日期时间的显式显示时区；原值包含时区，不由显示格式改变业务时间。 */
export interface DateTimeFormat extends DateFormat {
  hour?: "numeric" | "2-digit";
  minute?: "numeric" | "2-digit";
  second?: "numeric" | "2-digit";
  hour12?: boolean;
  timeZone?: string;
}

/** 仅格式化展示，不通过 Number 转换损失十进制原值精度。 */
export interface DecimalFormat {
  locale?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  useGrouping?: boolean;
  /** 显示在格式化值后的业务单位，不写回 value。 */
  unit?: string;
}

/** 已选值自带历史显示名，不要求仍存在于当前候选目录。 */
export interface ReferenceValue {
  id: string;
  name: string;
}

export interface SelectOption extends ReferenceValue {
  /** false 时可回显，但用户不能新选中。 */
  selectable: boolean;
}

/** 每层都使用同样的候选语义；搜索保留命中项的祖先路径。 */
export interface TreeOption extends SelectOption {
  children: TreeOption[];
}

export interface ReferenceColumn {
  key: string;
  label: string;
}

export interface TableOption extends SelectOption {
  cells: Readonly<Record<string, string | number | null>>;
}

export interface ReferencePage<T extends SelectOption> {
  options: T[];
  total: number;
}

type ReferenceQuery<T extends SelectOption> = (input: {
  keyword: string;
  page: number;
  pageSize: number;
}) => Promise<ReferencePage<T>>;

type ReferenceSource<T extends SelectOption> =
  | { options: T[]; load?: Operation; search?: never }
  | { options?: never; load?: never; search: ReferenceQuery<T> };

type ReferenceSelection = NodeBase & {
  required: boolean;
} & (
    | { multiple: false; value: ReferenceValue | null }
    | { multiple: true; value: ReferenceValue[] }
  );

type ScopedReference = ReferenceSelection & {
  /** 候选目录业务依赖的作用域键；变化后清除旧目录。owner 由宿主隔离。 */
  scopeKey?: string;
};
export type ReferenceField = ScopedReference &
  ReferenceSource<SelectOption> & { readonly [nodeType]: "reference" };
export type TableReferenceField = ScopedReference &
  ReferenceSource<TableOption> & {
    readonly [nodeType]: "tableReference";
    columns: readonly ReferenceColumn[];
  };
export type TreeReferenceField = ScopedReference & {
  readonly [nodeType]: "treeReference";
  options: TreeOption[];
  load?: Operation;
  search?: never;
};

export type SelectField = ReferenceSelection & {
  readonly [nodeType]: "select";
  options: SelectOption[];
};

export interface CascadeReferenceField extends NodeBase {
  readonly [nodeType]: "cascadeReference";
  required: boolean;
  options: TreeOption[];
  /** 从根到叶，任一祖先变更后重新选择完整路径。 */
  value: ReferenceValue[];
}

interface LinkValue extends NodeBase {
  value: ReferenceValue | null;
}
export interface RecordLinkField extends LinkValue {
  readonly [nodeType]: "recordLink";
  target: (CollectionTarget & { record: ObjectNode }) | null;
}
export interface CollectionLinkField extends LinkValue {
  readonly [nodeType]: "collectionLink";
  target: (CollectionTarget & { record?: never }) | null;
}
export type LinkField = RecordLinkField | CollectionLinkField;

export interface DateField extends NodeBase {
  /** 筛选期间的结束日期字段键，与本字段同属一个对象。 */
  periodEndKey?: string;
  periodLabel?: string;
  readonly [nodeType]: "date";
  /** 空字符串表示未填；有值时采用 YYYY-MM-DD，不转换时区。 */
  value: string;
  required: boolean;
  format?: DateFormat;
}
export interface DateTimeField extends NodeBase {
  readonly [nodeType]: "datetime";
  /** 空字符串表示未填；有值时为包含时区的 ISO 8601 日期时间。 */
  value: string;
  required: boolean;
  format?: DateTimeFormat;
}
export interface DecimalField extends NodeBase {
  readonly [nodeType]: "decimal";
  /** 十进制字符串。未缩放时由消费者处理输入中间值。业务校验始终由消费者负责。 */
  value: string;
  required: boolean;
  /** 界面值除以模型值的比例，须为 10 的整数次幂，缺省 1。 */
  valueScale?: number;
  format?: DecimalFormat;
}
export interface MoneyField extends NodeBase {
  readonly [nodeType]: "money";
  value: string;
  required: boolean;
  /** 缺省 CNY。 */
  currency?: string;
  /** 界面值除以模型值的比例，须为 10 的整数次幂，缺省 1。 */
  valueScale?: number;
  format?: Omit<DecimalFormat, "unit">;
}
export interface IntegerField extends NodeBase {
  readonly [nodeType]: "integer";
  /** null 是未填，0 是有效值。 */
  value: number | null;
  required: boolean;
}

interface TextInput extends NodeBase {
  value: string;
  required: boolean;
}
/** Plain display text supplied and updated by the consumer. */
export interface LabelField extends NodeBase {
  readonly [nodeType]: "label";
  readOnly: true;
  value: string;
}
export interface TextField extends TextInput {
  picker?: "month";
  readonly [nodeType]: "text";
}
export interface LongTextField extends TextInput {
  readonly [nodeType]: "longText";
}
export interface PasswordField extends TextInput {
  readonly [nodeType]: "password";
}
export interface BooleanField extends NodeBase {
  readonly [nodeType]: "boolean";
  value: boolean;
}
export interface SecretField extends NodeBase {
  readonly [nodeType]: "secret";
  required: boolean;
  /** 区分保留原秘密、替换和清除，不将后端秘密明文放入模型。 */
  value:
    | { intent: "keep" }
    | { intent: "replace"; value: string }
    | { intent: "clear" };
}
export interface AttachmentsField extends NodeBase {
  readonly [nodeType]: "attachments";
  multiple: boolean;
  value: File[];
}

/** 字段类别决定 UI 交互，业务方提供候选、目标及响应式业务值。 */
export type FieldNode =
  | TextField
  | LongTextField
  | PasswordField
  | LabelField
  | DateField
  | DateTimeField
  | DecimalField
  | MoneyField
  | IntegerField
  | BooleanField
  | SecretField
  | AttachmentsField
  | ReferenceField
  | TreeReferenceField
  | TableReferenceField
  | SelectField
  | CascadeReferenceField
  | RecordLinkField
  | CollectionLinkField;

/** 对象操作的提交边界只覆盖该对象及其所属明细。 */
export interface ObjectOperations {
  /** 接收当前响应式业务对象，成功时由消费者写回确认值。 */
  update?: Operation<ObjectNode>;
  delete?: Operation;
  /** 查询权威结果，不重发原写入；关闭反馈不等于核实完成。 */
  reconcile?: Operation;
}

/** 单据固定操作全集；缺省表示当前对象不提供该动作。 */
export interface VoucherOperations {
  submit?: Operation;
  approve?: Operation;
  withdraw?: Operation;
  /** 撤销当前可回退的单据操作，结果由消费者写回模型。 */
  undo?: Operation;
  reverse?: Operation;
  calculate?: Operation;
  stageAttachments?: Operation;
  clone?: Operation;
  send?: Operation;
  unapprove?: Operation;
  complete?: Operation;
  uncomplete?: Operation;
  void?: Operation;
  unvoid?: Operation;
}

/** 固定业务能力保留各自操作词汇；不改变 standard/voucher 的对象种类。 */
export interface ObjectCapabilities {
  document?: {
    operations: Partial<
      Record<
        "submit" | "approve" | "enable" | "disable" | "stageAttachments",
        Operation
      >
    >;
  };
  workflow?: {
    operations: Partial<
      Record<
        | "start"
        | "advance"
        | "createChild"
        | "approveChild"
        | "rejectChild"
        | "retryChild"
        | "cancelChild"
        | "openVoucher"
        | "audit"
        | "cancel",
        Operation
      >
    >;
  };
  processing?: {
    operations: Partial<
      Record<
        | "process"
        | "publish"
        | "restore"
        | "validate"
        | "run"
        | "stop"
        | "import",
        Operation
      >
    >;
  };
  batch?: { operations: Partial<Record<"executeBatch" | "cancel", Operation>> };
  report?: { operations: Partial<Record<"calculate" | "export", Operation>> };
  output?: {
    operations: Partial<
      Record<
        "preview" | "print" | "confirmPrinted" | "confirmNotPrinted",
        Operation
      >
    >;
  };
}

interface ObjectBase extends NodeBase, ObjectCapabilities {
  readonly [nodeType]: "object";
  /** 可打开记录窗口的对象声明静态业务类型。 */
  businessType?: string;
  /** 打开或切入记录窗口时读取当前记录，完成前将结果写入原对象。 */
  load?: (id: string) => Promise<void>;
  /** 正式记录的稳定业务身份；分组、条件和未保存记录可为 null。 */
  identity: string | null;
  /** 当前值及所属明细已被权威确认可打印；输入、待保存或结果未知时由消费者置 false。 */
  printable: boolean;
  /** 数组顺序就是呈现顺序；嵌套对象表达分组，不另设 form 或 Tab 配置。 */
  members: Node[];
  /** 仅在单据直属的分组中使用。 */
  voucherRole?: "header" | "tail";
  /** 单据明细摘要行的补充文本；由消费者提供。 */
  voucherSummary?: readonly string[];
}

export interface VoucherChild {
  key: string;
  label: string;
  collection: ListCollection;
  /** 成功时将完整的新 VOU 写入目标集合的 draft。 */
  create: Operation<VOU>;
}

/** 由业务源码直接声明的响应式单据。 */
export interface VOU extends ObjectBase {
  family: "voucher";
  businessType: string;
  /** 如 AA、AB；UI 不按业务类型码决定表现。 */
  readonly type: string;
  readonly number: string;
  readonly status?: string;
  /** 表头、明细和表尾同属一个业务区块。 */
  readonly singleSection?: boolean;
  members: [
    ObjectBase & {
      family: "standard";
      voucherRole: "header";
      operations: ObjectOperations;
    },
    ...Node[],
  ];
  readonly totals?: {
    quantities?: readonly { unit: string; value: string }[];
    amount?: { value: string; currency?: string };
  };
  forwardAction?: "submit" | "send" | "approve";
  children?: readonly VoucherChild[];
  operations: ObjectOperations & VoucherOperations;
}

type StandardObject = ObjectBase & {
  family: "standard";
  operations: ObjectOperations;
};
export type ObjectNode = StandardObject | VOU;

/** 引用记录的直接成员 key；列名独立提供，空表也能显示标题。 */
export interface Column {
  group?: string;
  lines?: boolean;
  link?: "record" | "openVoucher";
  key: string;
  label: string;
}

/** 对象所属子明细，或工作台内容；不是独立业务集合。 */
export interface RecordsNode extends NodeBase {
  readonly [nodeType]: "records";
  /** 主明细挂在单据下，子明细挂在对应主行下。 */
  voucherRole?: "details" | "subdetails";
  /** 各行按同一静态定义构造独立节点，members 的顺序及标签决定明细呈现。 */
  items: ObjectNode[];
  selected: ObjectNode | null;
  /** 仅改变所属模型的本地明细；最终保存由父对象 update 完成。 */
  operations: {
    create?: Operation<RecordsNode>;
    remove?: Operation<RecordsNode>;
  };
}

/** Collection 不属于节点联合，不能作为 ObjectNode 的子明细。 */
/** 局部关联入口始终归属于独立集合；选中记录不成为全局导航目标。 */
export interface CollectionTarget {
  collection: ListCollection;
  record?: ObjectNode;
}

/** 复用有限文档输出；预览和打印不自动确认实体结果。 */
export interface OutputNode extends NodeBase {
  readonly [nodeType]: "output";
  value: PrintDocument | null;
  operations: Partial<
    Record<
      "print" | "confirmPrinted" | "confirmNotPrinted" | "reconcile",
      Operation
    >
  >;
}

/** 有限脚本问题与局部目录，无任意命令或组件/render 扩展点。 */
export interface InteractionAction {
  kind: "action";
  /** 仅在 menu/tree 选择时调用。所属节点须可读可写，条目和操作均须启用。 */
  operation: Operation;
}

/** 已产生业务文件的独立下载，不替换所属集合的导出操作。 */
export interface InteractionDownload {
  kind: "download";
  operation: Operation;
}

export interface InteractionNode extends NodeBase {
  readonly [nodeType]: "interactions";
  value: Record<string, string | boolean>;
  items: readonly Interaction<
    CollectionTarget,
    InteractionAction,
    InteractionDownload
  >[];
}

export type Node =
  FieldNode | ObjectNode | RecordsNode | OutputNode | InteractionNode;

/** 从当前记录依次按 members.key 查找；数组仅表达成员路径，不执行字符串表达式。 */
export type FieldPath = readonly [string, ...string[]];

/** 有限元素样式，不接受 CSS、脚本、表达式或远程资源。 */
export type PrintElement = PrintBox &
  (
    | ({ kind: "text"; text: string } & PrintTextStyle)
    | ({ kind: "field"; path: FieldPath } & PrintTextStyle)
    | ({ kind: "pageNumber" } & PrintTextStyle)
    | { kind: "image"; src: string; alt: string }
    | { kind: "line" | "rect" }
  );

/** JSON 模板，在 UI 绑定数据后生成现有打印器接收的有限文档。 */
export interface PrintTemplate {
  label: string;
  page: {
    width: number;
    height: number;
    rotation?: 0 | 90 | 180 | 270;
    margin: number;
  };
  /** 页眉页脚固定预留高度；每页重复，不占用正文分页空间。 */
  header: { height: number; items: PrintElement[] };
  footer: { height: number; items: PrintElement[] };
  body: (
    | {
        /** 单条记录区域；用于 itemPrintTemple，字段相对当前记录。 */
        kind: "record";
        height: number;
        items: PrintElement[];
      }
    | {
        kind: "records";
        /** [] 表示当前 Collection.items；非空路径指向当前记录的 RecordsNode。 */
        path: readonly string[];
        /** 最小表头高度（毫米）；跨页重复，按文字测量撑高。 */
        headerHeight: number;
        /** 最小行高（毫米）；文字自动换行撑高，不跨页拆行。 */
        rowHeight: number;
        columns: ({
          path: FieldPath;
          label: string;
          width: number;
        } & PrintTextStyle)[];
      }
  )[];
}

/** 独立查询和写入的业务集合；普通资料与 AA/AB 等单据共用。 */
export interface ListCollection {
  readonly [nodeType]: "collection";
  /** 在所属 BusinessModel.work.members 或 DomainGroup.members 中的稳定集合键。 */
  key: string;
  label: string;
  /** false 排除集合及其所属节点。缺省可读。 */
  readable?: boolean;
  columns: Column[];
  /** 查询条件与 query 操作分开；输入不自动触发后端查询。 */
  conditions: ObjectNode;
  items: ObjectNode[];
  selected: ObjectNode | null;
  /** 按地址打开分页之外的记录时，提供由静态定义构造的原业务对象。 */
  resolveRecord?: (id: string) => ObjectNode | undefined;
  /** 新增记录本身，由 create 回调直接构造其完整字段及回调。 */
  draft: ObjectNode | null;
  page: number;
  pageSize: number;
  total: number;
  load?: (request: { page: number; pageSize: number }) => Promise<void>;
  operations: {
    query?: Operation<{ page: number; pageSize: number }>;
    create?: Operation & {
      /** 按当前对象的业务值初始化独立草稿，沿用新增资格。 */
      copy?(source: ObjectNode): void | Promise<void>;
    };
    export?: Operation;
  };
  /** 自动产生单条记录打印入口；缺省不显示。拼写沿用用户确认的接口。 */
  itemPrintTemple?: PrintTemplate;
  /** 读取结果的有限呈现事实；数值及合计仍归消费者。 */
  report?: {
    summary?: ReportSummary<Record<string, string | number | boolean | null>>;
    presentation?: ReportPresentation<
      Record<string, string | number | boolean | null>,
      string
    >;
    cells?: readonly {
      row: ObjectNode;
      field: string;
      line?: number;
      kind: "record" | "detail" | "rowDetail" | "select";
      target: CollectionTarget;
      label: string;
      disabled: boolean;
    }[];
  };
  /** 自动打印当前页 items，不追加查询；缺省不显示。 */
  printTemple?: PrintTemplate;
}

/** 仅组织并列独立集合的领域入口；不是业务记录、权限或整体写入边界。 */
export interface DomainGroup {
  readonly [nodeType]: "domain";
  key: string;
  label: string;
  icon?: NavigationIcon;
  /** 停用等业务状态可收起侧栏入口；已授权链接仍可直达。 */
  hiddenFromNavigation?: boolean;
  /** 按数组顺序呈现，集合 key 在领域内唯一。 */
  members: ListCollection[];
}

/** 栏目内可折叠的业务分类，例如单据下的采购。 */
export interface DomainSection {
  readonly [nodeType]: "section";
  key: string;
  label: string;
  members: DomainGroup[];
}

/** 顶层业务栏目；成员顺序决定侧栏顺序。 */
export interface Category {
  readonly [nodeType]: "category";
  key: string;
  label: string;
  members: (DomainGroup | DomainSection)[];
}

/** 权限仍需同时满足节点业务限制；全体操作名封闭。 */
export type Session =
  | { state: "anonymous"; owner: null }
  | { state: "ready" | "password-required"; owner: Owner };

/** 首页集合，使用固定四块布局。 */
export interface Workbench {
  readonly [nodeType]: "workbench";
  key: string;
  label: string;
  readable?: boolean;
  load?: () => Promise<void>;
  /** 真实快捷记录的目标，只保存已有节点引用；不预取或改变目标集合当前页。 */
  targets?: ReadonlyMap<ObjectNode, CollectionTarget>;
  /** 常用报表的独立维护集合。 */
  manageReports?: { collection: ListCollection; record?: never };
  information: RecordsNode;
  vouchers: RecordsNode;
  reports: RecordsNode;
  masters: RecordsNode;
}

export type Collection = ListCollection | Workbench;

export interface Chat {
  readonly [nodeType]: "chat";
  instanceId: string | null;
  src: string;
  unread: number;
  status: "connecting" | "ready" | "unavailable";
  attach(instanceId: string, frame: Window): void;
  detach(instanceId: string): void;
  retry(instanceId: string): void;
}

/** 登录前整体传入；登录、退出、再次登录保持同一响应式根对象。 */
export interface BusinessModel {
  readonly [nodeType]: "application";
  label: string;
  brand: {
    productName: string;
    companyName: string;
    /** 可选主题品牌主色与辅色，省略时使用预设颜色。 */
    primary?: string;
    secondary?: string;
  };
  /** 省略时默认 MD3 浅色；选择持久化由消费者负责。 */
  theme?: {
    value: { preset: "md1" | "md2" | "md3"; mode: "light" | "dark" };
    change(value: {
      preset: "md1" | "md2" | "md3";
      mode: "light" | "dark";
    }): void;
  };
  authentication: {
    form: ObjectNode;
    operations: { signIn: Operation };
  };
  session: Session;
  work: {
    /** 栏目和领域生成侧栏；直属集合可直接定位，不生成菜单项。 */
    members: (Category | DomainGroup | ListCollection)[];
    workbench?: Workbench;
    chat?: Chat;
    account: {
      label: string;
      profile: ObjectNode;
      password: ObjectNode;
      operations: { changePassword: Operation; signOut: Operation };
    };
  };
  /** 统一反馈；登出清理，关闭消息不代表业务结果已核实。 */
  messages: {
    id: string;
    level: "info" | "success" | "warning" | "error";
    text: string;
    /** Require acknowledgment before continuing to interact with the UI. */
    blocking?: true;
    /** 反馈定位不产生新的全局导航目标。 */
    target: ListCollection | Node | null;
  }[];
}

export const LabelField = nodeConstructor<LabelField, "readOnly">("label", {
  readOnly: true,
});
export const TextField = nodeConstructor<TextField>("text");
export const LongTextField = nodeConstructor<LongTextField>("longText");
export const PasswordField = nodeConstructor<PasswordField>("password");
export const BooleanField = nodeConstructor<BooleanField>("boolean");
export const SecretField = nodeConstructor<SecretField>("secret");
export const AttachmentsField =
  nodeConstructor<AttachmentsField>("attachments");
export const DateField = nodeConstructor<DateField>("date");
export const DateTimeField = nodeConstructor<DateTimeField>("datetime");
export const DecimalField = nodeConstructor<DecimalField>("decimal");
export const MoneyField = nodeConstructor<MoneyField>("money");
export const IntegerField = nodeConstructor<IntegerField>("integer");
export const ReferenceField = nodeConstructor<ReferenceField>("reference");
export const TreeReferenceField =
  nodeConstructor<TreeReferenceField>("treeReference");
export const TableReferenceField =
  nodeConstructor<TableReferenceField>("tableReference");
export const SelectField = nodeConstructor<SelectField>("select");
export const CascadeReferenceField =
  nodeConstructor<CascadeReferenceField>("cascadeReference");
export const RecordLinkField = nodeConstructor<RecordLinkField>("recordLink");
export const CollectionLinkField =
  nodeConstructor<CollectionLinkField>("collectionLink");
export const RecordsNode = nodeConstructor<RecordsNode>("records");
export const OutputNode = nodeConstructor<OutputNode>("output");
export const InteractionNode = nodeConstructor<InteractionNode>("interactions");
export const ListCollection = nodeConstructor<ListCollection>("collection");
export const Workbench = nodeConstructor<Workbench>("workbench");
export const DomainGroup = nodeConstructor<DomainGroup>("domain");
export const DomainSection = nodeConstructor<DomainSection>("section");
export const Category = nodeConstructor<Category>("category");
export const Chat = nodeConstructor<Chat>("chat");
export const BusinessModel = nodeConstructor<BusinessModel>("application");
export const ObjectNode = nodeConstructor<StandardObject, "family">("object", {
  family: "standard",
}) as {
  new (
    input: NodeInput<StandardObject, "family"> & { voucherRole: "header" },
  ): StandardObject & { voucherRole: "header" };
  new (input: NodeInput<StandardObject, "family">): StandardObject;
};
export const VOU = nodeConstructor<VOU, "family">("object", {
  family: "voucher",
});
