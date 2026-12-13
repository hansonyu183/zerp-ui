import {
  BusinessModel,
  CascadeReferenceField,
  Category,
  CollectionLinkField,
  DateField,
  DateTimeField,
  DecimalField,
  DomainGroup,
  DomainSection,
  type FieldNode,
  InteractionNode,
  LabelField,
  ListCollection,
  LongTextField,
  MoneyField,
  ObjectNode,
  type Owner,
  PasswordField,
  type PrintTemplate,
  RecordLinkField,
  RecordsNode,
  ReferenceField,
  SecretField,
  SelectField,
  TableReferenceField,
  TextField,
  TreeReferenceField,
  VOU,
  Workbench,
} from "@zerp/ui/model";
import { reactive, ref } from "vue";
import { printDemo } from "./print-demo";
import {
  bindFamilyQueries,
  clearFamilyInputs,
  familyCollections,
  reports,
} from "./families";

export const trace = (name: string) => console.log(`synthetic-call:${name}`);
const operation = (run: () => Promise<void>) => ({
  disabled: false,
  run,
});
const text = (
  key: string,
  label: string,
  value = "",
  readOnly = false,
): TextField =>
  reactive(
    new TextField({
      key,
      label,
      value,
      required: false,
      readOnly,
    }),
  );
const object = (
  key: string,
  label: string,
  members: ObjectNode["members"],
): Extract<ObjectNode, { family: "standard" }> =>
  reactive(
    new ObjectNode({
      businessType: key,
      printable: false,

      key,
      label,
      identity: null,
      readOnly: false,
      members,
      operations: {},
    }),
  );
const loginLedger: FieldNode = reactive(
  new ReferenceField({
    key: "ledger",
    label: "账套",
    value: null,
    multiple: false,
    readOnly: false,
    required: true,
    options: [{ id: "synthetic", name: "合成账套", selectable: true }],
  }),
);
const loginName = text("username", "登录名");
const loginPassword: FieldNode = reactive(
  new PasswordField({
    key: "password",
    label: "登录密码",
    value: "",
    required: true,
    readOnly: false,
  }),
);
const filter = text("keyword", "关键词");
const name = text("name", "客户名称", "合成客户甲");
const credit: FieldNode = reactive(
  new DecimalField({
    key: "credit",
    label: "额度",
    value: "12345678901234567890.125",
    required: false,
    readOnly: false,
    format: { maximumFractionDigits: 2, useGrouping: true, locale: "en-US" },
  }),
);
const category: ReferenceField = reactive(
  new ReferenceField({
    key: "category",
    label: "客户分类",
    get scopeKey() {
      return name.value;
    },
    required: false,
    readOnly: false,
    multiple: false,
    value: { id: "retired", name: "历史分类" },
    options: [],
    load: operation(async () => {
      trace("catalog.load");
      category.options = Array.from({ length: 45 }, (_, i) => ({
        id: String(i + 1),
        name: `分类${i + 1}`,
        selectable: true,
      }));
    }),
  }),
);
const groups: TreeReferenceField = reactive(
  new TreeReferenceField({
    key: "groups",
    label: "客户分组",
    required: false,
    readOnly: false,
    multiple: true,
    value: [],
    options: [
      {
        id: "root",
        name: "全部分组",
        selectable: false,
        children: [
          { id: "north", name: "华北", selectable: true, children: [] },
          { id: "south", name: "华南", selectable: true, children: [] },
        ],
      },
    ],
  }),
);
// A finite synthetic failure/retry case exercised through the installed public UI.
function feedbackReference(key: string, label: string): ReferenceField {
  let failedScope: string | undefined;
  const field: ReferenceField = reactive(
    new ReferenceField({
      key,
      label,
      scopeKey: "0",
      readOnly: false,
      required: false,
      multiple: false,
      value: null,
      options: [],
      load: operation(async () => {
        const owner = JSON.stringify(model.session.owner);
        const scope = field.scopeKey;
        await Promise.resolve();
        if (
          model.session.state !== "ready" ||
          JSON.stringify(model.session.owner) !== owner ||
          field.scopeKey !== scope
        )
          return;
        if (failedScope !== scope) {
          failedScope = scope;
          throw Error(
            "目录读取失败：" +
              "合成目录暂不可用，请重试以重新读取候选；这是一条用于检验有限滚动区域的合成长消息。\n".repeat(
                50,
              ),
          );
        }
        field.options = [
          { id: "ready", name: "重试后的候选", selectable: true },
        ];
      }),
    }),
  );
  return field;
}
function contactLine(key: string, name = "") {
  return object(key, "联系人", [
    text("contact", "联系人姓名", name),
    feedbackReference("feedback-role", "明细引用"),
  ]);
}
let nextContact = 1;
const lines: RecordsNode = reactive(
  new RecordsNode({
    key: "contacts",
    label: "联系人",
    readOnly: false,
    items: [contactLine("contact-1", "合成联系人")],
    selected: null,
    operations: {},
  }),
);
lines.operations.create = {
  disabled: false,
  async run(records) {
    trace("contacts.create");
    records.items.push(contactLine(`contact-${++nextContact}`));
  },
};

