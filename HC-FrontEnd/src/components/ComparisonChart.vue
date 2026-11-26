<script setup lang="ts">
import { computed, ref } from "vue";
import { comparisonMetrics, comparisonValue } from "../comparison";
import { rasterizeFigure, saveFigure } from "../figures";
import { t } from "../i18n";
import { analysisName, format } from "../state";
import type { Analysis } from "../types";

const props = defineProps<{
  records: Analysis[];
}>();
const drawing = ref<SVGSVGElement>();
const width = 1000;
const left = 56;
const right = 25;
const plotHeight = 220;
const columnLimit = 5;
const ticks = [0, 25, 50, 75, 100];
const font = 'Arial, "Microsoft YaHei", sans-serif';
const measuringContext = document.createElement("canvas").getContext("2d");
const segmenter = new Intl.Segmenter();
if (measuringContext) measuringContext.font = "14px " + font;

function labelLines(name: string, maxWidth: number) {
  // 用图表的实际字体换行，中文和组合字符都能完整进入 PNG。
  if (!measuringContext) return [name];
  const lines: string[] = [];
  let line = "";
  for (const { segment } of segmenter.segment(name)) {
    const candidate = line + segment;
    const size = measuringContext.measureText(candidate);
    if (line && size.width > maxWidth) {
      const space = line.lastIndexOf(" ");
      if (space > 0) {
        lines.push(line.slice(0, space));
        line = line.slice(space + 1) + segment;
      } else {
        lines.push(line);
        line = segment.trimStart();
      }
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const layout = computed(() => {
  // 每行最多排五张图，选更多图片时续排并重复同一条 0–100% 纵轴。
  const columns = Math.max(1, Math.min(columnLimit, props.records.length));
  const columnWidth = (width - left - right) / columns;
  let top = 52;
  let missing = false;
  const rows = [];
  for (let start = 0; start < props.records.length; start += columns) {
    const records = props.records.slice(start, start + columns);
    const groups = records.map((record, index) => {
      const name = analysisName(record);
      const labels = labelLines(name, columnWidth - 16);

      // 柱形按原始百分数定高，单独格式化柱顶读数。
      const bars = comparisonMetrics.map((metric, barIndex) => {
        const value = comparisonValue(record, metric.key);
        if (value === null) missing = true;
        const fraction = Math.max(0, Math.min(100, value ?? 0)) / 100;
        const height = fraction * plotHeight;
        return {
          ...metric,
          height,
          label: format(value, 4),
          x: (barIndex - 1) * 47,
        };
      });
      return {
        id: record.id,
        name,
        labels,
        bars,
        x: left + (index + 0.5) * columnWidth,
      };
    });
    const lines = Math.max(...groups.map((group) => group.labels.length));
    rows.push({
      top,
      groups,
    });
    top += plotHeight + 27 + lines * 19 + 28;
  }
  return {
    rows,
    missing,
    height: top - 19,
  };
});

async function exportPng() {
  // 预览与导出共享柱形和标签，PNG 固定使用白底并以最高 2.4 倍分辨率输出。
  const svg = drawing.value;
  if (!svg) throw new Error("errors.export");
  const { height } = layout.value;
  const scale = Math.min(
    2.4,
    16000 / height,
    Math.sqrt(16000000 / (width * height)),
  );
  if (scale < 0.5) throw new Error("errors.comparisonSize");
  const pixelWidth = Math.round(width * scale);
  const pixelHeight = Math.round(height * scale);
  const data = await rasterizeFigure(svg, pixelWidth, pixelHeight);
  await saveFigure(data, "comparison");
}

defineExpose({
  exportPng,
});
</script>

<template>
  <div class="comparison-drawing">
    <svg
      ref="drawing"
      :width="width"
      :height="layout.height"
      :viewBox="`0 0 ${width} ${layout.height}`"
      :font-family="font"
      fill="#303238"
      role="img"
      :aria-label="t('comparison.title')"
    >
      <rect
        class="plot-background"
        :width="width"
        :height="layout.height"
        fill="#fff"
      />
      <g
        v-for="(metric, index) in comparisonMetrics"
        :key="metric.key"
        :transform="`translate(${left + index * 85}, 17)`"
        class="plot-text"
      >
        <title>{{ t("metrics." + metric.key) }}</title>
        <rect width="12" height="12" :fill="metric.color" />
        <text x="19" y="10.5" font-size="14">{{ metric.abbreviation }}</text>
      </g>
      <text
        v-if="layout.missing"
        :x="width - right"
        y="27"
        text-anchor="end"
        fill="#5f6671"
        font-size="12"
        class="plot-muted"
      >
        {{ t("comparison.missing") }}
      </text>

      <g
        v-for="row in layout.rows"
        :key="row.top"
        :transform="`translate(0, ${row.top})`"
      >
        <text
          :x="left - 9"
          y="-12"
          text-anchor="end"
          fill="#5f6671"
          font-size="12"
          class="plot-muted"
        >
          %
        </text>
        <g
          v-for="tick in ticks"
          :key="tick"
          :transform="`translate(0, ${(1 - tick / 100) * plotHeight})`"
        >
          <line
            :x1="left"
            :x2="width - right"
            :stroke="tick === 0 ? '#a7adb4' : '#e0e3e7'"
            :class="tick === 0 ? 'plot-axis' : 'plot-grid'"
          />
          <text
            :x="left - 9"
            y="4"
            text-anchor="end"
            fill="#5f6671"
            font-size="12"
            class="plot-muted"
          >
            {{ tick }}
          </text>
        </g>

        <g
          v-for="group in row.groups"
          :key="group.id"
          :transform="`translate(${group.x}, 0)`"
        >
          <title>{{ group.name }}</title>
          <g
            v-for="bar in group.bars"
            :key="bar.key"
            :transform="`translate(${bar.x}, 0)`"
          >
            <rect
              x="-18"
              :y="plotHeight - bar.height"
              width="36"
              :height="bar.height"
              :fill="bar.color"
            />
            <text
              :y="plotHeight - bar.height - 7"
              text-anchor="middle"
              font-size="11.5"
              class="plot-text"
            >
              {{ bar.label }}
            </text>
          </g>
          <text text-anchor="middle" font-size="14" class="plot-text">
            <tspan
              v-for="(label, index) in group.labels"
              :key="index"
              x="0"
              :y="plotHeight + 23 + index * 19"
            >
              {{ label }}
            </tspan>
          </text>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.comparison-drawing {
  max-height: min(68vh, 510px);
  overflow: auto;
}
.comparison-drawing svg {
  display: block;
  width: 100%;
  min-width: 585px;
  height: auto;
}
.plot-background {
  fill: var(--surface);
}
.plot-text {
  fill: var(--text);
}
.plot-muted {
  fill: var(--secondary);
}
.plot-axis {
  stroke: var(--muted);
}
.plot-grid {
  stroke: var(--line);
}
</style>
