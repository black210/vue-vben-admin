import type { App } from 'vue';

import { setupI18n as setupCoreI18n } from '@vben/locales';
import { preferences } from '@vben/preferences';

export async function setupI18n(app: App) {
  await setupCoreI18n(app, {
    defaultLocale: 'zh-CN',
    initialLocale: preferences.app.locale,
    missingWarn: false,
  });
}
