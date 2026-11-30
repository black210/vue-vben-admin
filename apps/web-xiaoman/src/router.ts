import type { MenuRecordRaw } from '@vben/types';

import { createRouter, createWebHashHistory } from 'vue-router';

const sections = [
  [
    '采购管理',
    'purchase',
    'lucide:shopping-cart',
    ['采购制单', '采购单列表', '采购预约', '到货登记', '采购结算', '采购退货'],
  ],
  [
    '销售管理',
    'sales',
    'lucide:store',
    ['销售制单', '销售单列表', '销售发货', '销售结算'],
  ],
  [
    '生产管理',
    'production',
    'lucide:factory',
    ['生产计划', '生产投料', '生产入库'],
  ],
  [
    '库存管理',
    'inventory',
    'lucide:warehouse',
    ['库存查询', '入库登记', '出库登记', '库存盘点'],
  ],
  [
    '周转箱与资产',
    'assets',
    'lucide:package',
    ['周转箱库存', '周转箱出入库', '资产档案'],
  ],
  [
    '财务与报表',
    'reports',
    'lucide:chart-no-axes-combined',
    ['采购汇总', '销售汇总', '往来对账'],
  ],
  [
    '基础资料',
    'master',
    'lucide:book-open',
    ['产品档案', '供应商档案', '客户档案', '员工档案'],
  ],
  [
    '系统管理',
    'system',
    'lucide:settings',
    ['用户管理', '角色权限', '操作日志'],
  ],
] as const;

export const menus: MenuRecordRaw[] = sections.map(
  ([name, key, icon, children]) => ({
    name,
    path: `/${key}`,
    icon,
    children: children.map((title, index) => ({
      name: title,
      path:
        key === 'purchase' && index === 0
          ? '/purchase/order'
          : `/${key}/planned-${index}`,
      disabled: !(key === 'purchase' && index === 0),
    })),
  }),
);

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'Root',
      component: () => import('./shell.vue'),
      redirect: '/purchase/order',
      meta: { title: '小满业务平台', hideInBreadcrumb: true },
      children: [
        {
          path: '/purchase/order',
          name: 'PurchaseOrder',
          component: () => import('./views/purchase/order.vue'),
          meta: {
            title: '采购制单',
            icon: 'lucide:file-pen-line',
            affixTab: true,
            keepAlive: true,
          },
        },
        {
          path: '/:pathMatch(.*)*',
          redirect: '/purchase/order',
          meta: { hideInMenu: true, hideInTab: true },
        },
      ],
    },
  ],
});

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : '采购制单';
  document.title = `${title} · 小满业务平台`;
});
