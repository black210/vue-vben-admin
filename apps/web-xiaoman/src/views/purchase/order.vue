<script setup lang="ts">
import type {
  DraftEnvelope,
  FieldError,
  PurchaseOrder,
  PurchaseRow,
} from './model';

import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue';
import { onBeforeRouteLeave } from 'vue-router';

import { Alert, Button, message, Modal, Tag } from 'antdv-next';

import LookupCell from './lookup-cell.vue';
import {
  auditRows,
  cloneOrder,
  deleteRows,
  deliveries,
  fingerprint,
  newOrder,
  newRow,
  products,
  quantityTotals,
  readDraft,
  STORAGE_KEY,
  suppliers,
  validateOrder,
} from './model';

import './purchase.css';

defineOptions({ name: 'PurchaseOrder' });

let restored: DraftEnvelope | null = null;
let initialError = '';
try {
  restored = readDraft(localStorage.getItem(STORAGE_KEY));
} catch {
  initialError = '本地暂存无法读取，已显示示例单。原暂存内容尚未覆盖。';
}

const order = ref<PurchaseOrder>(restored?.order || newOrder(true));
const savedSnapshot = ref(restored?.savedSnapshot || null);
const savedAt = ref(restored?.savedAt || null);
const updatedAt = ref(restored?.updatedAt || '');
const storageError = ref(initialError);
const recoveryRequired = ref(!!initialError);
const selected = ref<string[]>([]);
const errors = ref<FieldError[]>([]);
const viewer = ref<HTMLElement>();
const sheet = ref<HTMLElement>();
const dateInput = ref<HTMLInputElement>();
const confirmation = ref<null | {
  title: string;
  content: string;
  ok: string;
  danger?: boolean;
  run: () => void;
  cancel?: () => void;
}>(null);
let confirmationTrigger: HTMLElement | null = null;
let persistTimer: ReturnType<typeof setTimeout> | undefined;
const editable = [
  'productId',
  'supplierId',
  'place',
  'deliveryId',
  'arrivalDate',
  'quantity',
  'price',
  'averageWeight',
  'remark',
];

const dirty = computed(() => fingerprint(order.value) !== savedSnapshot.value);
const audited = computed(
  () => order.value.rows.filter((row) => row.audit).length,
);
const headerLocked = computed(() => audited.value > 0);
const totals = computed(() => quantityTotals(order.value.rows));
const selectedRows = computed(() =>
  order.value.rows.filter((row) => selected.value.includes(row.id)),
);
const approvalCount = computed(
  () => selectedRows.value.filter((row) => !row.audit).length,
);
const revokeCount = computed(
  () => selectedRows.value.filter((row) => row.audit).length,
);
const allSelected = computed(
  () =>
    order.value.rows.length > 0 &&
    selected.value.length === order.value.rows.length,
);
const state = computed(() => {
  if (savedSnapshot.value === null) return { label: '草稿', color: 'default' };
  if (dirty.value) return { label: '有修改', color: 'orange' };
  if (audited.value === order.value.rows.length)
    return { label: '全部审核', color: 'green' };
  if (audited.value > 0) return { label: '部分审核', color: 'blue' };
  return { label: '未审核', color: 'blue' };
});

function envelope(
  next = order.value,
  snapshot = savedSnapshot.value,
  saveTime = savedAt.value,
): DraftEnvelope {
  return {
    version: 1,
    order: cloneOrder(next),
    savedSnapshot: snapshot,
    savedAt: saveTime,
    updatedAt: new Date().toISOString(),
  };
}

function persist(record: DraftEnvelope) {
  if (recoveryRequired.value) throw new Error('请先处理无法读取的原暂存');
  localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  updatedAt.value = record.updatedAt;
  storageError.value = '';
}

function persistDraft() {
  if (recoveryRequired.value) return;
  try {
    persist(envelope());
  } catch {
    storageError.value =
      '暂存失败，当前内容仍在页面中。请检查浏览器存储空间并重新保存。';
  }
}

watch(
  order,
  () => {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(persistDraft, 250);
  },
  { deep: true },
);

