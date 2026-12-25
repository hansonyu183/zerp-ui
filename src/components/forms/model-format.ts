import { nodeType } from "../../model/node-type";
import type {
  FieldNode,
  DecimalFormat,
  MoneyField,
  ReferenceValue,
} from "../../model/business-model";

export const referenceLabel = (value: ReferenceValue) => value.name || value.id;

export function currencySymbol(field: Pick<MoneyField, "currency" | "format">) {
  const currency = field.currency?.toUpperCase() ?? "CNY";
  if (currency === "CNY") return "";
  return new Intl.NumberFormat(field.format?.locale, {
    style: "currency",
    currency,
  })
    .formatToParts(0)
    .find((part) => part.type === "currency")!.value;
}

const decimalParts = /^([+-]?)(?=\d|\.\d)(\d*)(?:\.(\d*))?$/;

export function scaleDecimal(value: string, scale = 1, inverse = false) {
  if (scale === 1) return value;
  const factor =
    typeof scale === "number" && /^1e([+-]\d+)$/.exec(scale.toExponential());
  if (!factor) throw Error("valueScale 须为 10 的整数次幂");
  if (value === "") return value;
  const match = decimalParts.exec(value);
  if (!match) throw Error("十进制值无效");
  const [, sign, whole = "", fraction = ""] = match;
  const digits = whole + fraction;
  const exponent = Number(factor[1]);
  const point = whole.length + (inverse ? -exponent : exponent);
  const integer =
    digits
      .slice(0, Math.max(point, 0))
      .padEnd(point, "0")
      .replace(/^0+(?=\d)/, "") || "0";
  const decimals = digits
    .slice(Math.max(point, 0))
    .padStart(digits.length - point, "0");
  return decimals ? `${sign}${integer}.${decimals}` : `${sign}${integer}`;
}

export function numericType(type: string | undefined) {
  return type === "integer" || type === "decimal" || type === "money";
}

export function decimal(value: string, format: DecimalFormat = {}): string {
  if (value === "") return "";
  const match = decimalParts.exec(value);
  if (!match) throw Error("十进制值无效");
  const min = format.minimumFractionDigits ?? 0;
  const max = format.maximumFractionDigits;
  if (
    !Number.isInteger(min) ||
    min < 0 ||
    min > 100 ||
    (max !== undefined && (!Number.isInteger(max) || max < min || max > 100))
  )
    throw Error("小数位格式无效");
  let whole = BigInt(match[2]!);
  let fraction = match[3] ?? "";
  if (max !== undefined && fraction.length > max) {
    const scale = 10n ** BigInt(max);
    const rounded =
      whole * scale +
      BigInt(fraction.slice(0, max) || "0") +
      (fraction[max]! >= "5" ? 1n : 0n);
    whole = rounded / scale;
    fraction = max ? (rounded % scale).toString().padStart(max, "0") : "";
  }
  fraction = fraction.replace(/0+$/, "").padEnd(min, "0");
  const language = new Intl.NumberFormat(format.locale, {
    useGrouping: format.useGrouping ?? false,
  });
  const digits = new Intl.NumberFormat(format.locale, { useGrouping: false });
  const decimalMark =
    new Intl.NumberFormat(format.locale)
      .formatToParts(1.1)
      .find((part) => part.type === "decimal")?.value ?? ".";
  const minus =
    language.formatToParts(-1).find((part) => part.type === "minusSign")
      ?.value ?? "-";
  return `${match[1] === "-" && (whole !== 0n || /[1-9]/.test(fraction)) ? minus : ""}${language.format(whole)}${fraction ? decimalMark + [...fraction].map((digit) => digits.format(Number(digit))).join("") : ""}${format.unit ? ` ${format.unit}` : ""}`;
}

export function formatVoucherAmount(value: string, currency?: string) {
  const amount = decimal(value, {
    useGrouping: true,
    maximumFractionDigits: 2,
  });
  const symbol = currencySymbol({ currency });
  return symbol ? symbol + " " + amount : amount;
}

/** Display only. Numeric business values never pass through Number or a locale parser. */
export function formatField(field: FieldNode): string {
  try {
    if (field[nodeType] === "decimal" || field[nodeType] === "money") {
      const amount = decimal(
        scaleDecimal(field.value, field.valueScale),
        field.format,
      );
      if (!amount || field[nodeType] === "decimal") return amount;
      const symbol = currencySymbol(field);
      return symbol ? `${symbol} ${amount}` : amount;
    }
    if (field[nodeType] === "date" || field[nodeType] === "datetime") {
      if (!field.value) return "";
      const isDate = field[nodeType] === "date";
      if (isDate && !/^\d{4}-\d{2}-\d{2}$/.test(field.value))
        throw Error("日期值无效");
      if (
        !isDate &&
        !/^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/.test(field.value)
      )
        throw Error("日期时间须包含时区");
      const date = new Date(
        isDate ? `${field.value}T00:00:00.000Z` : field.value,
      );
      if (
        !Number.isFinite(date.getTime()) ||
        (isDate && date.toISOString().slice(0, 10) !== field.value)
      )
        throw Error("日期值无效");
      const defaults: Intl.DateTimeFormatOptions = isDate
        ? { year: "numeric", month: "numeric", day: "numeric" }
        : {
            year: "numeric",
            month: "numeric",
            day: "numeric",
            hour: "numeric",
            minute: "numeric",
            second: "numeric",
          };
      const { locale, ...options } = field.format ?? {};
      return new Intl.DateTimeFormat(locale, {
        ...(field.format ? options : defaults),
        ...(isDate ? { timeZone: "UTC" } : {}),
      }).format(date);
    }
    if (field[nodeType] === "secret" || field[nodeType] === "password")
      return "••••••";
    if (field[nodeType] === "attachments")
      return field.value.map((file) => file.name).join("、");
    if (
      field[nodeType] === "recordLink" ||
      field[nodeType] === "collectionLink"
    )
      return field.value ? referenceLabel(field.value) : "";
    if (field[nodeType] === "cascadeReference")
      return field.value.map(referenceLabel).join(" / ");
    if (
      field[nodeType] === "select" ||
      field[nodeType] === "reference" ||
      field[nodeType] === "treeReference" ||
      field[nodeType] === "tableReference"
    )
      return Array.isArray(field.value)
        ? field.value.map(referenceLabel).join("、")
        : field.value
          ? referenceLabel(field.value)
          : "";
    if (field[nodeType] === "boolean") return field.value ? "是" : "否";
    return field.value == null ? "" : String(field.value);
  } catch (cause) {
    throw Error(
      `${field.label ?? field.key}：${cause instanceof Error ? cause.message : "显示格式无效"}。`,
    );
  }
}
