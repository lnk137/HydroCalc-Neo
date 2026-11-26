<script setup lang="ts">
import { computed, ref } from "vue";
import AnalysisNameDialog from "../components/AnalysisNameDialog.vue";
import ComparisonChart from "../components/ComparisonChart.vue";
import Icon from "../components/Icon.vue";
import { comparisonMetrics, comparisonValue } from "../comparison";
import { t } from "../i18n";
import { analysisName, date, format, imageUrl, report, state } from "../state";
import type { Analysis } from "../types";

const chart = ref<InstanceType<typeof ComparisonChart>>();
const nameDialog = ref<InstanceType<typeof AnalysisNameDialog>>();
const selected = ref<string[]>([]);
const generated = ref<string[]>([]);
const exporting = ref(false);

// 视图从历史读取已完成记录。同一名称可以用于不同记录，选择始终按 ID。
const records = computed(() =>
  state.history.filter((record) => record.status === "completed"),
);
const byId = computed(
  () => new Map(records.value.map((record) => [record.id, record])),
);
const chosen = computed(() =>
  selected.value.filter((id) => byId.value.has(id)),
);
const displayed = computed(() => {
  // 保留点击生成时的图片顺序，同时同步当前记录的展示名称。
  const entries: Analysis[] = [];
  for (const id of generated.value) {
    const record = byId.value.get(id);
    if (record) entries.push(record);
  }
  return entries;
});
const allSelected = computed(
  () =>
    records.value.length > 0 && chosen.value.length === records.value.length,
);
const needsUpdate = computed(() => {
  if (displayed.value.length !== chosen.value.length) return true;
  return displayed.value.some(
    (record, index) => record.id !== chosen.value[index],
  );
});

function toggleAll() {
  // 全选使用列表顺序，逐项选择按勾选顺序出图。
  selected.value = allSelected.value
    ? []
    : records.value.map((record) => record.id);
}

function generateChart() {
  if (!chosen.value.length) return;
  generated.value = [...chosen.value];
  // 从长列表返回图表位置，方便核对本次生成的结果。
  window.scrollTo({
    top: 0,
  });
}

async function download() {
  // 已更改勾选时等用户重新生成，避免导出一张与勾选项不一致的旧图。
  if (exporting.value || needsUpdate.value || !chart.value) return;
  exporting.value = true;
  try {
    await chart.value.exportPng();
  } catch (error) {
    report(error);
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <div class="page implication-page">
    <header class="page-header">
      <h1>{{ t("nav.implication") }}</h1>
      <div v-if="records.length" class="header-actions">
        <button
          v-if="displayed.length"
          class="button"
          :class="{ primary: !needsUpdate }"
          :disabled="exporting || needsUpdate"
          :title="needsUpdate ? t('comparison.update') : undefined"
          @click="download"
        >
          <span v-if="exporting" class="spinner small-spinner"></span>
          <Icon v-else name="download" :size="16" />
          {{ exporting ? t("export.busy") : t("comparison.export") }}
        </button>
        <button
          v-if="!displayed.length || needsUpdate"
          class="button primary"
          :disabled="!chosen.length || exporting"
          @click="generateChart"
        >
          <Icon name="bars" :size="17" />
          {{
            displayed.length ? t("comparison.update") : t("comparison.generate")
          }}
        </button>
      </div>
    </header>

    <section v-if="displayed.length" class="panel comparison-figure">
      <div class="panel-heading">
        <h2>{{ t("comparison.title") }}</h2>
      </div>
      <ComparisonChart ref="chart" :records="displayed" />
    </section>

    <section v-if="records.length" class="panel comparison-records">
      <div class="panel-heading">
        <h2>{{ t("comparison.images") }}</h2>
        <span class="small muted" aria-live="polite">{{
          t("history.selected", { count: chosen.length })
        }}</span>
      </div>
      <div class="history-panel">
        <table class="history-table">
          <thead>
            <tr>
              <th class="check-column" scope="col">
                <input
                  type="checkbox"
                  :checked="allSelected"
                  :indeterminate="chosen.length > 0 && !allSelected"
                  :aria-label="t('history.selectAll')"
                  @change="toggleAll"
                />
              </th>
              <th scope="col">{{ t("history.image") }}</th>
              <th
                v-for="metric in comparisonMetrics"
                :key="metric.key"
                :title="t('metrics.' + metric.key)"
                class="comparison-value"
                scope="col"
              >
                {{ metric.abbreviation }} %
              </th>
              <th scope="col">{{ t("analysis.timestamp") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in records" :key="record.id">
              <td>
                <input
                  :id="'compare-' + record.id"
                  v-model="selected"
                  type="checkbox"
                  :value="record.id"
                  :aria-label="
                    t('history.select', { name: analysisName(record) })
                  "
                />
              </td>
              <td>
                <div class="comparison-image">
                  <label :for="'compare-' + record.id" class="history-name">
                    <img :src="imageUrl(record)" loading="lazy" alt="" />
                    <strong :title="analysisName(record)">{{
                      analysisName(record)
                    }}</strong>
                  </label>
                  <button
                    class="icon-button"
                    :aria-label="
                      t('imageLabel.edit') + ' ' + analysisName(record)
                    "
                    :title="t('imageLabel.edit')"
                    @click="nameDialog?.open(record)"
                  >
                    <Icon name="edit" :size="16" />
                  </button>
                </div>
              </td>
              <td
                v-for="metric in comparisonMetrics"
                :key="metric.key"
                class="comparison-value"
              >
                {{ format(comparisonValue(record, metric.key), 4) }}
              </td>
              <td class="muted">{{ date(record.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-else class="panel library-empty empty-state">
      <span class="empty-symbol"><Icon name="bars" :size="30" /></span>
      <h3>{{ t("comparison.empty") }}</h3>
      <button class="button" @click="state.page = 'analysis'">
        {{ t("nav.analysis") }}
      </button>
    </div>
    <AnalysisNameDialog ref="nameDialog" />
  </div>
</template>

<style scoped>
.implication-page .panel-heading {
  padding: 16px 20px 14px;
}
.comparison-figure {
  margin-bottom: 16px;
}
.comparison-records .history-panel {
  max-height: 380px;
}
.comparison-records .history-table th,
.comparison-records .history-table td {
  padding-top: 9px;
  padding-bottom: 9px;
}
.comparison-records .history-table th {
  position: sticky;
  top: 0;
  z-index: 1;
}
.comparison-records .history-table td:first-child {
  vertical-align: middle;
}
.comparison-image {
  display: flex;
  align-items: center;
  gap: 6px;
}
.comparison-image .history-name {
  cursor: pointer;
  max-width: min(300px, 30vw);
}
.comparison-image img {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
}
.comparison-value {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