function showConfirmation(
  title: string,
  content: string,
  ok: string,
  run: () => void,
  danger = false,
  cancel?: () => void,
) {
  confirmationTrigger =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  confirmation.value = { title, content, ok, run, danger, cancel };
}
function cancelConfirmation() {
  const cancel = confirmation.value?.cancel;
  confirmation.value = null;
  cancel?.();
}
function acceptConfirmation() {
  const run = confirmation.value?.run;
  confirmation.value = null;
  run?.();
}
function restoreConfirmationFocus() {
  if (confirmationTrigger?.isConnected) confirmationTrigger.focus();
}

function fieldError(rowId: string, field: string) {
  return errors.value.find(
    (error) => error.rowId === rowId && error.field === field,
  )?.message;
}

function cellElement(rowId: string, field: string) {
  const cell = [
    ...(sheet.value?.querySelectorAll<HTMLElement>('[data-grid-cell]') || []),
  ].find(
    (element) =>
      element.dataset.row === rowId && element.dataset.field === field,
  );
  return cell?.querySelector<HTMLInputElement>('input:not(:disabled)');
}

async function focusCell(rowId: string, field: string) {
  await nextTick();
  const input = cellElement(rowId, field);
  if (!input) return;
  input.focus({ preventScroll: true });
  input.select();
  input.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (field === 'productId' || !viewer.value) return;
  const bounds = input.getBoundingClientRect();
  const container = viewer.value.getBoundingClientRect();
  const fixedWidth =
    Number.parseFloat(getComputedStyle(viewer.value).scrollPaddingLeft) || 0;
  const safeLeft = container.left + fixedWidth;
  if (bounds.left < safeLeft)
    viewer.value.scrollLeft -= safeLeft - bounds.left + 8;
  else if (bounds.right > container.right - 8)
    viewer.value.scrollLeft += bounds.right - container.right + 16;
}

function checkOrder() {
  errors.value = validateOrder(order.value);
  const first = errors.value[0];
  if (!first) return true;
  if (first.rowId) void focusCell(first.rowId, first.field);
  else if (first.field === 'date') dateInput.value?.focus();
  message.warning(first.message);
  return false;
}

function save() {
  if (!checkOrder()) return;
  const snapshot = fingerprint(order.value);
  const at = new Date().toISOString();
  try {
    persist(envelope(order.value, snapshot, at));
    savedSnapshot.value = snapshot;
    savedAt.value = at;
    message.success('采购单已保存到本机');
  } catch {
    storageError.value = '保存失败，单据仍未保存。请检查浏览器存储后重试。';
    message.error(storageError.value);
  }
}

function updateProduct(row: PurchaseRow, productId: string) {
  if (row.audit) return;
  row.productId = productId;
  row.averageWeight =
    products.find((item) => item.id === productId)?.average || '';
}

async function addRow(afterId?: string) {
  const row = newRow();
  const index = afterId
    ? order.value.rows.findIndex((item) => item.id === afterId) + 1
    : order.value.rows.length;
  order.value.rows.splice(index, 0, row);
  await focusCell(row.id, 'productId');
}

function copyRow(row: PurchaseRow) {
  const copy: PurchaseRow = {
    ...JSON.parse(JSON.stringify(row)),
    id: crypto.randomUUID(),
    audit: null,
  };
  const index = order.value.rows.findIndex((item) => item.id === row.id);
  order.value.rows.splice(index + 1, 0, copy);
  message.success('已复制明细，复制行未审核');
  void focusCell(copy.id, 'productId');
}

function requestDelete(ids: string[]) {
  if (ids.length === 0) return;
  if (order.value.rows.some((row) => ids.includes(row.id) && row.audit)) {
    message.warning('已审核明细不能删除，请先撤销审核');
    return;
  }
  showConfirmation(
    '删除采购明细',
    `确定删除选中的 ${ids.length} 条明细吗？这些明细将从当前采购单移除。`,
    '确定删除',
    () => {
      order.value = deleteRows(order.value, ids);
      selected.value = selected.value.filter((id) => !ids.includes(id));
      errors.value = [];
    },
    true,
  );
}

