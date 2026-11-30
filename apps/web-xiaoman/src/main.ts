import { initPreferences } from '@vben/preferences';
import { unmountGlobalLoading } from '@vben/utils';

import { overridesPreferences } from './preferences';

async function initialize() {
  const namespace = 'xiaoman-vben-initial-v1';
  await initPreferences({ namespace, overrides: overridesPreferences });
  const { bootstrap } = await import('./bootstrap');
  await bootstrap(namespace);
  unmountGlobalLoading();
}

void initialize().catch((error: unknown) => {
  console.error(error);
  unmountGlobalLoading();
  const root = document.querySelector('#app');
  if (root) root.textContent = '页面加载失败，请刷新重试。';
});
