import {
  DateField,
  DateTimeField,
  DecimalField,
  type FieldNode,
  MoneyField,
  ReferenceField,
} from "../src/model";
import { describe, expect, it } from "vitest";
import {
  formatField,
  formatVoucherAmount,
} from "../src/components/forms/model-format";
const decimal = (value: string, format?: DecimalField["format"]): FieldNode =>
  new DecimalField({
    key: "amount",
    label: "金额",

    value,
    required: false,
    readOnly: false,
    format,
  });
describe("static model display formatting", () => {
  it("removes fractional padding without changing significant digits or explicit minimums", () => {
    expect(formatVoucherAmount("1.2340")).toBe("1.234");
    expect(formatField(decimal("0.550000"))).toBe("0.55");
    expect(formatField(decimal("-0.0000"))).toBe("0");
    expect(formatField(decimal("10000.0000"))).toBe("10000");
    expect(formatField(decimal("0.00000100"))).toBe("0.000001");
    expect(formatField(decimal("9.999", { maximumFractionDigits: 2 }))).toBe(
      "10",
    );
    expect(formatField(decimal("1.000", { minimumFractionDigits: 2 }))).toBe(
      "1.00",
    );
  });
  it("keeps exact money and shows a symbol only for non-CNY currency", () => {
    const amount = new MoneyField({
      key: "amount",
      label: "金额",
      value: "12345678901234567890.125",
      readOnly: true,
      required: false,
      format: { locale: "en-US" },
    });
    expect(formatField(amount)).toBe("12345678901234567890.125");
    expect(formatField(new MoneyField({ ...amount, currency: "CNY" }))).toBe(
      amount.value,
    );
    expect(formatField(new MoneyField({ ...amount, currency: "cny" }))).toBe(
      amount.value,
    );
    expect(formatField(new MoneyField({ ...amount, currency: "USD" }))).toBe(
      `$ ${amount.value}`,
    );
  });
  it("shows the selected reference label and uses its ID when the label is empty", () => {
    expect(
      formatField(
        new ReferenceField({
          key: "customers",
          label: "客户",
          required: false,
          readOnly: true,
          multiple: true,
          options: [{ id: "1", name: "目录名称", selectable: true }],
          value: [
            { id: "1", name: "历史名称" },
            { id: "2", name: "" },
          ],
        }),
      ),
    ).toBe("历史名称、2");
  });
  it("rounds exact decimal strings beyond the safe integer range without changing the value", () => {
    const field = decimal("9007199254740993123.995", {
      locale: "en-US",
      maximumFractionDigits: 2,
      useGrouping: true,
      unit: "元",
    });
    expect(formatField(field)).toBe("9,007,199,254,740,993,124 元");
    expect(field.value).toBe("9007199254740993123.995");
  });
  it("keeps civil dates independent of display timezone and datetime explicit", () => {
    expect(
      formatField(
        new DateField({
          key: "day",
          label: "日期",

          readOnly: true,
          required: false,
          value: "2026-11-16",
          format: {
            locale: "en-CA",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          },
        }),
      ),
    ).toBe("2026-11-16");
    expect(
      formatField(
        new DateTimeField({
          key: "at",
          label: "时间",

          readOnly: true,
          required: false,
          value: "2026-11-16T00:30:00+08:00",
          format: {
            locale: "en-GB",
            timeZone: "UTC",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          },
        }),
      ),
    ).toBe("16:30");
  });
  it("reports invalid formats by field without modifying the model", () => {
    const field = decimal("12.345", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 2,
    });
    expect(() => formatField(field)).toThrow("金额：小数位格式无效");
    expect(field.value).toBe("12.345");
    expect(formatField(decimal("-0.005", { maximumFractionDigits: 2 }))).toBe(
      "-0.01",
    );
    expect(formatField(decimal("", { maximumFractionDigits: 2 }))).toBe("");
  });
});
