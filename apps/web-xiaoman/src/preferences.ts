import { defineOverridesPreferences } from '@vben/preferences';

export const overridesPreferences = defineOverridesPreferences({
  app: {
    name: '小满业务平台',
    defaultHomePath: '/purchase/order',
    enableCheckUpdates: false,
    enableCopyPreferences: false,
    compact: true,
    locale: 'zh-CN',
    timezone: 'Asia/Shanghai',
  },
  logo: { source: '/xiaoman.svg' },
  sidebar: { width: 216, collapsedButton: true },
  theme: { mode: 'light', fontSize: 14 },
  copyright: { enable: false, settingShow: false },
  widget: {
    notification: false,
    lockScreen: false,
    logoutButtonPosition: 'none',
    languageToggle: false,
    timezone: false,
  },
  shortcutKeys: { globalLockScreen: false, globalLogout: false },
});
