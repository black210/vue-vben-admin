import type { PurchaseOrder } from './model';

import { describe, expect, it } from 'vitest';

import {
  auditRows,
  deleteRows,
  fingerprint,
  newOrder,
  quantityTotals,
  readDraft,
  validateOrder,
} from './model';

function rowAt(order: PurchaseOrder, index: number) {
  const row = order.rows[index];
  if (!row) throw new Error('测试单缺少明细');
  return row;
}

describe('采购单业务样板', () => {
  it('示例明细具备完整必填字段，按不同单位分别汇总', () => {
    const order = newOrder(true);
    expect(validateOrder(order)).toEqual([]);
    expect(quantityTotals(order.rows)).toEqual([
      { unit: '只', value: '4,300' },
      { unit: '框', value: '160' },
      { unit: '箱', value: '85' },
    ]);
  });

  it('小数汇总不出现浮点尾差，大整数也不丢精度', () => {
    const order = newOrder(true);
    rowAt(order, 0).quantity = '0.1';
    rowAt(order, 2).quantity = '0.2';
    expect(quantityTotals(order.rows)[0]?.value).toBe('0.3');
    rowAt(order, 0).quantity = '9007199254740992.001';
    rowAt(order, 2).quantity = '0.009';
    expect(quantityTotals(order.rows)[0]?.value).toBe(
      '9,007,199,254,740,992.01',
    );
  });

  it('阻止空单、错误日期、负数数量及无效档案', () => {
    const empty = newOrder();
    empty.rows = [];
    expect(validateOrder(empty).some((e) => e.field === 'rows')).toBe(true);
    const order = newOrder(true);
    order.date = '2026-02-30';
    rowAt(order, 0).quantity = '-1';
    rowAt(order, 0).productId = 'missing';
    rowAt(order, 0).price = '';
    expect(validateOrder(order).map((e) => e.field)).toEqual(
      expect.arrayContaining(['date', 'quantity', 'productId', 'price']),
    );
  });

  it('单价允许零，均重允许不填，但填写时必须为正数', () => {
    const order = newOrder(true);
    rowAt(order, 0).price = '0';
    rowAt(order, 0).averageWeight = '';
    expect(validateOrder(order)).toEqual([]);
    rowAt(order, 0).averageWeight = '0';
    expect(validateOrder(order).some((e) => e.field === 'averageWeight')).toBe(
      true,
    );
  });

  it('审核只改变选中的未审核行，撤审能恢复，原对象保持完整', () => {
    const order = newOrder(true);
    const before = fingerprint(order);
    const checked = auditRows(
      order,
      [rowAt(order, 0).id],
      'approve',
      '2026-11-30T01:00:00Z',
    );
    expect(rowAt(checked, 0)?.audit?.by).toBe('周明月');
    expect(rowAt(checked, 1)?.audit).toBeNull();
    expect(fingerprint(order)).toBe(before);
    expect(
      auditRows(
        checked,
        [rowAt(checked, 0).id],
        'revoke',
        '2026-11-30T02:00:00Z',
      ).rows[0]?.audit,
    ).toBeNull();
  });

  it('混选已审和未审时，整次删除被阻止，避免误删', () => {
    const order = newOrder(true);
    const checked = auditRows(
      order,
      [rowAt(order, 0).id],
      'approve',
      '2026-11-30T01:00:00Z',
    );
    expect(() =>
      deleteRows(checked, [rowAt(checked, 0).id, rowAt(checked, 1).id]),
    ).toThrow('已审核明细不能删除');
    expect(checked.rows).toHaveLength(4);
    expect(deleteRows(checked, [rowAt(checked, 1).id]).rows).toHaveLength(3);
  });

  it('暂存恢复不会把草稿当成已保存，也拒绝损坏数据和重复行号', () => {
    const order = newOrder(true);
    const record = {
      version: 1,
      order,
      savedSnapshot: null,
      savedAt: null,
      updatedAt: '2026-11-30T01:00:00Z',
    };
    expect(readDraft(JSON.stringify(record))?.savedSnapshot).toBeNull();
    expect(readDraft(null)).toBeNull();
    expect(() => readDraft('{broken')).toThrow(SyntaxError);
    rowAt(order, 1).id = rowAt(order, 0).id;
    expect(() => readDraft(JSON.stringify(record))).toThrow('明细格式');
  });

  it('超过短单长度的已保存记录可以恢复', () => {
    const order = newOrder(true);
    order.rows = Array.from({ length: 60 }, () => ({
      ...rowAt(order, 0),
      id: crypto.randomUUID(),
    }));
    const snapshot = fingerprint(order);
    expect(snapshot.length).toBeGreaterThan(10_000);
    expect(
      readDraft(
        JSON.stringify({
          version: 1,
          order,
          savedSnapshot: snapshot,
          savedAt: '2026-11-30T01:00:00Z',
          updatedAt: '2026-11-30T01:00:00Z',
        }),
      )?.order.rows,
    ).toHaveLength(60);
  });
});