function approve(action: 'approve' | 'revoke') {
  if (dirty.value || !savedSnapshot.value) {
    message.warning('请先保存当前单据，再进行审核或撤审');
    return;
  }
  const count = action === 'approve' ? approvalCount.value : revokeCount.value;
  if (!count) return;
  showConfirmation(
    action === 'approve' ? '审核采购明细' : '撤销明细审核',
    action === 'approve'
      ? `审核选中的 ${count} 条未审核明细？审核后这些明细将锁定。`
      : `撤销选中的 ${count} 条已审核明细？撤审后可继续编辑。`,
    action === 'approve' ? '确认审核' : '确认撤审',
    () => {
      try {
        const next = auditRows(
          order.value,
          selected.value,
          action,
          new Date().toISOString(),
        );
        const snapshot = fingerprint(next);
        const at = new Date().toISOString();
        persist(envelope(next, snapshot, at));
        savedSnapshot.value = snapshot;
        savedAt.value = at;
        order.value = next;
        selected.value = [];
        message.success(
          action === 'approve'
            ? `已审核 ${count} 条明细`
            : `已撤销 ${count} 条明细的审核`,
        );
      } catch (error) {
        message.error(
          error instanceof Error ? error.message : '操作保存失败，原状态已保留',
        );
      }
    },
  );
}

function startNew() {
  const run = () => {
    const next = newOrder();
    try {
      persist(envelope(next, null, null));
      savedSnapshot.value = null;
      savedAt.value = null;
      order.value = next;
      selected.value = [];
      errors.value = [];
      const firstRow = next.rows[0];
      if (firstRow) void focusCell(firstRow.id, 'productId');
    } catch {
      message.error('无法建立新单，请先处理本地存储问题');
    }
  };
  if (dirty.value)
    showConfirmation(
      '还有未保存的内容',
      '继续新增会放弃当前未保存的修改。你也可以取消，保存后再新增。',
      '放弃并新增',
      run,
      true,
    );
  else run();
}

function recoverStorage() {
  showConfirmation(
    '重建本地暂存',
    '将原始暂存备份后，用页面上的当前内容建立新暂存。',
    '备份并重建',
    () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw)
          localStorage.setItem(`${STORAGE_KEY}-backup-${Date.now()}`, raw);
        recoveryRequired.value = false;
        persist(envelope());
        message.success('原暂存已备份，当前内容可以继续保存');
      } catch {
        recoveryRequired.value = true;
        message.error('重建失败，原暂存保留，请检查浏览器存储空间');
      }
    },
  );
}

function toggleRow(id: string, checked: boolean) {
  selected.value = checked
    ? [...new Set([...selected.value, id])]
    : selected.value.filter((item) => item !== id);
}

function move(rowId: string, field: string, key: string) {
  let rowIndex = order.value.rows.findIndex((row) => row.id === rowId);
  let column = editable.indexOf(field);
  if (rowIndex < 0 || column < 0) return;
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    const step = key === 'ArrowUp' ? -1 : 1;
    do {
      rowIndex += step;
    } while (order.value.rows[rowIndex]?.audit);
    const row = order.value.rows[rowIndex];
    if (row) void focusCell(row.id, field);
    return;
  }
  const step = key === 'ArrowLeft' ? -1 : 1;
  column += step;
  if (column < 0) {
    rowIndex -= 1;
    column = editable.length - 1;
  }
  if (column >= editable.length) {
    rowIndex += 1;
    column = 0;
  }
  while (order.value.rows[rowIndex]?.audit) rowIndex += step;
  const row = order.value.rows[rowIndex];
  const nextField = editable[column];
  if (row && nextField) void focusCell(row.id, nextField);
  else if (key === 'Enter' && rowIndex >= order.value.rows.length)
    void addRow();
}

function gridKey(event: KeyboardEvent) {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey)
    return;
  const target = event.target as HTMLElement;
  const cell = target.closest<HTMLElement>('[data-grid-cell]');
  if (
    !cell ||
    target.tagName !== 'INPUT' ||
    !['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'Enter'].includes(
      event.key,
    )
  )
    return;
  event.preventDefault();
  const { row, field } = cell.dataset;
  if (row && field) move(row, field, event.key);
}

function shortcut(event: KeyboardEvent) {
  if (event.isComposing || confirmation.value) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    save();
  } else if (event.key === 'F2') {
    event.preventDefault();
    void addRow();
  }
}

function beforeUnload(event: BeforeUnloadEvent) {
  persistDraft();
  if (dirty.value) {
    event.preventDefault();
    event.returnValue = '';
  }
}

