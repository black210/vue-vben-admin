<script setup lang="ts">
import { BasicLayout } from '@vben/layouts';

import { Tag } from 'antdv-next';
</script>

<template>
  <BasicLayout
    logo-text="小满业务平台"
    logo-src="/xiaoman.svg"
    text="周明月"
    avatar="/xiaoman.svg"
  >
    <template #user-dropdown>
      <div class="xm-user">
        <Tag class="xm-demo-tag">示例数据</Tag>
        <span class="xm-user-avatar">周</span>
        <span>周明月<span class="xm-user-role">采购员</span></span>
      </div>
    </template>
  </BasicLayout>
</template>
