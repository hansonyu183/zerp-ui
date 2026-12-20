/**
 * 2026-11-16 合成静态类型示例，仅参加编译；可运行消费者另见 examples/model。
 * 业务回调仅声明，不访问 API。所有集合、字段和回调均在源码中直接定义。
 */
import {
  BusinessModel,
  Chat,
  Category,
  DateField,
  DateTimeField,
  DecimalField,
  DomainGroup,
  DomainSection,
  ListCollection,
  ObjectNode,
  PasswordField,
  type PrintTemplate,
  RecordsNode,
  ReferenceField,
  TextField,
  TreeReferenceField,
  VOU,
  Workbench,
} from "@zerp/ui/model";
import { reactive } from "vue";

// 消费者实现这些回调；模型构造不调用回调、不读取服务端 schema。
declare const chatAdapter: Pick<Chat, "attach" | "detach" | "retry">;
declare function signIn(): Promise<void>;
declare function signOut(): Promise<void>;
declare function changePassword(): Promise<void>;
declare function queryAccountSettings(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function queryContacts(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function queryCategories(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function queryCustomerGroups(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function queryAttributeDefinitions(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function queryRelatedDictionaries(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function queryCustomers(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function createCustomer(): Promise<void>;
declare function saveCustomer(edited: ObjectNode): Promise<void>;
declare function loadGroups(): Promise<void>;
declare function queryAA(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function createAA(): Promise<void>;
declare function saveAA(edited: ObjectNode): Promise<void>;
declare function submitAA(): Promise<void>;
declare function queryAB(request: {
  page: number;
  pageSize: number;
}): Promise<void>;
declare function createAB(): Promise<void>;
declare function saveAB(edited: ObjectNode): Promise<void>;
declare function approveAB(): Promise<void>;
declare function addLine(): Promise<void>;
declare function removeLine(): Promise<void>;
declare function loadWorkbench(): Promise<void>;
declare function loadAA(id: string): Promise<void>;

/** 新记录结构示例，不是 element，也不在登录前安装为业务数据。 */
export const customerDraft = reactive(
  new ObjectNode({
    businessType: "customer",

    printable: false,

    key: "customer-draft",
    label: "客户",
    identity: null,
    readOnly: false,
    members: [
      new TextField({
        key: "name",
        label: "名称",
        value: "",
        required: true,
        readOnly: false,
      }),
      // null 隐藏整个详情/编辑字段，仍能通过 key 用于列和打印。
      new TextField({
        key: "internalCode",
        label: "内部编码",
        value: "",
        required: false,
        readOnly: true,
      }),
      new ReferenceField({
        key: "category",
        label: "分类",
        required: false,
        readOnly: false,
        multiple: false,
        value: null,
        options: [
          { id: "standard", name: "普通", selectable: true },
          { id: "retired", name: "停用", selectable: false },
        ],
      }),
      new TreeReferenceField({
        key: "groups",
        label: "分组",
        required: false,
        readOnly: false,
        multiple: true,
        value: [],
        options: [],
        load: { disabled: false, run: loadGroups },
      }),
      new ObjectNode({
        printable: false,

        key: "settlement",
        label: "结算",
        identity: null,
        readOnly: false,
        members: [
          new DecimalField({
            key: "credit",
            label: "额度",
            value: "",
            required: false,
            readOnly: false,
            format: { minimumFractionDigits: 2, useGrouping: true, unit: "元" },
          }),
          new DateField({
            key: "effectiveDate",
            label: "生效日期",
            value: "",
            required: false,
            readOnly: false,
            format: { year: "numeric", month: "2-digit", day: "2-digit" },
          }),
          new DateTimeField({
            key: "updatedAt",
            label: "更新时间",
            value: "",
            required: false,
            readOnly: true,
            format: { timeZone: "Asia/Shanghai", hour12: false },
          }),
        ],
        // 所属分组没有独立保存按钮，随客户保存。
        operations: {},
      }),
    ],
    operations: { update: { disabled: false, run: saveCustomer } },
  }) satisfies ObjectNode,
);

/** AA 以静态 VOU 类型声明单据。 */
export const aaDraft = reactive(
  new VOU({
    printable: false,

    businessType: "voucher.AA",
    type: "AA",
    number: "",
    key: "aa-draft",
    label: "采购订单",
    identity: null,
    readOnly: false,
    members: [
      new ObjectNode({
        key: "header",
        label: "表头",
        voucherRole: "header",
        identity: null,
        readOnly: false,
        printable: false,
        members: [],
        operations: {},
      }),
      new TextField({
        key: "number",
        label: "单号",
        value: "",
        required: false,
        readOnly: true,
      }),
      new DateField({
        key: "date",
        label: "日期",
        value: "",
        required: true,
        readOnly: false,
        format: { year: "numeric", month: "2-digit", day: "2-digit" },
      }),
      new RecordsNode({
        voucherRole: "details",
        key: "lines",
        label: "明细",
        readOnly: false,
        items: [],
        selected: null,
        // 本地增删行，不独立查询/提交；随 AA 的 update 一起保存。
        operations: {
          create: { disabled: false, run: addLine },
          remove: { disabled: true, run: removeLine },
        },
      }),
    ],
    operations: {
      update: { disabled: false, run: saveAA },
      submit: { disabled: true, run: submitAA },
    },
  }) satisfies VOU,
);

/** addLine 创建的子明细结构；不同新行要建立不同节点，不能共享本对象。 */
export const aaLine = reactive(
  new ObjectNode({
    printable: false,

    key: "aa-line-local-1",
    label: "明细行",
    identity: null,
    readOnly: false,
    members: [
      new ReferenceField({
        key: "product",
        label: "产品",
        required: true,
        readOnly: false,
        multiple: false,
        value: null,
        options: [],
      }),
      new DecimalField({
        key: "quantity",
        label: "数量",
        value: "",
        required: true,
        readOnly: false,
        format: { maximumFractionDigits: 3 },
      }),
    ],
    operations: {},
  }) satisfies ObjectNode,
);

/** AB 底层相同，但字段、业务回调及当前可用动作不同。 */
export const abDraft = reactive(
  new VOU({
    printable: false,

    businessType: "voucher.AB",
    type: "AB",
    number: "",
    key: "ab-draft",
    label: "采购收货",
    identity: null,
    readOnly: false,
    members: [
      new ObjectNode({
        key: "header",
        label: "表头",
        voucherRole: "header",
        identity: null,
        readOnly: false,
        printable: false,
        members: [],
        operations: {},
      }),
      new TextField({
        key: "number",
        label: "单号",
        value: "",
        required: false,
        readOnly: true,
      }),
      new TreeReferenceField({
        key: "warehouse",
        label: "仓库",
        required: true,
        readOnly: false,
        multiple: false,
        value: null,
        options: [
          {
            id: "region",
            name: "区域",
            selectable: false,
            children: [
              {
                id: "warehouse",
                name: "合成仓库",
                selectable: true,
                children: [],
              },
            ],
          },
        ],
      }),
    ],
    operations: {
      update: { disabled: false, run: saveAB },
      approve: { disabled: true, run: approveAB },
    },
  }) satisfies VOU,
);

/** 单条客户模板：强类型 JSON，绑定成员 key；不包含回调或表达式。 */
const itemPrintTemple = {
  label: "客户",
  page: { width: 210, height: 297, margin: 10 },
  header: { height: 0, items: [] },
  footer: { height: 0, items: [] },
  body: [
    {
      kind: "record",
      height: 12,
      items: [
        {
          kind: "field",
          key: "name",
          path: ["name"],
          x: 0,
          y: 0,
          width: 90,
          height: 10,
        },
        {
          kind: "field",
          key: "code",
          path: ["internalCode"],
          x: 95,
          y: 0,
          width: 90,
          height: 10,
        },
      ],
    },
  ],
} satisfies PrintTemplate;

/** 集合模板：[] 仅指当前页 items，打印不自动读取其他页。 */
const printTemple = {
  label: "客户列表",
  page: { width: 210, height: 297, margin: 10 },
  header: { height: 0, items: [] },
  footer: { height: 0, items: [] },
  body: [
    {
      kind: "records",
      path: [],
      headerHeight: 8,
      rowHeight: 8,
      columns: [
        { path: ["name"], label: "名称", width: 100 },
        { path: ["internalCode"], label: "内部编码", width: 90 },
      ],
    },
  ],
} satisfies PrintTemplate;

const customers = reactive<ListCollection>(
  new ListCollection({
    key: "customers",
    label: "客户",
    columns: [
      { key: "name", label: "名称" },
      { key: "internalCode", label: "内部编码" },
    ],
    conditions: new ObjectNode({
      printable: false,

      key: "customer-conditions",
      label: "查询条件",
      identity: null,
      readOnly: false,
      members: [
        new TextField({
          key: "keyword",
          label: "关键词",
          value: "",
          required: false,
          readOnly: false,
        }),
      ],
      operations: {},
    }),
    // 登录前 items/draft 均为空；列名直接来自 columns，无需 element。
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryCustomers,
    operations: {
      create: { disabled: false, run: createCustomer },
    },
    itemPrintTemple,
    printTemple,
  }),
);

const aa = reactive<ListCollection>(
  new ListCollection({
    key: "AA",
    label: "AA 采购订单",
    columns: [
      { key: "number", label: "单号" },
      { key: "date", label: "日期" },
    ],
    conditions: new ObjectNode({
      printable: false,

      key: "aa-conditions",
      label: "查询条件",
      identity: null,
      readOnly: false,
      members: [],
      operations: {},
    }),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryAA,
    operations: {
      create: { disabled: false, run: createAA },
    },
  }),
);
const ab = reactive<ListCollection>(
  new ListCollection({
    key: "AB",
    label: "AB 采购收货",
    columns: [
      { key: "number", label: "单号" },
      { key: "warehouse", label: "仓库" },
    ],
    conditions: new ObjectNode({
      printable: false,

      key: "ab-conditions",
      label: "查询条件",
      identity: null,
      readOnly: false,
      members: [],
      operations: {},
    }),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryAB,
    operations: {
      create: { disabled: false, run: createAB },
    },
  }),
);

const workbench = reactive<Workbench>(
  new Workbench({
    key: "home",
    label: "工作台",
    load: loadWorkbench,
    information: new RecordsNode({
      key: "information",
      label: "重要信息",
      readOnly: true,
      items: [],
      selected: null,
      operations: {},
    }),
    vouchers: new RecordsNode({
      key: "vouchers",
      label: "单据",
      readOnly: true,
      items: [],
      selected: null,
      operations: {},
    }),
    reports: new RecordsNode({
      key: "reports",
      label: "报表",
      readOnly: true,
      items: [],
      selected: null,
      operations: {},
    }),
    masters: new RecordsNode({
      key: "masters",
      label: "资料",
      readOnly: true,
      items: [],
      selected: null,
      operations: {},
    }),
  }),
);

/** 工作台行只呈现快捷记录。 */
export const voucherShortcut = new ObjectNode({
  printable: false,

  key: "shortcut-aa",
  label: "采购订单",
  identity: "synthetic:shortcut:AA",
  readOnly: true,
  members: [
    new TextField({
      key: "text",
      label: "名称",
      value: "采购订单",
      required: false,
      readOnly: true,
    }),
  ],
  load: loadAA,
  operations: {},
}) satisfies ObjectNode;

/** 合成独立目录：每个集合有自己的查询回调、条件、分页和记录保存回调。 */
const accountSettings = reactive<ListCollection>(
  new ListCollection({
    key: "accountSettings",
    label: "账款设置",
    columns: [{ key: "name", label: "名称" }],
    conditions: new ObjectNode({
      key: "accountSettings-conditions",
      label: "查询条件",
      identity: null,
      printable: false,
      readOnly: false,
      members: [],
      operations: {},
    }),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryAccountSettings,
    operations: {},
  }),
);
const contacts = reactive<ListCollection>(
  new ListCollection({
    key: "contacts",
    label: "联系人",
    columns: [{ key: "name", label: "名称" }],
    conditions: new ObjectNode({
      key: "contacts-conditions",
      label: "查询条件",
      identity: null,
      printable: false,
      readOnly: false,
      members: [],
      operations: {},
    }),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryContacts,
    operations: {},
  }),
);
const categories = reactive<ListCollection>(
  new ListCollection({
    key: "categories",
    label: "分类",
    columns: [{ key: "name", label: "名称" }],
    conditions: new ObjectNode({
      key: "categories-conditions",
      label: "查询条件",
      identity: null,
      printable: false,
      readOnly: false,
      members: [],
      operations: {},
    }),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryCategories,
    operations: {},
  }),
);
const customerGroups = reactive<ListCollection>(
  new ListCollection({
    key: "customerGroups",
    label: "分组",
    columns: [{ key: "name", label: "名称" }],
    conditions: new ObjectNode({
      key: "customerGroups-conditions",
      label: "查询条件",
      identity: null,
      printable: false,
      readOnly: false,
      members: [],
      operations: {},
    }),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryCustomerGroups,
    operations: {},
  }),
);
const attributeDefinitions = reactive<ListCollection>(
  new ListCollection({
    key: "attributeDefinitions",
    label: "属性定义",
    columns: [{ key: "name", label: "名称" }],
    conditions: new ObjectNode({
      key: "attributeDefinitions-conditions",
      label: "查询条件",
      identity: null,
      printable: false,
      readOnly: false,
      members: [],
      operations: {},
    }),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryAttributeDefinitions,
    operations: {},
  }),
);
const relatedDictionaries = reactive<ListCollection>(
  new ListCollection({
    key: "relatedDictionaries",
    label: "相关字典",
    columns: [{ key: "name", label: "名称" }],
    conditions: new ObjectNode({
      key: "relatedDictionaries-conditions",
      label: "查询条件",
      identity: null,
      printable: false,
      readOnly: false,
      members: [],
      operations: {},
    }),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    load: queryRelatedDictionaries,
    operations: {},
  }),
);
/** 领域不是 ObjectNode，没有整体 query/update，也不授予集合权限。 */
export const customerDomain = reactive(
  new DomainGroup({
    key: "customerDomain",
    label: "客户",
    members: [
      customers,
      accountSettings,
      contacts,
      categories,
      customerGroups,
      attributeDefinitions,
      relatedDictionaries,
    ],
  }) satisfies DomainGroup,
);

/** 登录前整体传入，登录/登出/再次登录只更新同一响应式对象。 */
export const model: BusinessModel = reactive(
  new BusinessModel({
    label: "OIT 合成示例",
    brand: { productName: "OIT 示例", companyName: "" },
    theme: {
      value: { preset: "md3", mode: "light" },
      change(value) {
        model.theme!.value = value;
      },
    },
    authentication: {
      form: new ObjectNode({
        printable: false,

        key: "signin",
        label: "登录",
        identity: null,
        readOnly: false,
        members: [
          new ReferenceField({
            key: "ledger",
            label: "账套",
            required: true,
            readOnly: false,
            multiple: false,
            value: null,
            options: [{ id: "synthetic", name: "合成账套", selectable: true }],
          }),
          new TextField({
            key: "identifier",
            label: "账号",
            required: true,
            readOnly: false,
            value: "",
          }),
          new PasswordField({
            key: "password",
            label: "密码",
            required: true,
            readOnly: false,
            value: "",
          }),
        ],
        operations: {},
      }),
      operations: {
        signIn: { disabled: false, run: signIn },
      },
    },
    session: { state: "anonymous", owner: null },
    work: {
      chat: new Chat({
        ...chatAdapter,
        src: "https://chat.example.org/embed",
        instanceId: null,
        status: "connecting",
        unread: 0,
      }),
      members: [
        new Category({
          key: "masters",
          label: "基础资料",
          members: [customerDomain],
        }),
        new Category({
          key: "vouchers",
          label: "单据",
          members: [
            new DomainSection({
              key: "A",
              label: "采购",
              members: [
                new DomainGroup({
                  key: "AA",
                  label: aa.label,
                  icon: "voucher",
                  members: [aa],
                }),
                new DomainGroup({
                  key: "AB",
                  label: ab.label,
                  icon: "voucher",
                  members: [ab],
                }),
              ],
            }),
          ],
        }),
      ],
      workbench,
      account: {
        label: "",
        profile: new ObjectNode({
          printable: false,

          key: "profile",
          label: "个人资料",
          identity: null,
          readOnly: true,
          members: [
            new TextField({
              key: "displayName",
              label: "姓名",
              value: "",
              required: false,
              readOnly: true,
            }),
          ],
          operations: {},
        }),
        password: new ObjectNode({
          printable: false,

          key: "password",
          label: "修改密码",
          identity: null,
          readOnly: false,
          members: [
            new PasswordField({
              key: "newPassword",
              label: "新密码",
              value: "",
              required: true,
              readOnly: false,
            }),
          ],
          operations: {},
        }),
        operations: {
          changePassword: { disabled: false, run: changePassword },
          signOut: { disabled: false, run: signOut },
        },
      },
    },
    messages: [],
  }) satisfies BusinessModel,
);

// signIn 检查请求有效性，更新节点和操作后再写入 model.session。
// create 回调为每次新增直接构造独立记录；上述 draft/line 仅展示源码结构，不复用为多条记录。
// signOut 撤销授权、清空输入/记录/缓存/消息并使迟到响应失效，根 model 不替换。
// UI 若直接裁剪对象，负责恢复其结构；消费者负责清空恢复节点中的旧会话业务数据。
