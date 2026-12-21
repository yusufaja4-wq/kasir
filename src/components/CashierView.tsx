import { useMemo, useState } from 'react';
import {
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
  QrCode,
  Banknote,
  BookOpen,
} from 'lucide-react';
import {
  CartItem,
  PaymentMethod,
  Product,
  ProductCategory,
} from '../types/pos';
import {
  formatRupiah,
  getEffectiveUnitPrice,
  SHORT_CATEGORY_LABELS,
} from '../utils/format';
import { ProductThumbnail } from './ProductThumbnail';

interface CashierViewProps {
  products: Product[];
  cart: CartItem[];
  mobileCartOpen: boolean;
  onOpenMobileCart: () => void;
  onCloseMobileCart: () => void;
  onAddToCart: (product: Product) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onCheckout: (payload: {
    paymentMethod: PaymentMethod;
    amountPaid: number;
    discount: number;
    customerName: string;
    customerPhone: string;
  }) => void;
}

type CategoryFilter = 'all' | ProductCategory;

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: ProductCategory.SosisAyam, label: 'Sosis Ayam' },
  { id: ProductCategory.SosisSapi, label: 'Sosis Sapi' },
  { id: ProductCategory.SosisJumbo, label: 'Jumbo & Bratwurst' },
  { id: ProductCategory.SosisEcer, label: 'Curah & Ecer' },
  { id: ProductCategory.Pelengkap, label: 'Frozen Lain' },
];

const QUICK_CASH_AMOUNTS = [20000, 50000, 100000, 200000];