lines.operations.remove = {
  disabled: false,
  async run(records) {
    trace("contacts.remove");
    if (records.selected)
      records.items.splice(records.items.indexOf(records.selected), 1);
    records.selected = null;
  },
};

const settlementAccount = text("account", "结算账户", "合成账户");
const feedbackForm = feedbackReference("feedback-reference", "表单引用");
function resetFeedbackForm() {
  feedbackForm.scopeKey = String(Number(feedbackForm.scopeKey) + 1);
  feedbackForm.options = [];
  feedbackForm.value = null;
}
const customer = object("customer", "客户", [
  text("code", "编号", "C1", true),
  name,
  credit,
  category,
  groups,
  feedbackForm,
  new TextField({
    ...text("internal", "内部值", "隐藏内部值"),
    readable: false,
  }),
  object("settlement", "结算", [settlementAccount]),
  lines,
]);
customer.identity = "C1";
// These facts stand in for the synthetic backend's authoritative record.
const currentCustomerFacts = () =>
  JSON.stringify({
    name: name.value,
    credit: credit.value,
    account: settlementAccount.value,
    category: category.value,
    groups: groups.value,
    contacts: lines.items.map((row) =>
      row.members.flatMap((member) =>
        member instanceof TextField && member.key === "contact"
          ? [member.value]
          : [],
      ),
    ),
  });
