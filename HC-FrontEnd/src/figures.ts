import { t } from "./i18n";
import { notify } from "./state";
import type { FigureKind } from "./types";

export async function rasterizeFigure(
  svg: SVGSVGElement,
  width: number,
  height: number,
) {
  // 将当前 SVG 转为独立图像，导出画布只依赖图版自己的样式和内容。
  const drawing = svg.cloneNode(true) as SVGSVGElement;
  drawing.setAttribute("width", String(width));
  drawing.setAttribute("height", String(height));
  const serialized = new XMLSerializer().serializeToString(drawing);
  const blob = new Blob([serialized], {
    type: "image/svg+xml",
  });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    // 像素取整可能让 SVG 四周留出亚像素边缘，先填白色保证 PNG 全图不透明。
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("errors.export");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const data = canvas.toDataURL("image/png");
    if (data === "data:,") throw new Error("errors.export");
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function saveFigure(data: string, kind: FigureKind) {
  // 桌面模式使用原生保存窗口，浏览器模式使用同名下载。
  if (window.hydrocalc?.exportFigure) {
    const result = await window.hydrocalc.exportFigure(data, kind);
    if (result.saved) notify(t("export.saved"));
    return;
  }
  const link = document.createElement("a");
  link.href = data;
  link.download =
    kind === "comparison"
      ? "hydrocalc-implication.png"
      : "hydrocalc-wetting-figure.png";
  link.click();
}