export function CashierView({
  products,
  cart,
  mobileCartOpen,
  onOpenMobileCart,
  onCloseMobileCart,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onCheckout,
}: CashierViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.Tunai);
  const [cashInput, setCashInput] = useState<string>('');
  const [discountInput, setDiscountInput] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const cartQtyByProductId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.product.id, (map.get(item.product.id) ?? 0) + item.qty);
    }
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        SHORT_CATEGORY_LABELS[p.category].toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory]);

  const cartCalculations = useMemo(() => {
    let subtotal = 0;
    let wholesaleSavings = 0;
    let totalItems = 0;

    const enriched = cart.map((item) => {
      const { unitPrice, isWholesale } = getEffectiveUnitPrice(item.product, item.qty);
      const lineTotal = unitPrice * item.qty;
      subtotal += lineTotal;
      totalItems += item.qty;
      if (isWholesale) {
        wholesaleSavings += (item.product.price - unitPrice) * item.qty;
      }
      return { ...item, unitPrice, isWholesale, lineTotal };
    });

    const parsedDiscount = Math.max(0, Number(discountInput.replace(/\D/g, '')) || 0);
    const appliedDiscount = Math.min(parsedDiscount, subtotal);
    const total = Math.max(0, subtotal - appliedDiscount);

    return {
      enriched,
      subtotal,
      wholesaleSavings,
      appliedDiscount,
      total,
      totalItems,
    };
  }, [cart, discountInput]);

  const parsedCash = Number(cashInput.replace(/\D/g, '')) || 0;
  const changeAmount =
    paymentMethod === PaymentMethod.Tunai ? Math.max(0, parsedCash - cartCalculations.total) : 0;
  const cashShortfall =
    paymentMethod === PaymentMethod.Tunai && parsedCash < cartCalculations.total
      ? cartCalculations.total - parsedCash
      : 0;

  const handleSubmitCheckout = () => {
    setCheckoutError(null);
    if (cart.length === 0) {
      setCheckoutError('Keranjang masih kosong. Pilih sosis terlebih dahulu.');
      return;
    }

    if (paymentMethod === PaymentMethod.Tunai && parsedCash < cartCalculations.total) {
      setCheckoutError(
        `Uang tunai kurang ${formatRupiah(cartCalculations.total - parsedCash)}.`
      );
      return;
    }

    if (paymentMethod === PaymentMethod.Kasbon && !customerName.trim()) {
      setCheckoutError('Masukkan nama pelanggan untuk mencatat kasbon.');
      return;
    }

    const finalAmountPaid =
      paymentMethod === PaymentMethod.QRIS
        ? cartCalculations.total
        : paymentMethod === PaymentMethod.Kasbon
          ? Math.min(parsedCash, cartCalculations.total)
          : parsedCash;

    onCheckout({
      paymentMethod,
      amountPaid: finalAmountPaid,
      discount: cartCalculations.appliedDiscount,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
    });

    setCashInput('');
    setDiscountInput('');
    setCustomerName('');
    setCustomerPhone('');
    setCheckoutError(null);
  };

  const renderCartPanel = (isBottomSheet = false) => (
    <div
      className={`flex flex-col h-full bg-[#FCFBF8] dark:bg-[#111415]/95 dark:backdrop-blur-xl ${
        isBottomSheet ? 'rounded-t-3xl overflow-hidden dark:border-t dark:border-white/[0.09]' : 'border-l border-[#E6E2D9] dark:border-white/[0.065]'
      }`}
    >
      {isBottomSheet && (
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-[#D6D1C6] dark:bg-white/15 rounded-full" />
        </div>
      )}

      {/* Cart Header */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 sm:py-3 border-b border-[#EFECE5] dark:border-white/[0.065] shrink-0">
        <div>
          <h2 className="font-display text-[15.5px] font-semibold text-[#1C1B19] dark:text-[#F4F5F3] leading-tight">Keranjang</h2>
          <p className="text-[11px] text-[#6A665E] dark:text-[#8E9794] mt-0.5 tabular-nums">
            {cartCalculations.totalItems} item dipilih
            {cartCalculations.wholesaleSavings > 0
              ? ` · Hemat grosir ${formatRupiah(cartCalculations.wholesaleSavings)}`
              : ''}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearCart();
                setCheckoutError(null);
              }}
              className="min-h-[34px] px-2.5 py-1 text-[11px] font-medium text-[#6A665E] dark:text-[#8E9794] hover:text-[#A63232] dark:hover:text-[#F07F7F] hover:bg-[#F9EFEF] dark:hover:bg-[#2B181A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kosongkan
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobileCart}
            className="lg:hidden min-h-[38px] min-w-[38px] -mr-1.5 flex items-center justify-center rounded-lg text-[#6A665E] dark:text-[#8E9794] hover:bg-[#EFECE5] dark:hover:bg-[#1D2225] cursor-pointer"
            aria-label="Tutup keranjang"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 divide-y divide-[#EFECE5] dark:divide-white/[0.06]">
        {cartCalculations.enriched.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFECE5] dark:bg-[#171B1D] dark:border dark:border-white/[0.07] text-[#8A8478] dark:text-[#6A7370]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">Belum ada pesanan</p>
            <p className="text-xs text-[#6A665E] dark:text-[#8E9794] mt-1.5 max-w-[220px] mx-auto leading-relaxed">
              Ketuk sosis mentah atau produk frozen di katalog untuk mulai menghitung.
            </p>
          </div>
        ) : (
          cartCalculations.enriched.map((item) => (
            <div key={item.key} className="py-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-[#1C1B19] dark:text-[#F4F5F3] leading-snug truncate">
                    {item.product.name}
                  </p>
                  <p className="text-[11.5px] text-[#6A665E] dark:text-[#8E9794] mt-0.5 tabular-nums font-mono">
                    {formatRupiah(item.unitPrice)} / {item.product.unit}
                    {item.product.weightInfo ? (
                      <span className="font-sans text-[#8A8478] dark:text-[#6A7370]"> · {item.product.weightInfo}</span>
                    ) : null}
                    {item.isWholesale && (
                      <span className="font-sans font-semibold text-[#1F5F4A] dark:text-[#5CD6AB] ml-1.5">
                        · Grosir
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.key)}
                  className="min-h-[34px] min-w-[34px] -mt-0.5 -mr-1.5 flex items-center justify-center rounded-lg text-[#8A8478] dark:text-[#6A7370] hover:text-[#A63232] dark:hover:text-[#F07F7F] hover:bg-[#F9EFEF] dark:hover:bg-[#2B181A] transition-colors shrink-0 cursor-pointer"
                  aria-label={`Hapus ${item.product.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Quantity Stepper & Subtotal */}
              <div className="flex items-center justify-between mt-2.5">
                <div className="inline-flex items-center border border-[#E2DDD3] dark:border-white/[0.08] rounded-xl bg-white dark:bg-[#161A1C]">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.key, -1)}
                    className="h-9 w-9 lg:h-7 lg:w-7 flex items-center justify-center text-[#57534B] dark:text-[#CBD1CE] hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] rounded-l-xl transition-colors cursor-pointer"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm lg:text-xs font-semibold font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3]">
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.key, 1)}
                    disabled={item.qty >= item.product.stock}
                    className="h-9 w-9 lg:h-7 lg:w-7 flex items-center justify-center text-[#57534B] dark:text-[#CBD1CE] hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] disabled:opacity-35 rounded-r-xl transition-colors cursor-pointer"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="text-[13.5px] font-semibold font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3]">
                  {formatRupiah(item.lineTotal)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Checkout Footer */}
      <div
        className={`border-t border-[#E6E2D9] dark:border-white/[0.065] px-4 sm:px-5 py-3.5 sm:py-4 bg-[#F7F5F0] dark:bg-[#0E1112] space-y-3 shrink-0 ${
          isBottomSheet ? 'pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))]' : ''
        }`}
      >
        {/* Discount & Subtotal */}
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between text-[#57534B] dark:text-[#CBD1CE]">
            <span className="text-xs">Subtotal</span>
            <span className="font-mono tabular-nums text-xs font-medium text-[#1C1B19] dark:text-[#F4F5F3]">
              {formatRupiah(cartCalculations.subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 text-[#57534B] dark:text-[#CBD1CE]">
            <label htmlFor="pos-discount" className="text-xs text-[#6A665E] dark:text-[#8E9794]">
              Potongan (Rp)
            </label>
            <input
              id="pos-discount"
              type="text"
              inputMode="numeric"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value.replace(/\D/g, ''))}
              placeholder="0"
              className="w-28 text-right font-mono tabular-nums text-base sm:text-xs text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] px-2.5 py-1 bg-white dark:bg-[#161A1C] border border-[#E2DDD3] dark:border-white/[0.08] rounded-lg focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30"
            />
          </div>
          <div className="flex items-baseline justify-between pt-2 border-t border-[#E6E2D9] dark:border-white/[0.07]">
            <span className="text-sm font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">Total Bayar</span>
            <span className="font-display text-2xl font-semibold tabular-nums text-[#1F5F4A] dark:text-[#5CD6AB]">
              {formatRupiah(cartCalculations.total)}
            </span>
          </div>
        </div>

        {/* Payment Method Segmented Control */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#EAE6DC] dark:bg-[#171B1D] dark:border dark:border-white/[0.06] rounded-xl">
          {[
            { id: PaymentMethod.Tunai, label: 'Tunai', Icon: Banknote },
            { id: PaymentMethod.QRIS, label: 'QRIS', Icon: QrCode },
            { id: PaymentMethod.Kasbon, label: 'Kasbon', Icon: BookOpen },
          ].map(({ id, label, Icon }) => {
            const active = paymentMethod === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setPaymentMethod(id);
                  setCheckoutError(null);
                }}
                className={`flex items-center justify-center gap-1.5 min-h-[38px] lg:min-h-[34px] text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#232A2E] text-[#1C1B19] dark:text-[#F4F5F3] shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-[#6A665E] dark:text-[#8E9794] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Payment Method Details */}
        {paymentMethod === PaymentMethod.Tunai && (
          <div className="space-y-2">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="cash-received" className="text-xs font-medium text-[#57534B] dark:text-[#CBD1CE]">
                  Uang Diterima
                </label>
                {cartCalculations.total > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCashInput(String(cartCalculations.total));
                      setCheckoutError(null);
                    }}
                    className="py-0.5 text-xs font-semibold text-[#1F5F4A] dark:text-[#5CD6AB] hover:underline cursor-pointer"
                  >
                    Uang Pas
                  </button>
                )}
              </div>
              <input
                id="cash-received"
                type="text"
                inputMode="numeric"
                value={cashInput}
                onChange={(e) => {
                  setCashInput(e.target.value.replace(/\D/g, ''));
                  setCheckoutError(null);
                }}
                placeholder="Masukkan nominal tunai"
                className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-sm font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#161A1C] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30"
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {QUICK_CASH_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setCashInput(String(amt));
                    setCheckoutError(null);
                  }}
                  className="min-h-[36px] lg:min-h-[32px] text-xs font-mono tabular-nums font-medium text-[#57534B] dark:text-[#CBD1CE] bg-white dark:bg-[#161A1C] border border-[#E2DDD3] dark:border-white/[0.08] rounded-lg hover:border-[#1F5F4A] dark:hover:border-[#34B38A] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3] transition-colors cursor-pointer"
                >
                  {amt / 1000}rb
                </button>
              ))}
            </div>

            {cartCalculations.total > 0 && (
              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-[#57534B] dark:text-[#CBD1CE]">
                  {cashShortfall > 0 ? 'Kurang Bayar' : 'Kembalian'}
                </span>
                <span
                  className={`font-mono tabular-nums font-bold text-sm ${
                    cashShortfall > 0
                      ? 'text-[#9A6324] dark:text-[#E5B567]'
                      : 'text-[#1F5F4A] dark:text-[#5CD6AB]'
                  }`}
                >
                  {cashShortfall > 0
                    ? formatRupiah(cashShortfall)
                    : formatRupiah(changeAmount)}
                </span>
              </div>
            )}
          </div>
        )}

        {paymentMethod === PaymentMethod.QRIS && (
          <div className="flex items-center gap-3.5 p-3 bg-white dark:bg-[#161A1C] border border-[#E6E2D9] dark:border-white/[0.08] rounded-xl">
            <div className="h-14 w-14 shrink-0 rounded-lg border border-[#E6E2D9] bg-[#FFFFFF] p-1.5 flex items-center justify-center">
              <svg viewBox="0 0 36 36" className="h-full w-full text-[#1C1B19]" aria-hidden="true">
                <rect x="2" y="2" width="10" height="10" fill="currentColor" />
                <rect x="4" y="4" width="6" height="6" fill="white" />
                <rect x="5.5" y="5.5" width="3" height="3" fill="currentColor" />
                <rect x="24" y="2" width="10" height="10" fill="currentColor" />
                <rect x="26" y="4" width="6" height="6" fill="white" />
                <rect x="27.5" y="5.5" width="3" height="3" fill="currentColor" />
                <rect x="2" y="24" width="10" height="10" fill="currentColor" />
                <rect x="4" y="26" width="6" height="6" fill="white" />
                <rect x="5.5" y="27.5" width="3" height="3" fill="currentColor" />
                <rect x="15" y="4" width="3" height="3" fill="currentColor" />
                <rect x="19" y="8" width="3" height="6" fill="currentColor" />
                <rect x="14" y="14" width="5" height="5" fill="currentColor" />
                <rect x="22" y="16" width="4" height="4" fill="currentColor" />
                <rect x="28" y="15" width="6" height="3" fill="currentColor" />
                <rect x="15" y="22" width="3" height="6" fill="currentColor" />
                <rect x="20" y="24" width="5" height="4" fill="currentColor" />
                <rect x="27" y="22" width="4" height="7" fill="currentColor" />
                <rect x="20" y="30" width="8" height="4" fill="currentColor" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">QRIS Warung Sosis Madura</p>
              <p className="text-[11px] text-[#6A665E] dark:text-[#8E9794] mt-0.5 leading-snug">
                Pastikan transfer{' '}
                <span className="font-mono font-semibold text-[#1C1B19] dark:text-[#F4F5F3] tabular-nums">
                  {formatRupiah(cartCalculations.total)}
                </span>{' '}
                sudah masuk sebelum konfirmasi.
              </p>
            </div>
          </div>
        )}

        {paymentMethod === PaymentMethod.Kasbon && (
          <div className="space-y-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setCheckoutError(null);
              }}
              placeholder="Nama pelanggan (wajib, mis. Pak Budi)"
              className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-xs text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#161A1C] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="No. HP (opsional)"
                className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-xs text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#161A1C] border border-[#E2DDD3] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30"
              />
              <input
                type="text"
                inputMode="numeric"
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value.replace(/\D/g, ''))}
                placeholder="DP tunai (opsional)"
                className="w-full min-h-[42px] px-3.5 py-2 text-base sm:text-xs font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#161A1C] border border-[#E2DDD3] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30"
              />
            </div>
          </div>
        )}

        {checkoutError && (
          <p className="text-xs font-medium text-[#A63232] dark:text-[#F07F7F]" role="alert">
            {checkoutError}
          </p>
        )}

        <button
          type="button"
          onClick={handleSubmitCheckout}
          disabled={cart.length === 0}
          className="w-full min-h-[46px] py-2.5 px-4 text-sm font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] active:scale-[0.99] disabled:bg-[#CFCBC2] dark:disabled:from-[#1D2225] dark:disabled:to-[#1D2225] dark:disabled:text-[#5C6461] dark:disabled:shadow-none disabled:cursor-not-allowed rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_20px_-6px_rgba(47,158,120,0.5)]"
        >
          {paymentMethod === PaymentMethod.Kasbon
            ? 'Catat Kasbon & Cetak Struk'
            : paymentMethod === PaymentMethod.QRIS
              ? 'Konfirmasi QRIS & Cetak Struk'
              : 'Bayar & Cetak Struk'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden relative">
      {/* Main Catalog Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Ultra-Compact Search & Category Controls */}
        <div className="px-2.5 sm:px-5 pt-2 pb-1.5 border-b border-[#E6E2D9] dark:border-white/[0.065] bg-[#F6F4EF] dark:bg-[#0D1011]/85 dark:backdrop-blur-md space-y-1.5 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-[#8A8478] dark:text-[#6A7370] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari Champ, Kimbo, Vigo, Kanzler..."
                className="w-full h-[32px] sm:h-[30px] pl-8 pr-8 py-1 text-xs bg-white dark:bg-[#161A1C] border border-[#E2DDD3] dark:border-white/[0.08] rounded-lg text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 flex items-center justify-center text-[#8A8478] dark:text-[#6A7370] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3] cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <p className="hidden sm:block text-[10.5px] text-[#6A665E] dark:text-[#8E9794] whitespace-nowrap shrink-0 tabular-nums">
              {filteredProducts.length} produk · Grosir otomatis
            </p>
          </div>

          {/* Interactive Category Segmented Bar */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {CATEGORY_TABS.map((tab) => {
              const active = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`h-[26px] lg:h-[25px] px-2.5 py-0.5 text-[10.5px] rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1C1B19] dark:bg-[#F4F5F3] text-[#F6F4EF] dark:text-[#0B0D0E] font-semibold dark:shadow-[0_2px_10px_-2px_rgba(244,245,243,0.3)]'
                      : 'bg-white dark:bg-[#161A1C] text-[#57534B] dark:text-[#CBD1CE] font-medium border border-[#E6E2D9] dark:border-white/[0.07] hover:border-[#CFC9BC] dark:hover:border-white/[0.15] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        <div
          className={`flex-1 overflow-y-auto px-2.5 sm:px-5 py-2.5 sm:py-3.5 ${
            cartCalculations.totalItems > 0 ? 'pb-36 lg:pb-8' : 'pb-20 lg:pb-8'
          }`}
        >
          {filteredProducts.length === 0 ? (
            <div className="surface-card rounded-2xl p-12 text-center max-w-md mx-auto mt-8">
              <p className="font-display text-lg font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">
                Produk tidak ditemukan
              </p>
              <p className="text-xs text-[#6A665E] dark:text-[#8E9794] mt-1.5 leading-relaxed">
                Coba kata kunci lain atau pilih kategori Semua untuk melihat seluruh stok sosis.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-5 min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] rounded-xl hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] transition-all cursor-pointer"
              >
                Tampilkan Semua Produk
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
              {filteredProducts.map((product) => {
                const inCartQty = cartQtyByProductId.get(product.id) ?? 0;
                const outOfStock = product.stock <= 0;
                const lowStock = !outOfStock && product.stock <= product.minStock;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onAddToCart(product)}
                    className={`group text-left flex flex-col bg-white dark:bg-gradient-to-b dark:from-[#181C1E] dark:to-[#131719] border rounded-2xl overflow-hidden transition-all duration-200 active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5F4A] dark:focus-visible:outline-[#5CD6AB] ${
                      inCartQty > 0
                        ? 'border-[#1F5F4A] dark:border-[#34B38A] shadow-[0_6px_18px_-8px_rgba(31,95,74,0.28)] dark:shadow-[0_0_0_1px_rgba(52,179,138,0.42),0_12px_28px_-10px_rgba(35,123,93,0.42)]'
                        : 'border-[#E6E2D9] dark:border-white/[0.075] hover:border-[#CFC9BC] dark:hover:border-white/[0.16] shadow-[0_2px_10px_-4px_rgba(28,27,25,0.05)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.055),0_10px_24px_-12px_rgba(0,0,0,0.72)] hover:shadow-[0_10px_24px_-12px_rgba(28,27,25,0.14)] dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_14px_32px_-10px_rgba(0,0,0,0.85)]'
                    } ${outOfStock ? 'opacity-45 cursor-not-allowed' : ''}`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE5] dark:bg-[#1D2225]">
                      <ProductThumbnail
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                      {inCartQty > 0 && (
                        <span className="absolute top-2 right-2 min-w-[26px] h-[26px] px-1.5 flex items-center justify-center rounded-lg bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#38B489] dark:to-[#237B5D] text-white text-xs font-mono font-bold tabular-nums shadow-sm dark:shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
                          {inCartQty}
                        </span>
                      )}
                    </div>

                    <div className="p-2.5 sm:p-3.5 flex flex-col flex-1 justify-between gap-2">
                      <div>
                        <p className="text-[10.5px] sm:text-[11px] text-[#7A756B] dark:text-[#8E9794] truncate">
                          {SHORT_CATEGORY_LABELS[product.category]}
                          <span aria-hidden="true"> · </span>
                          <span
                            className={
                              outOfStock
                                ? 'text-[#A63232] dark:text-[#F07F7F] font-medium'
                                : lowStock
                                  ? 'text-[#9A6324] dark:text-[#E5B567] font-medium'
                                  : 'text-[#7A756B] dark:text-[#8E9794]'
                            }
                          >
                            {outOfStock ? 'Habis' : `Stok ${product.stock}`}
                          </span>
                        </p>
                        <h3 className="text-[13px] sm:text-[14.5px] font-semibold text-[#1C1B19] dark:text-[#F4F5F3] leading-snug mt-0.5 line-clamp-2">
                          {product.name}
                        </h3>
                        {product.weightInfo && (
                          <p className="text-[10.5px] sm:text-[11px] text-[#6A665E] dark:text-[#8E9794] mt-0.5 truncate">
                            {product.weightInfo}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#F1EEE7] dark:border-white/[0.065]">
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="text-sm sm:text-[15px] font-bold font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3]">
                            {formatRupiah(product.price)}
                          </span>
                          <span className="text-[10.5px] text-[#8A8478] dark:text-[#6A7370]">/{product.unit}</span>
                        </div>
                        {product.wholesalePrice && product.wholesaleMinQty && (
                          <p className="text-[10px] sm:text-[10.5px] text-[#1F5F4A]/85 dark:text-[#5CD6AB] font-mono tabular-nums mt-0.5 truncate">
                            ≥{product.wholesaleMinQty}: {formatRupiah(product.wholesalePrice)}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Right Cart Panel */}
      <aside className="hidden lg:block w-[368px] xl:w-[392px] shrink-0 h-full">
        {renderCartPanel(false)}
      </aside>

      {/* Mobile Floating Checkout Trigger */}
      {!mobileCartOpen && cartCalculations.totalItems > 0 && (
        <div className="lg:hidden fixed inset-x-3 bottom-[calc(58px+env(safe-area-inset-bottom,0px))] z-20">
          <button
            type="button"
            onClick={onOpenMobileCart}
            className="w-full min-h-[46px] px-4 py-2 bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] active:scale-[0.99] text-white rounded-2xl shadow-xl shadow-[#1C1B19]/20 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_28px_-6px_rgba(47,158,120,0.55)] flex items-center justify-between gap-3 transition-all cursor-pointer"
          >
            <span className="flex items-center gap-2 text-xs font-semibold whitespace-nowrap">
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span className="tabular-nums">{cartCalculations.totalItems} item</span>
              <span className="opacity-60">·</span>
              <span>Lihat Keranjang</span>
            </span>
            <span className="font-display text-[15px] font-semibold tabular-nums whitespace-nowrap">
              {formatRupiah(cartCalculations.total)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet Cart */}
      {mobileCartOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end bg-[#1C1B19]/40 dark:bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang Belanja"
        >
          <button
            type="button"
            className="flex-1 w-full"
            onClick={onCloseMobileCart}
            aria-label="Tutup keranjang"
          />
          <div className="w-full max-h-[88dvh] flex flex-col shadow-2xl">
            {renderCartPanel(true)}
          </div>
        </div>
      )}
    </div>
  );
}
