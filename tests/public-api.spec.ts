import { expect, it } from "vitest";
import * as api from "../src/index";
import * as model from "../src/model";

it("offers only the model application and no retired assembly APIs", () => {
  const components = Object.entries(api)
    .filter(
      ([, value]) =>
        value &&
        typeof value === "object" &&
        ("setup" in value || "render" in value),
    )
    .map(([name]) => name)
    .sort();
  expect(components).toEqual(["App"]);
  for (const name of [
    "BusinessApplication",
    "AppPage",
    "AuthPage",
    "defineCrud",
    "defineCrudPage",
    "defineBusinessPage",
    "applicationNavigation",
    "domainBlocks",
  ])
    expect(api).not.toHaveProperty(name);
  expect(api).not.toHaveProperty("configurationBlock");
  expect(api).not.toHaveProperty("snapshotPage");
  expect(api).not.toHaveProperty("renderBlock");
});

it("exports business constructors without a public kind on their instances", () => {
  expect(
    Object.values(model).every((value) => typeof value === "function"),
  ).toBe(true);
  const label = new model.LabelField({
    key: "number",
    label: "单号",
    value: "AA01",
  });
  const date = new model.DateField({
    key: "date",
    label: "日期",
    value: "2026-11-29",
    readOnly: false,
    required: false,
  });
  expect(label).toMatchObject({ value: "AA01", readOnly: true });
  expect(label).toBeInstanceOf(model.LabelField);
  expect(date).toBeInstanceOf(model.DateField);
  expect(label).not.toHaveProperty("kind");
  expect(date).not.toHaveProperty("kind");
});