function formatTime(value: null | string, includeDate = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    ...(includeDate ? ({ month: '2-digit', day: '2-digit' } as const) : {}),
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

onMounted(() => {
  document.addEventListener('keydown', shortcut);
  window.addEventListener('beforeunload', beforeUnload);
  if (!restored && !recoveryRequired.value) persistDraft();
});
onBeforeUnmount(() => {
  clearTimeout(persistTimer);
  persistDraft();
  document.removeEventListener('keydown', shortcut);
  window.removeEventListener('beforeunload', beforeUnload);
});
onBeforeRouteLeave(() => {
  if (!dirty.value) return true;
  return new Promise<boolean>((resolve) => {
    showConfirmation(
      '采购单还有未保存的修改',
      '确定离开吗？本机草稿会保留。',
      '确认离开',
      () => resolve(true),
      false,
      () => resolve(false),
    );
  });
});
</script>

<template>
  <main ref="sheet" class="xm-purchase" @keydown="gridKey">
    <section class="xm-document" aria-label="采购单">
      <div class="xm-toolbar">
        <div class="xm-toolbar-actions">
          <Button
            v-if="dirty"
            type="primary"
            :disabled="recoveryRequired"
            @click="save"
          >
            <span>保存</span><kbd>⌘ S</kbd>
          </Button>
          <Button @click="startNew">继续新增</Button>
          <Button
            v-if="!dirty && approvalCount"
            type="primary"
            @click="approve('approve')"
          >
            审核选中行
            <span class="xm-count">{{ approvalCount }}</span>
          </Button>
          <Button v-if="!dirty && revokeCount" @click="approve('revoke')">
            撤销审核 <span class="xm-count">{{ revokeCount }}</span>
          </Button>
        </div>
        <div class="xm-toolbar-status">
          <span
            class="xm-save-dot"
            :class="[{ warning: storageError || dirty }]"
          ></span>{{
            storageError
              ? '暂存异常'
              : dirty
                ? '未保存'
                : `已保存 ${formatTime(savedAt)}`
          }}
        </div>
      </div>

      <div class="xm-document-heading">
        <div class="xm-document-eyebrow">采购管理 / 采购制单</div>
        <div class="xm-document-title">
          <h1>采购单</h1>
          <Tag :color="state.color">{{ state.label }}</Tag>
        </div>
        <span class="xm-document-subtitle">采购预约与明细录入</span>
      </div>

      <Alert
        v-if="storageError"
        class="xm-alert"
        type="warning"
        show-icon
        :message="storageError"
      >
        <template v-if="recoveryRequired" #action>
          <Button size="small" @click="recoverStorage"> 处理原暂存 </Button>
        </template>
      </Alert>
      <Alert
        v-if="errors.length"
        class="xm-alert"
        type="error"
        show-icon
        :message="`还有 ${errors.length} 处需要填写或修正：${errors[0]?.message}`"
      />

      <div class="xm-order-fields">
        <label class="xm-number-field"><span>采购单号</span><input :value="order.number" readonly aria-label="采购单号" /></label>
        <label class="xm-date-field"><span>采购日期 <b>*</b></span><input
            ref="dateInput"
            v-model="order.date"
            type="date"
            :disabled="headerLocked"
            aria-label="采购日期"
        /></label>
        <label class="xm-buyer-field"><span>采购员 <b>*</b></span><select
            v-model="order.buyer"
            :disabled="headerLocked"
            aria-label="采购员"
          >
            <option>周明月</option>
            <option>沈嘉禾</option>
            <option>陈晓宁</option>
          </select></label>
        <span v-if="headerLocked" class="xm-header-lock">已有审核明细，表头已锁定</span>
        <label class="xm-order-remark"><span>整单备注</span><input
            v-model="order.remark"
            :disabled="headerLocked"
            maxlength="500"
            placeholder="填写采购安排、到货要求等备注"
            aria-label="整单备注"
        /></label>
      </div>

      <div class="xm-detail-heading">
        <div class="xm-detail-title">
          <span>采购明细</span><span class="xm-line-count">{{ order.rows.length }} 条</span><Button size="small" @click="addRow()">
            <span class="xm-plus">＋</span>新增行 <kbd>F2</kbd>
</Button><Button
            v-if="selected.length"
            size="small"
            danger
            @click="requestDelete(selected)"
          >
            删除选中 {{ selected.length }} 行
          </Button>
        </div>
        <span class="xm-grid-help">方向键换格<span>·</span>Enter 选择 / 下一格</span>
      </div>

      <div
        ref="viewer"
        class="xm-table-scroll"
        aria-label="采购明细表格，可横向滚动"
      >
        <table class="xm-order-table">
          <colgroup>
            <col style="width: 38px" />
            <col style="width: 40px" />
            <col style="width: 224px" />
            <col style="width: 192px" />
            <col style="width: 118px" />
            <col style="width: 150px" />
            <col style="width: 140px" />
            <col style="width: 100px" />
            <col style="width: 70px" />
            <col style="width: 100px" />
            <col style="width: 100px" />
            <col style="width: 86px" />
            <col style="width: 142px" />
            <col style="width: 210px" />
            <col style="width: 100px" />
          </colgroup>
          <thead>
            <tr>
              <th class="xm-fixed xm-check">
                <input
                  type="checkbox"
                  :checked="allSelected"
                  :indeterminate="selected.length > 0 && !allSelected"
                  aria-label="全选采购明细"
                  @change="
                    selected = ($event.target as HTMLInputElement).checked
                      ? order.rows.map((row) => row.id)
                      : []
                  "
                />
              </th>
              <th class="xm-fixed xm-sequence">#</th>
              <th class="xm-fixed xm-product">产品 <b>*</b></th>
              <th>供应商 <b>*</b></th>
              <th>采购地</th>
              <th>配送方式</th>
              <th>到货日期 <b>*</b></th>
              <th class="xm-numeric">数量 <b>*</b></th>
              <th>计量单位</th>
              <th class="xm-numeric">单价</th>
              <th class="xm-numeric">均重(kg)</th>
              <th>状态</th>
              <th>审核信息</th>
              <th>备注</th>
              <th class="xm-actions-cell">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, index) in order.rows"
              :key="row.id"
              :class="{
                'is-checked': selected.includes(row.id),
                'is-audited': row.audit,
              }"
            >
              <td class="xm-fixed xm-check">
                <input
                  type="checkbox"
                  :checked="selected.includes(row.id)"
                  :aria-label="`选择第${index + 1}行`"
                  @change="
                    toggleRow(
                      row.id,
                      ($event.target as HTMLInputElement).checked,
                    )
                  "
                />
              </td>
              <td class="xm-fixed xm-sequence">{{ index + 1 }}</td>
              <td
                class="xm-fixed xm-product"
                data-grid-cell
                :data-row="row.id"
                data-field="productId"
                :title="fieldError(row.id, 'productId')"
              >
                <LookupCell
                  :model-value="row.productId"
                  :options="products"
                  :label="`第${index + 1}行产品`"
                  :disabled="!!row.audit"
                  :invalid="!!fieldError(row.id, 'productId')"
                  placeholder="输入产品名称 / 助记码"
                  @update:model-value="updateProduct(row, $event)"
                  @commit="move(row.id, 'productId', 'Enter')"
                />
              </td>
              <td
                data-grid-cell
                :data-row="row.id"
                data-field="supplierId"
                :title="fieldError(row.id, 'supplierId')"
              >
                <LookupCell
                  v-model="row.supplierId"
                  :options="suppliers"
                  :label="`第${index + 1}行供应商`"
                  :disabled="!!row.audit"
                  :invalid="!!fieldError(row.id, 'supplierId')"
                  placeholder="输入供应商名称 / 助记码"
                  @commit="move(row.id, 'supplierId', 'Enter')"
                />
              </td>
              <td data-grid-cell :data-row="row.id" data-field="place">
                <input
                  v-model="row.place"
                  :disabled="!!row.audit"
                  :aria-label="`第${index + 1}行采购地`"
                  maxlength="80"
                  placeholder="采购地"
                />
              </td>
              <td data-grid-cell :data-row="row.id" data-field="deliveryId">
                <LookupCell
                  v-model="row.deliveryId"
                  :options="deliveries"
                  :label="`第${index + 1}行配送方式`"
                  :disabled="!!row.audit"
                  compact
                  @commit="move(row.id, 'deliveryId', 'Enter')"
                />
              </td>
              <td data-grid-cell :data-row="row.id" data-field="arrivalDate">
                <input
                  v-model="row.arrivalDate"
                  type="date"
                  :disabled="!!row.audit"
                  :aria-label="`第${index + 1}行到货日期`"
                  :aria-invalid="!!fieldError(row.id, 'arrivalDate')"
                  :title="fieldError(row.id, 'arrivalDate')"
                />
              </td>
              <td
                v-for="field in ['quantity'] as const"
                :key="field"
                class="xm-numeric"
                data-grid-cell
                :data-row="row.id"
                :data-field="field"
              >
                <input
                  v-model="row[field]"
                  inputmode="decimal"
                  :disabled="!!row.audit"
                  :aria-label="`第${index + 1}行数量`"
                  :aria-invalid="!!fieldError(row.id, field)"
                  :title="fieldError(row.id, field)"
                  maxlength="24"
                  placeholder="0"
                />
              </td>
              <td class="xm-unit-cell">
                {{
                  products.find((product) => product.id === row.productId)
                    ?.unit || '—'
                }}
              </td>
              <td
                v-for="field in ['price', 'averageWeight'] as const"
                :key="field"
                class="xm-numeric"
                data-grid-cell
                :data-row="row.id"
                :data-field="field"
              >
                <input
                  v-model="row[field]"
                  inputmode="decimal"
                  :disabled="!!row.audit"
                  :aria-label="`第${index + 1}行${field === 'price' ? '单价' : '均重'}`"
                  :aria-invalid="!!fieldError(row.id, field)"
                  :title="fieldError(row.id, field)"
                  maxlength="24"
                  placeholder="—"
                />
              </td>
              <td>
                <Tag :color="row.audit ? 'green' : undefined">
                  {{ row.audit ? '已审核' : '未审核' }}
                </Tag>
              </td>
              <td class="xm-audit-info">
                <template v-if="row.audit">
                  <span>{{ row.audit.by }}</span><small>{{
                    formatTime(row.audit.at, true)
                  }}</small>