const savedCustomerFacts = ref(currentCustomerFacts());
Object.defineProperty(customer, "printable", {
  enumerable: true,
  get: () =>
    customer.identity !== null &&
    currentCustomerFacts() === savedCustomerFacts.value,
});
customer.load = async () => {
  trace("customer.get");
};
const viewerMode = ref(false);
customer.operations.update = {
  get disabled() {
    return viewerMode.value;
  },
  async run() {
    trace("customer.update");
    const value = name.value;
    if (value === "暂不可保存") {
      model.messages.push({
        id: "customer-save-unavailable",
        level: "error",
        target: customer,
        text: "当前无法保存。",
      });
      throw Error("当前无法保存。");
    }
    if (value === "需要核对客户名称") {
      model.messages.push({
        id: "customer-name-verification",
        level: "error",
        text: "请先核对客户名称。",
        target: customer,
      });
      throw Error("合成校验失败");
    }
    if (value === "需要确认提示") {
      model.messages.push({
        id: "customer-confirm-notice",
        level: "warning",
        text: "请确认已阅读客户资料提示。",
        target: customer,
        blocking: true,
      });
      throw Error("等待确认");
    }
    if (value === "失败") throw Error("合成保存失败，请修改名称后重试。");
    savedCustomerFacts.value = currentCustomerFacts();
    model.messages.push({
      id: String(Date.now()),
      level: "success",
      text: `已保存：${name.value}`,
      target: customer,
    });
  },
};
const itemTemplate: PrintTemplate = reactive({
  label: "客户打印",
  page: { width: 100, height: 100, margin: 5 },
  header: {
    height: 8,
    items: [
      {
        kind: "text",
        key: "title",
        x: 0,
        y: 0,
        width: 90,
        height: 8,
        text: "合成客户",
      },
    ],
  },
  footer: { height: 0, items: [] },
  body: [
    {
      kind: "record",
      height: 20,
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
          key: "credit",
          path: ["credit"],
          x: 0,
          y: 10,
          width: 90,
          height: 10,
        },
      ],
    },
  ],
});
const customers: ListCollection = reactive(
  new ListCollection({
    key: "customers",
    label: "客户",
    columns: [
      { key: "code", label: "编号" },
      { key: "name", label: "客户名称" },
      { key: "credit", label: "额度" },
    ],
    conditions: object("customer-conditions", "查询条件", [
      filter,
      text("region", "地区条件"),
      text("owner", "负责人条件"),
      text("status", "状态条件"),
      text("contact", "联系条件"),
      new ReferenceField({
        key: "ledger-filter",
        label: "账套条件",
        value: null,
        multiple: false,
        readOnly: false,
        required: false,
        options: [{ id: "synthetic", name: "合成账套", selectable: true }],
      }),
    ]),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    operations: {},
    get itemPrintTemple() {
      return viewerMode.value ? undefined : itemTemplate;
    },
    get printTemple(): PrintTemplate | undefined {
      if (viewerMode.value) return undefined;
      return {
        ...itemTemplate,
        label: "当前页打印",
        body: [
          {
            kind: "records",
            path: [],
            headerHeight: 8,
            rowHeight: 10,
            columns: [
              { path: ["name"], label: "名称", width: 45 },
              { path: ["credit"], label: "额度", width: 45 },
            ],
          },
        ],
      };
    },
  }),
);
let retryableCustomerQueryFailed = false;
customers.load = async ({ page }) => {
  const keyword = filter.value;
  const owner = JSON.stringify(model.session.owner);
  trace("customers.query");
  if (keyword === "可重试读取" && !retryableCustomerQueryFailed)
    await new Promise((resolve) => setTimeout(resolve, 450));
  else await Promise.resolve();
  if (
    JSON.stringify(model.session.owner) !== owner ||
    model.session.state !== "ready" ||
    filter.value !== keyword
  )
    return;
  if (keyword === "失败") throw Error("合成查询失败");
  if (keyword === "可重试读取" && !retryableCustomerQueryFailed) {
    retryableCustomerQueryFailed = true;
    model.messages.push({
      id: "customer-query-retry",
      level: "error",
      text: "客户查询暂不可用，请重试。",
      target: customers,
    });
    throw Error("合成查询失败");
  }
  customers.page = page;
  if (keyword === "空结果") {
    customers.items = [];
    customers.total = 0;
    return;
  }
  if (keyword === "引用反馈") resetFeedbackForm();
  const facts = JSON.parse(savedCustomerFacts.value) as {
    name: string;
    credit: string;
    account: string;
    category: { id: string; name: string } | null;
    groups: { id: string; name: string }[];
    contacts: string[][];
  };
  name.value = facts.name;
  credit.value = facts.credit;
  settlementAccount.value = facts.account;
  category.value = facts.category;
  groups.value = facts.groups;
  lines.items = facts.contacts.map((values, index) =>
    contactLine(`contact-${index + 1}`, values[0]),
  );
  nextContact = Math.max(nextContact, lines.items.length);
  customer.identity = "C1";
  customers.items = [customer];
  customers.total = keyword === "可重试读取" ? customers.pageSize + 1 : 1;
};
customers.operations.create = operation(async () => {
  trace("customers.create");
  const draft = object("new-customer", "客户", [
    text("code", "编号"),
    text("name", "客户名称"),
  ]);
  draft.businessType = "customer";
  draft.operations.update = {
    disabled: false,
    async run() {
      trace("customer.create");
      draft.identity = `C${Date.now()}`;
      customers.items.push(draft);
      customers.total++;
      customers.draft = null;
    },
  };
  customers.draft = draft;
});
const contacts: ListCollection = reactive(
  new ListCollection({
    key: "contacts",
    label: "联系人",
    columns: [{ key: "name", label: "姓名" }],
    conditions: object("contact-conditions", "查询条件", [
      text("contact-term", "联系人关键词"),
    ]),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    operations: {},
    async load({ page }) {
      trace("contacts.query");
      contacts.page = page;
      contacts.items = [
        object("contact-1", "联系人", [text("name", "姓名", "合成联系人")]),
      ];
      contacts.items[0]!.businessType = "contact";
      contacts.total = 1;
    },
  }),
);
const empty: ListCollection = reactive(
  new ListCollection({
    key: "empty",
    label: "空集合",
    columns: [{ key: "title", label: "空集合列标题" }],
    conditions: object("empty-conditions", "查询条件", []),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 20,
    total: 0,
    operations: {},
    async load({ page }) {
      trace("empty.query");
      empty.page = page;
      empty.items = [];
      empty.total = 0;
    },
  }),
);
const quantity: FieldNode = reactive(
  new DecimalField({
    key: "quantity",
    label: "数量",
    value: "2",
    required: true,
    readOnly: false,
  }),
);
const voucherStatus = text("status", "单据状态", "草稿", true);
function voucherBatch(key: string, label: string, lot = "", quantity = "") {
  return object(key, label, [
    text("lot", "批次号", lot),
    new DecimalField({
      key: "batch-quantity",
      label: "批次数量",
      value: quantity,
      required: false,
      readOnly: false,
    }),
  ]);
}
const voucher: VOU = reactive<VOU>(
  new VOU({
    printable: false,

    businessType: "voucher.AA",
    type: "AA",
    number: "V001",
    get status() {
      return voucherStatus.value;
    },
    forwardAction: "submit",
    totals: {
      quantities: [{ unit: "件", value: "2" }],
      amount: { value: "12345678901234567890.25" },
    },
    key: "voucher-1",
    label: "单据",
    identity: "V001",
    readOnly: false,
    members: [
      new ObjectNode({
        ...object("header", "表头", [
          text("note", "表头说明", "合成表头"),
          new MoneyField({
            key: "amount",
            label: "本币金额",
            value: "1234567890123456789025",
            valueScale: 0.01,
            readOnly: true,
            required: false,
          }),
          new MoneyField({
            key: "foreign",
            label: "外币金额",
            currency: "USD",
            value: "1225",
            valueScale: 0.01,
            format: { locale: "en-US" },
            readOnly: false,
            required: false,
          }),
          new SelectField({
            key: "delivery",
            label: "交付方式",
            options: [{ id: "pickup", name: "自提", selectable: true }],
            value: null,
            multiple: false,
            readOnly: false,
            required: false,
          }),
          new TableReferenceField({
            key: "product",
            label: "产品目录",
            columns: [
              { key: "id", label: "产品编号" },
              { key: "name", label: "产品名称" },
              { key: "spec", label: "规格" },
            ],
            options: [
              {
                id: "P01",
                name: "合成产品",
                selectable: true,
                cells: { spec: "500g" },
              },
              {
                id: "P02",
                name: "合成产品",
                selectable: true,
                cells: { spec: "1kg" },
              },
            ],
            value: null,
            multiple: false,
            readOnly: false,
            required: false,
          }),
          new ReferenceField({
            key: "remote",
            label: "远程目录",
            async search({ keyword, page }) {
              const name = keyword ? `${keyword}结果` : `第 ${page} 页结果`;
              return {
                options: [{ id: String(page), name, selectable: true }],
                total: 21,
              };
            },
            value: null,
            multiple: false,
            readOnly: false,
            required: false,
          }),
          new CascadeReferenceField({
            key: "area",
            label: "地区",
            options: [
              {
                id: "GD",
                name: "广东",
                selectable: false,
                children: [
                  { id: "SZ", name: "深圳", selectable: true, children: [] },
                ],
              },
            ],
            value: [],
            readOnly: false,
            required: false,
          }),
          new RecordLinkField({
            key: "customer-link",
            label: "关联客户",
            value: { id: "C1", name: "合成客户" },
            target: { collection: customers, record: customer },
            readOnly: true,
          }),
          new CollectionLinkField({
            key: "customers-link",
            label: "关联集合",
            value: { id: "customers", name: "客户目录" },
            target: { collection: customers },
            readOnly: true,
          }),
        ]),
        voucherRole: "header",
      }),
      new RecordsNode({
        voucherRole: "details",
        key: "rows",
        label: "单据明细",
        readOnly: false,
        items: [
          object("line-1", "明细", [
            quantity,
            new DateField({
              key: "delivery-day",
              label: "交货日期",
              value: "2026-11-12",
              required: false,
              readOnly: false,
            }),
            new DateTimeField({
              key: "delivery-time",
              label: "交货时间",
              value: "2026-11-12T09:00:00+08:00",
              required: false,
              readOnly: false,
            }),
            new LongTextField({
              key: "line-note",
              label: "明细备注",
              value: "首行交付要求\n第二行保留完整备注",
              readOnly: false,
              required: false,
            }),
            new LabelField({
              key: "line-description",
              label: "品项描述",
              value:
                "第一行品项描述，用于核对桌面明细中的长文本超出列宽。\n第二行原文",
            }),
            new RecordsNode({
              key: "batches",
              label: "到货批次",
              voucherRole: "subdetails",
              readOnly: false,
              items: [voucherBatch("batch-1", "批次 A", "A001", "2")],
              selected: null,
              operations: {
                create: {
                  disabled: false,
                  run: (group) => {
                    group.items.push(
                      voucherBatch("batch-" + ++voucherSequence, "新批次"),
                    );
                  },
                },
                remove: {
                  disabled: false,
                  run: (group) => {
                    group.items = group.items.filter(
                      (row) => row !== group.selected,
                    );
                  },
                },
              },
            }),
          ]),
        ],
        selected: null,
        operations: {
          remove: {
            disabled: false,
            run: (group) => {
              group.items = group.items.filter((row) => row !== group.selected);
            },
          },
        },
      }),
      new ObjectNode({
        ...object("tail", "单据附注", [
          text("remark", "单据备注"),
          new LabelField({
            key: "author",
            label: "制单人",
            value: "合成制单人",
          }),
        ]),
        voucherRole: "tail",
      }),
      text("number", "单据编号", "V001", true),
      voucherStatus,
    ],
    operations: {
      update: {
        disabled: false,
        async run() {
          trace("voucher.update");
          voucherStatus.value = `已保存数量 ${quantity.value}`;
        },
      },
      submit: operation(async () => {
        trace("voucher.submit");
        voucherStatus.value = "已提交";
      }),
      withdraw: operation(async () => {
        trace("voucher.withdraw");
        voucherStatus.value = "已撤回";
      }),
    },
  }),
);
const voucherKeyword = text("keyword", "单据筛选");
let voucherSequence = 1;
const voucherDetailLinks: InteractionNode = new InteractionNode({
  key: "links",
  label: "单据关联",
  readOnly: true,
  value: {},
  items: (
    [
      ["关联联系人", contacts],
      ["客户资料", customers],
      ["资料办理", familyCollections.documents],
      ["流程办理", familyCollections.workflows],
      ["批量办理", familyCollections.batches],
      ["经营报表", reports],
    ] as const
  ).map(([label, collection]) => ({
    id: collection.key,
    kind: "related",
    label,
    target: { collection },
  })),
});
const voucherDetails = Array.from({ length: 24 }, (_, index) => {
  const code = `MD${String(index + 1).padStart(3, "0")}`;
  const record: VOU = new VOU({
    ...object(code, "合成手机详情", []),

    type: "AA",
    businessType: "voucher.AA",
    number: code,
    status: "已核实",
    identity: code,
    readOnly: true,
    members: [
      new ObjectNode({
        ...object("header", "表头", []),
        voucherRole: "header",
      }),
      text("number", "单据编号", code, true),
      text("status", "单据状态", "已核实", true),
    ],
  });
  if (code === "MD017") {
    const details = new LongTextField({
      key: "details",
      label: "完整办理记录",
      value:
        Array.from(
          { length: 28 },
          (_, line) => `第 ${line + 1} 行：这项合成操作已核实。`,
        ).join("\n") + "\n办理记录结尾",
      readOnly: true,
      required: false,
    });
    record.members.push(
      text(
        "remark",
        "单据备注",
        "这是一条手机上需要完整阅读的单据备注。".repeat(8) + "备注结尾",
        true,
      ),
      details,
      voucherDetailLinks,
    );
  }
  return record;
});
const vouchers: ListCollection = reactive(
  new ListCollection({
    key: "vouchers",
    label: "单据",
    columns: [
      { key: "number", label: "单据编号" },
      { key: "status", label: "单据状态" },
    ],
    conditions: object("voucher-conditions", "查询条件", [voucherKeyword]),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 12,
    total: 0,
    operations: {
      create: {
        disabled: false,
        run: () => {
          vouchers.draft = makeVoucherDraft(vouchers, "AA", "采购单");
        },
      },
    },
    async load({ page, pageSize }) {
      trace("vouchers.query");
      vouchers.page = page;
      const records =
        voucherKeyword.value === "手机详情" ? voucherDetails : [voucher];
      const offset = (page - 1) * pageSize;
      vouchers.items = records.slice(offset, offset + pageSize);
      vouchers.total = records.length;
    },
  }),
);
const receipts: ListCollection = reactive(
  new ListCollection({
    key: "voucher-receipts",
    label: "采购入库单",
    columns: [{ key: "number", label: "单号" }],
    conditions: object("receipt-conditions", "查询条件", []),
    items: [],
    selected: null,
    draft: null,
    page: 1,
    pageSize: 12,
    total: 0,
    operations: {},
    itemPrintTemple: {
      label: "采购入库打印",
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
              key: "number",
              path: ["number"],
              x: 0,
              y: 0,
              width: 120,
              height: 10,
            },
          ],
        },
      ],
    },
  }),
);
function makeVoucherDraft(
  collection: ListCollection,
  type: string,
  label: string,
  source?: VOU,
): VOU {
  const number = type + "-" + String(++voucherSequence).padStart(5, "0");
  const name = text("number", "单号", number, true);
  const status = ref("草稿");
  const record: VOU = reactive<VOU>(
    new VOU({
      ...object(number, label, []),

      businessType: "voucher." + type,
      type,
      number,
      get status() {
        return status.value;
      },
      members: [
        new ObjectNode({
          ...object("header", source ? "入库信息" : "采购信息", [
            ...(source
              ? [text("source", "来源单据", source.number, true)]
              : []),
            text("supplier", "供应商", "合成供应商"),
          ]),
          voucherRole: "header",
        }),
        name,
      ],
      operations: {
        update: {
          disabled: false,
          run: () => {
            status.value = "已保存";
            record.identity = number;
            if (collection.draft === record) {
              collection.items.push(record);
              collection.total++;
              collection.draft = null;
            }
            record.printable = true;
          },
        },
      },
    }),
  );
  return record;
}
voucher.children = [
  {
    key: "receipt",
    label: "采购入库单",
    collection: receipts,
    create: {
      disabled: false,
      run: (source) => {
        receipts.draft = makeVoucherDraft(receipts, "AB", "采购入库单", source);
      },
    },
  },
];
const secret: SecretField = reactive(
  new SecretField({
    key: "credential",
    label: "接口密钥",
    required: false,
    readOnly: false,
    value: { intent: "keep" },
  }),
);
const secretStatus = text(
  "secretStatus",
  "密钥提交结果",
  "未提交密钥意图",
  true,
);
const profile = object("profile", "个人资料", [
  text("displayName", "用户姓名", "合成用户"),
  secret,
  secretStatus,
]);
profile.operations.update = operation(async () => {
  trace(`account.secret.${secret.value.intent}`);
  secretStatus.value =
    secret.value.intent === "keep"
      ? "已保留密钥"
      : secret.value.intent === "replace"
        ? "已修改密钥"
        : "已清除密钥";
});
const nextPassword: FieldNode = reactive(
  new PasswordField({
    key: "next",
    label: "新密码",
    value: "",
    readOnly: false,
    required: true,
  }),
);
const password = object("password", "密码管理", [nextPassword]);
const shortcut = (
  key: string,
  label: string,
  target: ListCollection | null,
): RecordsNode =>
  new RecordsNode({
    key,
    label,
    readOnly: true,
    items: [
      new ObjectNode({
        ...object(`${key}-row`, "入口", [
          text("title", "名称", target?.label ?? "今日有一条合成提醒", true),
        ]),
        identity: key,
      }),
    ],
    selected: null,
    operations: {},
  });
