import { Product, ProductCategory } from '../types/pos';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getEffectiveUnitPrice(
  product: Product,
  qty: number
): { unitPrice: number; isWholesale: boolean } {
  if (
    product.wholesalePrice !== undefined &&
    product.wholesaleMinQty !== undefined &&
    qty >= product.wholesaleMinQty
  ) {
    return { unitPrice: product.wholesalePrice, isWholesale: true };
  }
  return { unitPrice: product.price, isWholesale: false };
}

export function generateReceiptNumber(existingCount: number): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = String(existingCount + 1).padStart(3, '0');
  return `WM-${y}${m}${d}-${seq}`;
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  [ProductCategory.SosisAyam]: 'Sosis Ayam Mentah',
  [ProductCategory.SosisSapi]: 'Sosis Sapi Mentah',
  [ProductCategory.SosisJumbo]: 'Sosis Jumbo & Bratwurst',
  [ProductCategory.SosisEcer]: 'Sosis Curah & Eceran',
  [ProductCategory.Pelengkap]: 'Bahan & Frozen Lain',
};

export const SHORT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  [ProductCategory.SosisAyam]: 'Sosis Ayam',
  [ProductCategory.SosisSapi]: 'Sosis Sapi',
  [ProductCategory.SosisJumbo]: 'Jumbo & Bratwurst',
  [ProductCategory.SosisEcer]: 'Curah & Ecer',
  [ProductCategory.Pelengkap]: 'Frozen Lain',
};
