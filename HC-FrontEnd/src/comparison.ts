import type { Analysis } from "./types";

// 图例和表头共享缩写和顺序，字段直接读取保存的根区分析结果。
export const comparisonMetrics = [
  {
    key: "rdpr_percent",
    abbreviation: "RDPR",
    color: "#ba665a",
  },
  {
    key: "ea_percent",
    abbreviation: "Ea",
    color: "#3c8074",
  },
  {
    key: "es_percent",
    abbreviation: "Es",
    color: "#677fae",
  },
] as const;

export function comparisonValue(record: Analysis, key: string) {
  // 空白图和旧记录可能缺少某些百分数，保留空值以区分实际的 0%。
  const value = record.metrics?.[key];
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}
