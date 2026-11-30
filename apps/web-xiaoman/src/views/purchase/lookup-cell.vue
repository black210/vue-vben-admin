<script setup lang="ts">
import type { CatalogItem } from './model';

import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
} from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    options: CatalogItem[];
    label: string;
    placeholder?: string;
    disabled?: boolean;
    compact?: boolean;
    invalid?: boolean;
  }>(),
  { placeholder: '输入搜索，Enter 选择' },
);
const emit = defineEmits<{ 'update:modelValue': [string]; commit: [] }>();
const id = useId();
const input = ref<HTMLInputElement>();
const panel = ref<HTMLElement>();
const opened = ref(false);
const query = ref('');
const active = ref(0);
const position = ref({ left: '0px', top: '0px', width: '360px' });
const selected = computed(() =>
  props.options.find((option) => option.id === props.modelValue),
);
const matches = computed(() => {
  const search = query.value.trim().toLocaleLowerCase();
  return props.options.filter((option) =>
    `${option.name} ${option.code} ${option.mnemonic}`
      .toLocaleLowerCase()
      .includes(search),
  );
});
const displayValue = computed(() =>
  opened.value ? query.value : selected.value?.name || '',
);

function placePanel() {
  if (!opened.value || !input.value) return;
  const bounds = input.value.getBoundingClientRect();
  const width = Math.min(props.compact ? 230 : 420, window.innerWidth - 24);
  const height = Math.min(310, 94 + matches.value.length * 45);
  const below = window.innerHeight - bounds.bottom;
  position.value = {
    left: `${Math.max(12, Math.min(bounds.left, window.innerWidth - width - 12))}px`,
    top: `${below >= height + 12 ? bounds.bottom + 6 : Math.max(12, bounds.top - height - 6)}px`,
    width: `${width}px`,
  };
}

function open(clear = true) {
  if (props.disabled) return;
  query.value = clear ? '' : query.value;
  active.value = Math.max(
    0,
    matches.value.findIndex((option) => option.id === props.modelValue),
  );
  opened.value = true;
  void nextTick(placePanel);
}

function close() {
  opened.value = false;
  query.value = '';
}

function choose(option: CatalogItem) {
  emit('update:modelValue', option.id);
  close();
  emit('commit');
}

function handleInput(event: Event) {
  query.value = (event.target as HTMLInputElement).value;
  active.value = 0;
  if (!opened.value) open(false);
  void nextTick(placePanel);
}

function handleKey(event: KeyboardEvent) {
  if (event.isComposing) return;
  if (!opened.value) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      open();
    }
    return;
  }
  if (
    [
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'Enter',
      'Escape',
    ].includes(event.key)
  )
    event.stopPropagation();
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    active.value = Math.max(
      0,
      Math.min(matches.value.length - 1, active.value + step),
    );
    void nextTick(() =>
      panel.value
        ?.querySelector('[data-active="true"]')
        ?.scrollIntoView({ block: 'nearest' }),
    );
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const option = matches.value[active.value];
    if (option) choose(option);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    close();
  } else if (event.key === 'Tab') close();
}

function outside(event: PointerEvent) {
  const target = event.target as Node;
  if (
    !input.value?.parentElement?.contains(target) &&
    !panel.value?.contains(target)
  )
    close();
}
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) close();
  },
);
onMounted(() => {
  document.addEventListener('pointerdown', outside);
  window.addEventListener('resize', placePanel);
  document.addEventListener('scroll', placePanel, true);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', outside);
  window.removeEventListener('resize', placePanel);
  document.removeEventListener('scroll', placePanel, true);
});
</script>

<template>
  <div class="xm-lookup" :class="{ 'is-invalid': invalid }">
    <input
      ref="input"
      :value="displayValue"
      :disabled="disabled"
      :placeholder="placeholder"
      :aria-label="label"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="opened"
      :aria-controls="`${id}-list`"
      :aria-activedescendant="
        opened && matches[active] ? `${id}-${active}` : undefined
      "
      :aria-invalid="invalid || undefined"
      autocomplete="off"
      @input="handleInput"
      @keydown="handleKey"
      @blur="close"
      @focus="($event.target as HTMLInputElement).select()"
      @click="compact && open()"
    />
    <button
      v-if="!disabled"
      class="xm-lookup-arrow"
      tabindex="-1"
      type="button"
      :aria-label="`展开${label}`"
      @mousedown.prevent
      @click="
        input?.focus();
        opened ? close() : open();
      "
    >
      ⌄
    </button>
    <Teleport to="body">
      <div
        v-if="opened"
        ref="panel"
        class="xm-lookup-panel"
        :style="position"
        @mousedown.prevent
      >
        <div class="xm-lookup-heading">
          {{ compact ? '配送方式' : '按名称、编号或助记码选择'
          }}<span>{{ matches.length }} 项</span>
        </div>
        <div
          :id="`${id}-list`"
          class="xm-lookup-options"
          role="listbox"
          :aria-label="label"
        >
          <div v-if="!matches.length" class="xm-lookup-empty">
            没有匹配项，请换个关键词
          </div>
          <button
            v-for="(option, index) in matches"
            :id="`${id}-${index}`"
            :key="option.id"
            type="button"
            role="option"
            tabindex="-1"
            :aria-selected="option.id === modelValue"
            :data-active="index === active"
            :class="{
              active: index === active,
              selected: option.id === modelValue,
            }"
            @mouseenter="active = index"
            @click="choose(option)"
          >
            <span class="xm-option-main"><strong>{{ option.name }}</strong><small v-if="!compact">{{ option.code }}<span>·</span>{{ option.mnemonic }}</small></span>
            <span v-if="option.unit" class="xm-option-unit">{{
              option.unit
            }}</span>
            <span class="xm-option-check">{{
              option.id === modelValue ? '✓' : ''
            }}</span>
          </button>
        </div>
        <div v-if="!compact" class="xm-lookup-hint">
          ↑ ↓ 选择<span>Enter 确认</span><span>Esc 取消</span>
        </div>
      </div>
    </Teleport>
  </div>
</template>