function asDomain(
  collection: ListCollection,
  label = collection.label,
): DomainGroup {
  return new DomainGroup({
    key: collection.key,
    label,
    members: [collection],
  });
}
function collections(): ListCollection[] {
  return model.work.members.flatMap((member) => {
    if (member instanceof ListCollection) return [member];
    if (member instanceof DomainGroup) return member.members;
    return member.members.flatMap((child) =>
      child instanceof DomainGroup
        ? child.members
        : child.members.flatMap((domain) => domain.members),
    );
  });
}
let generation = 0;
function resetBusiness() {
  clearFamilyInputs();
  for (const { role } of workbenchSeeds) {
    model.work.workbench![role].items = [];
    model.work.workbench![role].selected = null;
  }
  for (const collection of collections()) {
    collection.items = [];
    collection.selected = null;
    collection.draft = null;
    collection.total = 0;
    collection.page = 1;
    for (const condition of collection.conditions.members)
      if ("value" in condition && typeof condition.value === "string")
        condition.value = "";
  }
  filter.value = "";
  retryableCustomerQueryFailed = false;
  resetFeedbackForm();
  name.value = "";
  settlementAccount.value = "";
  lines.items = [];
  customer.identity = null;
  credit.value = "";
  category.options = [];
  category.value = null;
  groups.value = [];
  secret.value = { intent: "keep" };
  secretStatus.value = "";
  nextPassword.value = "";
  loginPassword.value = "";
  model.messages = [];
}
const signIn = operation(async () => {
  trace("session.signIn");
  const owner: Owner = reactive({
    ledger: "synthetic",
    operator: loginName.value,
    generation: String(++generation),
  });
  const viewer = loginName.value === "viewer";
  viewerMode.value = viewer;
  for (const collection of collections())
    collection.readable = !viewer || collection === customers;
  for (const { role } of workbenchSeeds)
    model.work.workbench![role].readable = !viewer;
  credit.readable = !viewer;
  customer.readOnly = viewer;
  customers.operations.create!.disabled = viewer;
  lines.operations.create!.disabled = viewer;
  lines.operations.remove!.disabled = viewer;
  for (const reference of [category, groups, feedbackForm])
    if ("load" in reference && reference.load) reference.load.disabled = viewer;
  model.session = { state: "ready", owner };
});

