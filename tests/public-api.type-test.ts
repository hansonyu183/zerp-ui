// This file is also compiled against the independently installed tarball.
// @ts-expect-error Internal business components are not public entry points.
import { CrudView } from "@zerp/ui";
// @ts-expect-error Internal business components are not public entry points.
import { ConfigurationView } from "@zerp/ui";
// @ts-expect-error Internal business components are not public entry points.
import { ReportView } from "@zerp/ui";
// @ts-expect-error Internal business components are not public entry points.
import { DocumentView } from "@zerp/ui";
// @ts-expect-error Internal business components are not public entry points.
import { VoucherView } from "@zerp/ui";
// @ts-expect-error Internal business components are not public entry points.
import { WorkflowView } from "@zerp/ui";
// @ts-expect-error Forms are owned by complete pages.
import { DynamicForm } from "@zerp/ui";
// @ts-expect-error References are owned by complete pages.
import { ReferencePicker } from "@zerp/ui";
// @ts-expect-error Lists are owned by complete pages.
import { DataList } from "@zerp/ui";
// @ts-expect-error Details are owned by complete pages.
import { RecordDetails } from "@zerp/ui";
// @ts-expect-error Leave confirmation is owned by complete pages.
import { EditGuard } from "@zerp/ui";
// @ts-expect-error Voucher editing is owned by complete pages.
import { VoucherEditor } from "@zerp/ui";
// @ts-expect-error Consumer component blocks have been removed.
import { configurationBlock } from "@zerp/ui";
// @ts-expect-error Runtime VM handles cannot be imported.
import type { CrudViewHandle } from "@zerp/ui";
// @ts-expect-error Runtime VM handles cannot be imported.
import type { ConfigurationViewHandle } from "@zerp/ui";
// @ts-expect-error Runtime VM handles cannot be imported.
import type { OperationHandle } from "@zerp/ui";
// @ts-expect-error Runtime VM handles cannot be imported.
import type { EditGuardHandle } from "@zerp/ui";
// @ts-expect-error Private source subpaths are not package exports.
import type {} from "@zerp/ui/src/app/work/views/list/DataList.vue";
// @ts-expect-error Private generated declarations are not package exports.
import type {} from "@zerp/ui/dist/app/work/views/list/DataList.vue";
void [
  CrudView,
  ConfigurationView,
  ReportView,
  DocumentView,
  VoucherView,
  WorkflowView,
  DynamicForm,
  ReferencePicker,
  DataList,
  RecordDetails,
  EditGuard,
  VoucherEditor,
  configurationBlock,
];
export type RemovedHandles = [
  CrudViewHandle,
  ConfigurationViewHandle,
  OperationHandle,
  EditGuardHandle,
];

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { AppPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { AuthPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineCrud } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineConfiguration } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineReport } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineDocument } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineVoucher } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineWorkflow } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineOperation } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineCrudPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineConfigurationPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineReportPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineDocumentPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineVoucherPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineWorkflowPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineOperationPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineAccountPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineDetailsPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineTaskPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineBatchPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineWorkbenchPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineWorkbenchPreferencesPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineBusinessPage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { defineModulePage } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { applicationNavigation } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { projectBusinessFields } from "@zerp/ui";

// @ts-expect-error Retired assembly APIs have no public compatibility export.
import { domainBlocks } from "@zerp/ui";

import { App } from "@zerp/ui";
// @ts-expect-error The application is exported only as App.
import { BusinessApplication } from "@zerp/ui";
declare const app: InstanceType<typeof App>;
const accepted: boolean = app.openUrl("/app/customers?id=123");
// @ts-expect-error Vue Router is private to App.
app.router.push("/app/customers");
void accepted;
declare const slots: InstanceType<typeof App>["$slots"];
// @ts-expect-error The model application owns its content.
slots.default();

void [
  CrudView,
  ConfigurationView,
  ReportView,
  DocumentView,
  VoucherView,
  WorkflowView,
  DynamicForm,
  ReferencePicker,
  DataList,
  RecordDetails,
  EditGuard,
  VoucherEditor,
  configurationBlock,
  AppPage,
  AuthPage,
  defineCrud,
  defineConfiguration,
  defineReport,
  defineDocument,
  defineVoucher,
  defineWorkflow,
  defineOperation,
  defineCrudPage,
  defineConfigurationPage,
  defineReportPage,
  defineDocumentPage,
  defineVoucherPage,
  defineWorkflowPage,
  defineOperationPage,
  defineAccountPage,
  defineDetailsPage,
  defineTaskPage,
  defineBatchPage,
  defineWorkbenchPage,
  defineWorkbenchPreferencesPage,
  defineBusinessPage,
  defineModulePage,
  applicationNavigation,
  projectBusinessFields,
  domainBlocks,
  BusinessApplication,
];

import { DateField, LabelField, ObjectNode } from "@zerp/ui/model";
const label = new LabelField({ key: "number", label: "单号", value: "AA01" });
const dateInput = {
  key: "date",
  label: "日期",
  value: "2026-11-29",
  readOnly: false,
  required: false,
};
const date = new DateField(dateInput);
new ObjectNode({
  key: "header",
  label: "表头",
  identity: null,
  printable: false,
  readOnly: false,
  members: [label, date],
  operations: {},
});
// @ts-expect-error Business nodes are instances constructed by the UI library.
const unconstructedDate: DateField = dateInput;
// @ts-expect-error The constructor owns the field category.
new DateField({ ...dateInput, kind: "date" });
// @ts-expect-error Instances have no public kind property.
void label.kind;
void unconstructedDate;
