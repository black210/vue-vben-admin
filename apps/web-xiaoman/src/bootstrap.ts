import { createApp } from 'vue';

import { initTippy } from '@vben/common-ui/es/tippy';
import { initStores, useAccessStore, useUserStore } from '@vben/stores';
import '@vben/styles';
import '@vben/styles/antdv-next';

import App from './app.vue';
import { setupI18n } from './locales';
import { menus, router } from './router';

import './style.css';

export async function bootstrap(namespace: string) {
  const app = createApp(App);
  await setupI18n(app);
  await initStores(app, { namespace });
  // 仅建立本地样板的显示上下文，不模拟任何服务器身份或令牌。
  useAccessStore().setAccessMenus(menus);
  useUserStore().setUserInfo({
    userId: 'local-demo',
    username: 'demo-buyer',
    realName: '周明月',
    roles: ['buyer'],
    homePath: '/purchase/order',
    avatar: '/xiaoman.svg',
  });
  initTippy(app);
  app.use(router);
  await router.isReady();
  app.mount('#app');
}
