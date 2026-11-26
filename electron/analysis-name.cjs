function validateLabel(value) {
  // 空名称用于恢复原文件名，非空名称须能作为单行文本保存和导出。
  if (typeof value !== "string") throw new Error("errors.imageLabel");
  const label = value.trim();
  const hasControls = /[\x00-\x1f\x7f]/.test(label);
  if (label.length > 80 || hasControls || !label.isWellFormed())
    throw new Error("errors.imageLabel");
  return label;
}

function analysisName(record) {
  // 旧历史和清空过标签的记录沿用导入时的文件名。
  return record.label || record.name;
}

function safeFileStem(name) {
  // 替换文件系统保留字符，并给后缀预留空间，避免中文名称超出文件名的字节限制。
  const cleaned = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_");
  const characters = Array.from(cleaned);
  let stem = "";
  let bytes = 0;
  for (const character of characters.slice(0, 100)) {
    bytes += Buffer.byteLength(character);
    if (bytes > 200) break;
    stem += character;
  }
  return stem.replace(/[. ]+$/, "") || "image";
}

function csvName(value) {
  // 名称是用户输入的文本，给可能被表格软件识别为公式的前缀加引号标记。
  const startsFormula = /^[\s]*[=+@-]|^[\t\r\n]/u.test(value);
  const text = startsFormula ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

module.exports = {
  validateLabel,
  analysisName,
  safeFileStem,
  csvName,
};