</template><span v-else class="xm-muted">—</span>
              </td>
              <td data-grid-cell :data-row="row.id" data-field="remark">
                <input
                  v-model="row.remark"
                  :disabled="!!row.audit"
                  :aria-label="`第${index + 1}行备注`"
                  maxlength="300"
                  placeholder="补充说明"
                />
              </td>
              <td class="xm-actions-cell">
                <button
                  type="button"
                  :aria-label="`复制第${index + 1}行`"
                  @click="copyRow(row)"
                >
                  复制
</button><button
                  type="button"
                  class="danger"
                  :disabled="!!row.audit"
                  :aria-label="`删除第${index + 1}行`"
                  @click="requestDelete([row.id])"
                >
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!order.rows.length" class="xm-empty">
          <span>还没有采购明细</span>
          <p>新增一行，开始填写产品和供应商。</p>
          <Button type="primary" @click="addRow()">新增明细</Button>
        </div>
      </div>

      <footer class="xm-summary">
        <div class="xm-summary-main">
          <strong>合计</strong><span>明细 {{ order.rows.length }} 条</span><span>已审 {{ audited }} 条</span><i></i><span class="xm-summary-label">分单位数量</span><span v-for="total in totals" :key="total.unit" class="xm-total"><strong>{{ total.value }}</strong>{{ total.unit }}</span><span v-if="!totals.length" class="xm-muted">—</span>
        </div>
        <span class="xm-autosave">{{
          recoveryRequired
            ? '原暂存待处理'
            : storageError
              ? '本地暂存异常'
              : updatedAt
                ? `草稿暂存于 ${formatTime(updatedAt)}`
                : '草稿准备中'
        }}</span>
      </footer>
    </section>
    <div class="xm-page-footer">
      <span>嘉兴小满食品科技有限公司</span><span>本机示例单据 · 审核仅用于界面演示</span>
    </div>
    <Modal
      :open="!!confirmation"
      :title="confirmation?.title"
      :ok-text="confirmation?.ok"
      cancel-text="取消"
      :ok-button-props="{ danger: confirmation?.danger }"
      :after-close="restoreConfirmationFocus"
      @ok="acceptConfirmation"
      @cancel="cancelConfirmation"
    >
      <p>{{ confirmation?.content }}</p>
    </Modal>
  </main>
</template>
