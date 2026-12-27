import type { Product } from '../types';

export function formatIDR(amount: number | string | null | undefined): string {
  const num = Number(amount || 0);
  return `Rp${Math.round(num).toLocaleString('id-ID')}`;
}

export function getEffectivePrice(product: Pick<Product, 'regular_price' | 'discount_price'>): number {
  const reg = Number(product.regular_price || 0);
  const disc = product.discount_price !== null ? Number(product.discount_price) : null;
  if (disc !== null && disc > 0 && disc < reg) return disc;
  return reg;
}

export function getDiscountPercent(product: Pick<Product, 'regular_price' | 'discount_price'>): number {
  const reg = Number(product.regular_price || 0);
  const disc = product.discount_price !== null ? Number(product.discount_price) : null;
  if (!disc || disc <= 0 || disc >= reg || reg <= 0) return 0;
  return Math.round(((reg - disc) / reg) * 100);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case 'cod': return 'Cash on Delivery (COD)';
    case 'bank_transfer': return 'Bank Transfer Manual';
    case 'ewallet': return 'E-Wallet Manual';
    default: return method;
  }
}

export function statusColorClass(status: string): string {
  switch (status) {
    case 'completed':
    case 'paid':
    case 'active':
    case 'in':
    case 'cancel_restore':
      return 'text-[#16A34A]';
    case 'pending':
    case 'processing':
    case 'draft':
    case 'adjustment':
      return 'text-[#D97706]';
    case 'shipped':
      return 'text-[#2563EB]';
    case 'cancelled':
    case 'failed':
    case 'refunded':
    case 'archived':
    case 'inactive':
    case 'out':
    case 'sale':
      return 'text-[#DC2626]';
    default:
      return 'text-[#64748B]';
  }
}

export function capitalize(s: string): string {
  if (!s) return '';
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function exportToCsv(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>): void {
  const esc = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
