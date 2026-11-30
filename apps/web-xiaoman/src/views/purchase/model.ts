export interface CatalogItem {
  id: string;
  name: string;
  code: string;
  mnemonic: string;
  unit?: string;
  average?: string;
}

export interface PurchaseRow {
  id: string;
  productId: string;
  supplierId: string;
  place: string;
  deliveryId: string;
  arrivalDate: string;
  quantity: string;
  price: string;
  averageWeight: string;
  remark: string;
  audit: null | { by: string; at: string };
}

export interface PurchaseOrder {
  id: string;
  number: string;
  date: string;
  buyer: string;
  remark: string;
  rows: PurchaseRow[];
}

export interface DraftEnvelope {
  version: 1;
  order: PurchaseOrder;
  savedSnapshot: null | string;
  savedAt: null | string;
  updatedAt: string;
}

export interface FieldError {
  rowId?: string;
  field: string;
  message: string;
}

export const STORAGE_KEY = 'xiaoman-vben-purchase-v1';
export const products: CatalogItem[] = [
  {
    id: 'p1',
    code: 'CP001',
    name: '活禽三黄鸡',
    mnemonic: 'HQSHJ',
    unit: '只',
    average: '1.45',
  },
  {
    id: 'p2',
    code: 'CP002',
    name: '白条肉鸭',
    mnemonic: 'BTRY',
    unit: '框',
    average: '16.80',
  },
  {
    id: 'p3',
    code: 'CP003',
    name: '活禽AA肉鸡',
    mnemonic: 'HQAARJ',
    unit: '只',
    average: '2.35',
  },
  {
    id: 'p4',
    code: 'CP004',
    name: '冰鲜鸡大胸原料',
    mnemonic: 'BXJDX',
    unit: '箱',
    average: '10.00',
  },
  {
    id: 'p5',
    code: 'CP005',
    name: '冰鲜鸡腿原料',
    mnemonic: 'BXJT',
    unit: '箱',
    average: '12.00',
  },
  {
    id: 'p6',
    code: 'CP006',
    name: '活禽麻鸭',
    mnemonic: 'HQMY',
    unit: '只',
    average: '1.80',
  },
];
export const suppliers: CatalogItem[] = [
  { id: 's1', code: 'GYS001', name: '嘉兴秀洲禾禽业', mnemonic: 'JXXZHQ' },
  { id: 's2', code: 'GYS002', name: '平湖新埭水禽基地', mnemonic: 'PHXDSQ' },
  { id: 's3', code: 'GYS003', name: '桐乡洲泉牧业合作社', mnemonic: 'TXZQMY' },
  { id: 's4', code: 'GYS004', name: '海宁长安冷链食品', mnemonic: 'HNCALL' },
  { id: 's5', code: 'GYS005', name: '嘉善青禾家禽合作社', mnemonic: 'JSQHJQ' },
];
export const deliveries: CatalogItem[] = [
  { id: 'direct', code: '', mnemonic: '', name: '供应商直送' },
  { id: 'pickup', code: '', mnemonic: '', name: '公司派车自提' },
  { id: 'cold', code: '', mnemonic: '', name: '冷链专线' },
];

export function localDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function newRow(): PurchaseRow {
  return {
    id: crypto.randomUUID(),
    productId: '',
    supplierId: '',
    place: '',
    deliveryId: 'direct',
    arrivalDate: localDate(new Date(Date.now() + 86_400_000)),
    quantity: '',
    price: '',
    averageWeight: '',
    remark: '',
    audit: null,
  };
}

export function newOrder(example = false): PurchaseOrder {
  const id = crypto.randomUUID();
  const date = localDate();
  const order: PurchaseOrder = {
    id,
    number: `PU${date.replaceAll('-', '')}-${id.slice(0, 4).toUpperCase()}`,
    date,
    buyer: '周明月',
    remark: '',
    rows: [],
  };
  if (!example) {
    order.rows = [newRow()];
    return order;
  }
  order.remark = '嘉兴周边早班采购，分批到货；到货前请先联系采购员。';
  const values = [
    ['p1', 's1', '嘉兴秀洲', 'direct', '2800', '11.20', '1.45', '早班优先安排'],
    [
      'p2',
      's2',
      '嘉兴平湖',
      'pickup',
      '160',
      '13.80',
      '16.80',
      '周转框随车返回',
    ],
    [
      'p3',
      's3',
      '嘉兴桐乡',
      'direct',
      '1500',
      '9.45',
      '2.35',
      '按预约批次到货',
    ],
    [
      'p4',
      's4',
      '嘉兴海宁',
      'cold',
      '85',
      '18.60',
      '10.00',
      '冷链运输，注意温控',
    ],
  ] as const;
  order.rows = values.map((v) => ({
    ...newRow(),
    productId: v[0],
    supplierId: v[1],
    place: v[2],
    deliveryId: v[3],
    quantity: v[4],
    price: v[5],
    averageWeight: v[6],
    remark: v[7],
  }));
  return order;
}

export const fingerprint = (order: PurchaseOrder) => JSON.stringify(order);
export const cloneOrder = (order: PurchaseOrder): PurchaseOrder =>
  JSON.parse(JSON.stringify(order));

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function decimal(value: string, zeroAllowed = false) {
  return (
    value.length <= 24 &&
    /^\d+(?:\.\d+)?$/.test(value) &&
    Number.isFinite(Number(value)) &&
    (zeroAllowed ? Number(value) >= 0 : Number(value) > 0)
  );
}

