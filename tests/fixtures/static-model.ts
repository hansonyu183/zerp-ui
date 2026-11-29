import {
  BusinessModel,
  DomainGroup,
  type FieldNode,
  InteractionNode,
  ListCollection,
  type Node,
  ObjectNode,
  OutputNode,
  TextField,
} from "../../src/model";
import { reactive } from "vue";
import { vi } from "vitest";
export const operation = (run = vi.fn(async () => {})) =>
  reactive({ disabled: false, run });
export const field = (
  key = "name",
  label: string = "名称",
  value = "initial",
): TextField =>
  reactive(
    new TextField({
      key,
      label,
      value,
      readOnly: false,
      required: false,
    }),
  );
export const object = (
  key: string,
  label: string,
  members: Node[] = [],
): ObjectNode =>
  reactive(
    new ObjectNode({
      businessType: key,
      printable: false,

      key,
      label,
      identity: key,
      readOnly: false,
      members,
      operations: {},
    }),
  );
export function domainOf(
  collection: ListCollection,
  label = collection.label,
): DomainGroup {
  return new DomainGroup({
    key: collection.key,
    label,
    members: [collection],
  });
}
export function fixture() {
  const name = field();
  const record = object("r1", "记录", [name]);
  record.operations.update = operation();
  const term = field("term", "条件", "");
  const rows: ListCollection = reactive(
    new ListCollection({
      key: "rows",
      label: "记录集合",
      columns: [{ key: "name", label: "名称" }],
      conditions: object("conditions", "查询条件", [term]),
      items: [record],
      selected: null,
      draft: null,
      page: 1,
      pageSize: 20,
      total: 1,
      operations: { query: operation(), create: operation() },
      async load(request) {
        if (rows.page !== request.page)
          await rows.operations.query?.run(request);
        rows.page = request.page;
      },
    }),
  );
  const owner = { ledger: "test", operator: "test", generation: "1" };
  const model: BusinessModel = reactive(
    new BusinessModel({
      label: "公开模型测试",
      brand: { productName: "Test", companyName: "Synthetic" },
      authentication: {
        form: object("login", "登录", [field("username", "登录名", "")]),
        operations: { signIn: operation() },
      },
      session: {
        state: "ready",
        owner,
      },
      work: {
        members: [domainOf(rows)],
        account: {
          label: "Tester",
          profile: object("profile", "个人资料", [
            field("displayName", "姓名", "Tester"),
          ]),
          password: object("password", "密码", []),
          operations: { changePassword: operation(), signOut: operation() },
        },
      },
      messages: [],
    }),
  );
  return {
    model,
    rows,
    record,
    name,
    term,
    owner,
  };
}
export function asField(node: Node): FieldNode {
  if (
    "value" in node &&
    !(node instanceof InteractionNode) &&
    !(node instanceof OutputNode)
  )
    return node;
  throw Error("Expected field");
}
