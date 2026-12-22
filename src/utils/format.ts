import type { CartItem, ExpenseRecord, OrderRecord, ProductItem, PromoCode } from '../types/pos';

export function formatMoney(amount: number, symbol = 'Kz'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const useComma = symbol === 'Kz' || symbol === 'R$' || symbol === '€';
  const abs = Math.abs(safe);
  const formatted = useComma
    ? abs.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (symbol === 'Kz') {
    return safe < 0 ? `-${formatted} Kz` : `${formatted} Kz`;
  }
  const space = symbol === 'R$' ? ' ' : '';
  return safe < 0 ? `-${symbol}${space}${formatted}` : `${symbol}${space}${formatted}`;
}

export function getCartItemUnitTotal(item: CartItem): number {
  const addOnSum = item.addOns.reduce((sum, a) => sum + a.price, 0);
  return item.unitPrice + addOnSum;
}

export function getCartItemSubtotal(item: CartItem): number {
  return getCartItemUnitTotal(item) * item.quantity;
}

export interface OrderTotals {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  grandTotal: number;
  itemCount: number;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateOrderTotals(
  items: CartItem[],
  deliveryFeeAmount: number,
  appliedPromo: PromoCode | null
): OrderTotals {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + getCartItemSubtotal(item), 0));
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  let discount = 0;
  if (appliedPromo && subtotal >= appliedPromo.minSubtotal) {
    discount =
      appliedPromo.type === 'percent'
        ? roundMoney(subtotal * (appliedPromo.value / 100))
        : roundMoney(Math.min(appliedPromo.value, subtotal));
  }

  const fee = items.length > 0 ? roundMoney(deliveryFeeAmount) : 0;
  const grandTotal = Math.max(0, roundMoney(subtotal - discount + fee));

  return { subtotal, discount, deliveryFee: fee, grandTotal, itemCount };
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Agora mesmo';
  if (mins < 60) return `há ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `há ${hrs} h`;
  return new Date(isoDate).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export function formatTimeClock(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function downloadCsv(filename: string, rows: string[][]): void {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const escaped = String(cell).replace(/"/g, '""');
          return `"${escaped}"`;
        })
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface FinancialSummary {
  totalRevenue: number;
  productRevenue: number;
  deliveryFees: number;
  totalDiscount: number;
  totalCost: number;
  grossProfit: number;
  totalExpenses: number;
  netProfit: number;
  grossMarginPct: number;
}

export function computeFinancials(
  orders: OrderRecord[],
  products: ProductItem[],
  expenses: ExpenseRecord[]
): FinancialSummary {
  const costMap: Record<string, number> = {};
  for (const p of products) {
    costMap[p.id] = p.costPrice ?? 0;
  }

  let totalRevenue = 0;
  let productRevenue = 0;
  let deliveryFees = 0;
  let totalDiscount = 0;
  let totalCost = 0;

  for (const o of orders) {
    totalRevenue += o.grandTotal;
    deliveryFees += o.deliveryFee;
    totalDiscount += o.discount;
    productRevenue += Math.max(0, o.subtotal - o.discount);

    for (const item of o.items) {
      const unitCost = item.unitCost ?? costMap[item.productId] ?? 0;
      totalCost += unitCost * item.quantity;
    }
  }

  const grossProfit = roundMoney(totalRevenue - totalCost);
  const totalExpenses = roundMoney(expenses.reduce((s, e) => s + e.amount, 0));
  const netProfit = roundMoney(grossProfit - totalExpenses);
  const grossMarginPct = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  return {
    totalRevenue: roundMoney(totalRevenue),
    productRevenue: roundMoney(productRevenue),
    deliveryFees: roundMoney(deliveryFees),
    totalDiscount: roundMoney(totalDiscount),
    totalCost: roundMoney(totalCost),
    grossProfit,
    totalExpenses,
    netProfit,
    grossMarginPct,
  };
}