export function validateOrder(order: PurchaseOrder): FieldError[] {
  const errors: FieldError[] = [];
  if (!validDate(order.date))
    errors.push({ field: 'date', message: '请填写有效的采购日期' });
  if (!order.buyer) errors.push({ field: 'buyer', message: '请选择采购员' });
  if (order.rows.length === 0)
    errors.push({ field: 'rows', message: '至少添加一条采购明细' });
  order.rows.forEach((row, index) => {
    const add = (field: string, message: string) =>
      errors.push({
        rowId: row.id,
        field,
        message: `第 ${index + 1} 行：${message}`,
      });
    if (!products.some((p) => p.id === row.productId))
      add('productId', '请选择产品');
    if (!suppliers.some((s) => s.id === row.supplierId))
      add('supplierId', '请选择供应商');
    if (!deliveries.some((d) => d.id === row.deliveryId))
      add('deliveryId', '请选择配送方式');
    if (!validDate(row.arrivalDate)) add('arrivalDate', '请填写有效的到货日期');
    if (!decimal(row.quantity))
      add('quantity', '数量必须大于 0，最多输入 24 个字符');
    if (!decimal(row.price, true)) add('price', '请填写大于或等于 0 的单价');
    if (row.averageWeight && !decimal(row.averageWeight))
      add('averageWeight', '均重填写时必须大于 0');
  });
  return errors;
}

function addExact(a: string, b: string) {
  const [ai = '0', af = ''] = a.split('.');
  const [bi = '0', bf = ''] = b.split('.');
  const precision = Math.max(af.length, bf.length);
  const value =
    BigInt(ai + af.padEnd(precision, '0')) +
    BigInt(bi + bf.padEnd(precision, '0'));
  if (!precision) return value.toString();
  const digits = value.toString().padStart(precision + 1, '0');
  const fraction = digits.slice(-precision).replace(/0+$/, '');
  return `${digits.slice(0, -precision)}${fraction ? `.${fraction}` : ''}`;
}

export function quantityTotals(rows: PurchaseRow[]) {
  const totals: Record<string, string> = {};
  rows.forEach((row) => {
    const unit = products.find((p) => p.id === row.productId)?.unit;
    if (unit && decimal(row.quantity))
      totals[unit] = addExact(totals[unit] || '0', row.quantity);
  });
  return Object.entries(totals).map(([unit, value]) => {
    const [integer = '0', fraction] = value.split('.');
    return {
      unit,
      value:
        integer.replaceAll(/\B(?=(\d{3})+(?!\d))/g, ',') +
        (fraction ? `.${fraction}` : ''),
    };
  });
}

export function deleteRows(order: PurchaseOrder, ids: string[]) {
  if (order.rows.some((row) => ids.includes(row.id) && row.audit))
    throw new Error('已审核明细不能删除，请先撤销审核');
  const next = cloneOrder(order);
  next.rows = next.rows.filter((row) => !ids.includes(row.id));
  return next;
}

export function auditRows(
  order: PurchaseOrder,
  ids: string[],
  action: 'approve' | 'revoke',
  at: string,
) {
  const next = cloneOrder(order);
  const eligible = next.rows.filter(
    (row) =>
      ids.includes(row.id) && (action === 'approve' ? !row.audit : row.audit),
  );
  if (eligible.length === 0)
    throw new Error(
      action === 'approve' ? '请选择未审核明细' : '请选择已审核明细',
    );
  eligible.forEach((row) => {
    row.audit = action === 'approve' ? { by: '周明月', at } : null;
  });
  return next;
}

export function readDraft(raw: null | string): DraftEnvelope | null {
  if (raw === null) return null;
  const data: unknown = JSON.parse(raw);
  const record = data as null | Partial<DraftEnvelope>;
  const order = record?.order;
  const text = (v: unknown) => typeof v === 'string' && v.length <= 10_000;
  if (
    !record ||
    record.version !== 1 ||
    !order ||
    !text(order.id) ||
    !text(order.number) ||
    !text(order.date) ||
    !text(order.buyer) ||
    !text(order.remark) ||
    !Array.isArray(order.rows) ||
    order.rows.length > 2000 ||
    !(
      record.savedSnapshot === null ||
      (typeof record.savedSnapshot === 'string' &&
        record.savedSnapshot.length <= 2_000_000)
    ) ||
    !(record.savedAt === null || text(record.savedAt)) ||
    !text(record.updatedAt)
  ) {
    throw new Error('本地暂存格式不正确');
  }
  const ids = new Set<string>();
  for (const row of order.rows) {
    if (
      !row ||
      ![
        'id',
        'productId',
        'supplierId',
        'place',
        'deliveryId',
        'arrivalDate',
        'quantity',
        'price',
        'averageWeight',
        'remark',
      ].every((key) => text(row[key as keyof PurchaseRow])) ||
      ids.has(row.id) ||
      !row.id ||
      !(
        row.audit === null ||
        (row.audit && text(row.audit.by) && text(row.audit.at))
      )
    ) {
      throw new Error('本地暂存的明细格式不正确');
    }
    ids.add(row.id);
  }
  return record as DraftEnvelope;
}
