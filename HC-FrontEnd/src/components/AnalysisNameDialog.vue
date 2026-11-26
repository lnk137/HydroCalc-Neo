<script setup lang="ts">
import { ref } from "vue";
import { t } from "../i18n";
import { renameAnalysis } from "../state";
import type { Analysis } from "../types";

const dialog = ref<HTMLDialogElement>();
const record = ref<Analysis>();
const label = ref("");
const saving = ref(false);
const error = ref("");

function open(entry: Analysis) {
  // 把本次编辑绑定到独立的记录 ID，重复名称也不会改到另一张图。
  record.value = entry;
  label.value = entry.label || "";
  error.value = "";
  dialog.value?.showModal();
}

async function save() {
  // 提交期间保持对话框打开，失败后保留输入供用户修改。
  if (!record.value || saving.value) return;
  saving.value = true;
  error.value = "";
  try {
    await renameAnalysis(record.value.id, label.value);
    dialog.value?.close();
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : "errors.generic";
  } finally {
    saving.value = false;
  }
}

function preventCancelWhileSaving(event: Event) {
  if (saving.value) event.preventDefault();
}

defineExpose({
  open,
});
</script>

<template>
  <dialog
    ref="dialog"
    class="analysis-name-dialog"
    aria-labelledby="analysis-name-title"
    @cancel="preventCancelWhileSaving"
  >
    <form @submit.prevent="save">
      <h2 id="analysis-name-title">{{ t("imageLabel.edit") }}</h2>
      <input
        v-model="label"
        :aria-label="t('imageLabel.name')"
        :placeholder="record?.name"
        :disabled="saving"
        maxlength="80"
        type="text"
        autofocus
      />
      <p v-if="error" class="name-error" role="alert">{{ t(error) }}</p>
      <div class="header-actions name-actions">
        <button
          class="button"
          type="button"
          :disabled="saving"
          @click="dialog?.close()"
        >
          {{ t("common.cancel") }}
        </button>
        <button class="button primary" :disabled="saving" type="submit">
          <span v-if="saving" class="spinner small-spinner"></span>
          {{ t("imageLabel.save") }}
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.analysis-name-dialog {
  box-sizing: border-box;
  width: min(420px, calc(100vw - 40px));
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 24px;
  color: var(--text);
  background: var(--surface);
}
.analysis-name-dialog::backdrop {
  background: #161a2159;
}
.analysis-name-dialog input {
  margin-top: 14px;
}
.name-actions {
  justify-content: flex-end;
  margin-top: 18px;
}
.name-error {
  margin-top: 8px;
  color: var(--danger);
}
</style>
