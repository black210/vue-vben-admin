<script setup lang="ts">
import { computed } from 'vue';

import { useAntdDesignTokens } from '@vben/hooks';
import { usePreferences } from '@vben/preferences';

import {
  App as AntApp,
  ConfigProvider,
  StyleProvider,
  theme,
} from 'antdv-next';
import zhCN from 'antdv-next/dist/locale/zh_CN';

const { isDark } = usePreferences();
const { tokens } = useAntdDesignTokens();
const tokenTheme = computed(() => ({
  algorithm: [
    isDark.value ? theme.darkAlgorithm : theme.defaultAlgorithm,
    theme.compactAlgorithm,
  ],
  token: tokens,
}));
</script>

<template>
  <StyleProvider layer>
    <ConfigProvider :locale="zhCN" :theme="tokenTheme">
      <AntApp><RouterView /></AntApp>
    </ConfigProvider>
  </StyleProvider>
</template>