export const model: BusinessModel = reactive(
  new BusinessModel({
    label: "静态业务模型",
    brand: { productName: "合成业务示例", companyName: "示例企业" },
    authentication: {
      form: object("login", "登录", [loginLedger, loginName, loginPassword]),
      operations: { signIn },
    },
    session: { state: "anonymous", owner: null },
    messages: [],
    work: {
      members: [
        new Category({
          key: "business",
          label: "业务",
          members: [
            new DomainGroup({
              key: "customerDomain",
              label: "客户",
              members: [customers, contacts],
            }),
            asDomain(vouchers),
            asDomain(receipts),
            asDomain(printDemo),
            ...Object.values(familyCollections).map((collection) =>
              asDomain(collection),
            ),
            new DomainSection({
              key: "examples",
              label: "示例分类",
              members: [asDomain(empty, "E 空集合")],
            }),
          ],
        }),
      ],
      account: {
        label: "合成用户",
        profile,
        password,
        operations: {
          changePassword: operation(async () => {
            trace("account.changePassword");
            nextPassword.value = "";
            model.messages.push({
              id: "password",
              level: "success",
              text: "合成密码已更新",
              target: null,
            });
          }),
          signOut: operation(async () => {
            trace("session.signOut");
            model.session = {
              state: "anonymous",
              owner: null,
            };
            resetBusiness();
          }),
        },
      },
      workbench: new Workbench({
        key: "home",
        label: "工作台",
        async load() {
          const requestOwner = JSON.stringify(model.session.owner);
          trace("workbench.load");
          await Promise.resolve();
          if (
            model.session.state !== "ready" ||
            JSON.stringify(model.session.owner) !== requestOwner
          )
            return;
          for (const { role, items } of workbenchSeeds) {
            const block = model.work.workbench![role];
            if (block.readable !== false) block.items = items;
          }
        },
        information: shortcut("information", "重要信息", null),
        vouchers: shortcut("vouchers", "单据", vouchers),
        reports: shortcut("reports", "报表", reports),
        masters: shortcut("masters", "资料", customers),
      }),
    },
  }),
);
const workbenchSeeds = (
  ["information", "vouchers", "reports", "masters"] as const
).map((role) => ({ role, items: model.work.workbench![role].items }));
const recentCustomer = object("customer-off-page", "客户", [
  object("basic", "基本信息", [
    text("name", "客户名称", "外页合成客户", true),
    new ReferenceField({
      key: "state",
      label: "客户状态",
      readOnly: false,
      required: false,
      multiple: false,
      value: { id: "active", name: "正常" },
      options: [{ id: "active", name: "正常", selectable: true }],
    }),
  ]),
  text("code", "编号", "C2", true),
]);
recentCustomer.businessType = "customer";
model.work.workbench!.targets = new Map([
  [
    workbenchSeeds.find(({ role }) => role === "vouchers")!.items[0]!,
    { collection: vouchers, record: voucher },
  ],
  [
    workbenchSeeds.find(({ role }) => role === "reports")!.items[0]!,
    { collection: reports },
  ],
  [
    workbenchSeeds.find(({ role }) => role === "masters")!.items[0]!,
    { collection: customers, record: recentCustomer },
  ],
]);
model.work.workbench!.manageReports = { collection: reports };
for (const { role } of workbenchSeeds) model.work.workbench![role].items = [];
bindFamilyQueries(() => model.session.owner);
