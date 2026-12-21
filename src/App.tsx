import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Menu,
  Moon,
  Package,
  Plus,
  ShoppingBag,
  Store,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import {
  INITIAL_KASBON,
  INITIAL_PRODUCTS,
  INITIAL_TRANSACTIONS,
} from './data/initialData';
import {
  ActiveView,
  CartItem,
  KasbonRecord,
  PaymentMethod,
  Product,
  ShiftName,
  Transaction,
  TransactionItem,
} from './types/pos';
import { generateReceiptNumber, getEffectiveUnitPrice } from './utils/format';
import { CashierView } from './components/CashierView';
import { InventoryView } from './components/InventoryView';
import { KasbonView } from './components/KasbonView';
import { ReportsView } from './components/ReportsView';
import { ReceiptModal } from './components/ReceiptModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/usePWAInstall';

const STORAGE_KEYS = {
  products: 'wsm_products_v2',
  transactions: 'wsm_transactions_v2',
  kasbon: 'wsm_kasbon_v2',
  shift: 'wsm_shift_v2',
  cashier: 'wsm_cashier_v2',
  theme: 'wsm_theme_v1',
};

const SHIFT_DEFAULT_CASHIER: Record<ShiftName, string> = {
  [ShiftName.Pagi]: 'Cak Hasan',
  [ShiftName.Sore]: 'Mbak Sari',
  [ShiftName.Malam]: 'Mas Farid',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const VIEW_TITLES: Record<ActiveView, string> = {
  [ActiveView.Kasir]: 'Kasir',
  [ActiveView.Stok]: 'Produk & Stok',
  [ActiveView.Kasbon]: 'Buku Kasbon',
  [ActiveView.Laporan]: 'Laporan & Riwayat',
};

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeView, setActiveView] = useState<ActiveView>(ActiveView.Kasir);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage(STORAGE_KEYS.products, INITIAL_PRODUCTS)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadFromStorage(STORAGE_KEYS.transactions, INITIAL_TRANSACTIONS)
  );
  const [kasbonRecords, setKasbonRecords] = useState<KasbonRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.kasbon, INITIAL_KASBON)
  );
  const [activeShift, setActiveShift] = useState<ShiftName>(() =>
    loadFromStorage(STORAGE_KEYS.shift, ShiftName.Pagi)
  );
  const [cashierName, setCashierName] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.cashier, SHIFT_DEFAULT_CASHIER[ShiftName.Pagi])
  );

  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(null);
  const [addProductModalOpen, setAddProductModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#111415' : '#1F5F4A');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // ignore
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.kasbon, JSON.stringify(kasbonRecords));
    } catch {
      // ignore
    }
  }, [kasbonRecords]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.shift, JSON.stringify(activeShift));
      localStorage.setItem(STORAGE_KEYS.cashier, JSON.stringify(cashierName));
    } catch {
      // ignore
    }
  }, [activeShift, cashierName]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const unpaidKasbonCount = useMemo(
    () => kasbonRecords.filter((k) => k.status === 'belum-lunas').length,
    [kasbonRecords]
  );

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const handleAddToCart = (product: Product) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) {
          showToast(`Stok ${product.name} tersisa ${product.stock} ${product.unit}.`);
          return prev;
        }
        return prev.map((item) =>
          item.key === existing.key ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key: `${product.id}-${Date.now()}`,
          product,
          qty: 1,
        },
      ];
    });
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const nextQty = item.qty + delta;
          if (nextQty > item.product.stock) return item;
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleCheckout = ({
    paymentMethod,
    amountPaid,
    discount,
    customerName,
    customerPhone,
  }: {
    paymentMethod: PaymentMethod;
    amountPaid: number;
    discount: number;
    customerName: string;
    customerPhone: string;
  }) => {
    const trxItems: TransactionItem[] = cart.map((item) => {
      const { unitPrice, isWholesale } = getEffectiveUnitPrice(item.product, item.qty);
      return {
        productId: item.product.id,
        name: item.product.name,
        unit: item.product.unit,
        qty: item.qty,
        unitPrice,
        isWholesale,
        isSausage: item.product.isSausage,
        subtotal: unitPrice * item.qty,
      };
    });

    const subtotal = trxItems.reduce((sum, i) => sum + i.subtotal, 0);
    const appliedDiscount = Math.min(discount, subtotal);
    const total = Math.max(0, subtotal - appliedDiscount);
    const change =
      paymentMethod === PaymentMethod.Tunai ? Math.max(0, amountPaid - total) : 0;

    const nowIso = new Date().toISOString();
    const receiptNumber = generateReceiptNumber(transactions.length);

    const newTransaction: Transaction = {
      id: `trx-${Date.now()}`,
      receiptNumber,
      createdAt: nowIso,
      shift: activeShift,
      cashierName: cashierName.trim() || SHIFT_DEFAULT_CASHIER[activeShift],
      items: trxItems,
      subtotal,
      discount: appliedDiscount,
      total,
      paymentMethod,
      amountPaid,
      change,
      customerName: customerName || undefined,
    };

    setProducts((prev) =>
      prev.map((p) => {
        const soldQty = trxItems
          .filter((i) => i.productId === p.id)
          .reduce((sum, i) => sum + i.qty, 0);
        if (soldQty === 0) return p;
        return { ...p, stock: Math.max(0, p.stock - soldQty) };
      })
    );

    setTransactions((prev) => [newTransaction, ...prev]);

    if (paymentMethod === PaymentMethod.Kasbon) {
      const isAlreadyPaid = amountPaid >= total;
      const newKasbon: KasbonRecord = {
        id: `kbn-${Date.now()}`,
        customerName,
        phone: customerPhone,
        transactionId: newTransaction.id,
        receiptNumber,
        totalDebt: total,
        paidAmount: amountPaid,
        createdAt: nowIso,
        itemsSummary: trxItems.map((i) => `${i.qty}x ${i.name}`).join(', '),
        payments:
          amountPaid > 0
            ? [
                {
                  id: `pay-${Date.now()}`,
                  date: nowIso,
                  amount: amountPaid,
                  note: 'DP saat transaksi',
                },
              ]
            : [],
        status: isAlreadyPaid ? 'lunas' : 'belum-lunas',
      };
      setKasbonRecords((prev) => [newKasbon, ...prev]);
    }

    setCart([]);
    setMobileCartOpen(false);
    setActiveReceipt(newTransaction);
  };

  const handleSaveProduct = (saved: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      if (exists) {
        return prev.map((p) => (p.id === saved.id ? saved : p));
      }
      return [saved, ...prev];
    });
    setCart((prev) =>
      prev.map((c) => (c.product.id === saved.id ? { ...c, product: saved } : c))
    );
    showToast(`Produk "${saved.name}" tersimpan.`);
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
    showToast('Produk dihapus dari daftar.');
  };

  const handleQuickRestock = (productId: string, addQty: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock: p.stock + addQty } : p))
    );
    const target = products.find((p) => p.id === productId);
    if (target) {
      showToast(`Stok ${target.name} ditambah +${addQty} ${target.unit}.`);
    }
  };

  const handleRecordKasbonPayment = (kasbonId: string, amount: number, note: string) => {
    setKasbonRecords((prev) =>
      prev.map((rec) => {
        if (rec.id !== kasbonId) return rec;
        const nextPaid = Math.min(rec.totalDebt, rec.paidAmount + amount);
        return {
          ...rec,
          paidAmount: nextPaid,
          status: nextPaid >= rec.totalDebt ? 'lunas' : 'belum-lunas',
          payments: [
            ...rec.payments,
            {
              id: `pay-${Date.now()}`,
              date: new Date().toISOString(),
              amount,
              note,
            },
          ],
        };
      })
    );
    showToast('Pembayaran kasbon berhasil dicatat.');
  };

  const handleShiftChange = (shift: ShiftName) => {
    setActiveShift(shift);
    setCashierName(SHIFT_DEFAULT_CASHIER[shift]);
  };

  const navItems = [
    {
      id: ActiveView.Kasir,
      label: 'Kasir',
      shortLabel: 'Kasir',
      Icon: Store,
      meta: null,
      count: 0,
    },
    {
      id: ActiveView.Stok,
      label: 'Produk & Stok',
      shortLabel: 'Stok',
      Icon: Package,
      meta: lowStockCount > 0 ? `${lowStockCount} menipis` : null,
      count: lowStockCount,
    },
    {
      id: ActiveView.Kasbon,
      label: 'Buku Kasbon',
      shortLabel: 'Kasbon',
      Icon: BookOpen,
      meta: unpaidKasbonCount > 0 ? `${unpaidKasbonCount} aktif` : null,
      count: unpaidKasbonCount,
    },
    {
      id: ActiveView.Laporan,
      label: 'Laporan & Riwayat',
      shortLabel: 'Laporan',
      Icon: BarChart3,
      meta: null,
      count: 0,
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FCFBF8] dark:bg-[#111415]/95 dark:backdrop-blur-xl border-r border-[#E6E2D9] dark:border-white/[0.065] pb-safe">
      {/* Brand Wordmark */}
      <div className="h-[44px] px-4 flex items-center justify-between border-b border-[#EFECE5] dark:border-white/[0.06]">
        <button
          type="button"
          onClick={() => {
            setActiveView(ActiveView.Kasir);
            setMobileMenuOpen(false);
          }}
          className="font-display text-[15.5px] font-semibold tracking-tight text-[#1C1B19] dark:text-[#F4F5F3] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Warung Sosis
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden min-h-[38px] min-w-[38px] -mr-1.5 flex items-center justify-center rounded-lg text-[#6A665E] dark:text-[#8E9794] hover:bg-[#EFECE5] dark:hover:bg-[#1D2225] cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu utama">
        {navItems.map(({ id, label, Icon, meta }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveView(id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 min-h-[42px] px-3 py-2 text-[13.5px] rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#E9F2EE] dark:bg-[#162C24] dark:border dark:border-[#2A5A48]/70 text-[#174B3A] dark:text-[#7FE3BF] font-semibold dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'border border-transparent text-[#57534B] dark:text-[#CBD1CE] font-medium hover:bg-[#F1EEE7] dark:hover:bg-white/[0.04] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 ${
                    active ? 'text-[#1F5F4A] dark:text-[#5CD6AB]' : 'text-[#8A8478] dark:text-[#6A7370]'
                  }`}
                />
                <span className="truncate">{label}</span>
              </span>
              {meta && (
                <span
                  className={`text-[11px] font-mono tabular-nums shrink-0 ${
                    active ? 'text-[#1F5F4A] dark:text-[#5CD6AB]' : 'text-[#9A6324] dark:text-[#E5B567]'
                  }`}
                >
                  {meta}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* 24-Hour Shift, Cashier & PWA Install Controls */}
      <div className="p-3.5 border-t border-[#EFECE5] dark:border-white/[0.065] bg-[#F7F5F0] dark:bg-[#0E1112] space-y-2.5">
        <div>
          <label
            htmlFor="shift-selector"
            className="block text-[11px] font-medium text-[#6A665E] dark:text-[#8E9794] mb-1"
          >
            Shift Jaga 24 Jam
          </label>
          <select
            id="shift-selector"
            value={activeShift}
            onChange={(e) => handleShiftChange(e.target.value as ShiftName)}
            className="w-full min-h-[38px] px-3 py-1.5 text-sm sm:text-xs font-medium bg-white dark:bg-[#161A1C] border border-[#E2DDD3] dark:border-white/[0.08] rounded-xl text-[#1C1B19] dark:text-[#F4F5F3] focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30 transition-all"
          >
            {Object.values(ShiftName).map((shift) => (
              <option key={shift} value={shift}>
                {shift}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cashier-name"
            className="block text-[11px] font-medium text-[#6A665E] dark:text-[#8E9794] mb-1"
          >
            Nama Kasir
          </label>
          <input
            id="cashier-name"
            type="text"
            value={cashierName}
            onChange={(e) => setCashierName(e.target.value)}
            className="w-full min-h-[38px] px-3 py-1.5 text-sm sm:text-xs font-medium bg-white dark:bg-[#161A1C] border border-[#E2DDD3] dark:border-white/[0.08] rounded-xl text-[#1C1B19] dark:text-[#F4F5F3] focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30 transition-all"
          />
        </div>

        <PWAInstallButton />
      </div>
    </div>
  );

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex bg-[#F6F4EF] dark:bg-transparent text-[#1C1B19] dark:text-[#F4F5F3] transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[240px] shrink-0 h-full">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex bg-[#1C1B19]/35 dark:bg-black/70 backdrop-blur-sm">
          <div className="w-[268px] max-w-[82vw] h-full shadow-2xl">{renderSidebarContent()}</div>
          <button
            type="button"
            className="flex-1"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup latar menu"
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Serene Compact Top Bar */}
        <header className="h-[42px] lg:h-[44px] pt-safe px-2.5 sm:px-5 bg-[#FCFBF8]/95 dark:bg-[#111415]/88 backdrop-blur-xl border-b border-[#E6E2D9] dark:border-white/[0.065] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[34px] min-w-[34px] -ml-1 flex items-center justify-center rounded-lg text-[#1C1B19] dark:text-[#F4F5F3] hover:bg-[#EFECE5] dark:hover:bg-white/[0.06] shrink-0 cursor-pointer"
              aria-label="Buka pengaturan shift dan menu"
            >
              <Menu className="h-[17px] w-[17px]" />
            </button>
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="hidden sm:inline text-[10px] font-medium text-[#8A8478] dark:text-[#6A7370] whitespace-nowrap">
                Warung Sosis Madura
              </span>
              <span className="hidden sm:inline text-[#D6D1C6] dark:text-white/15 text-[10px]" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-[14.5px] lg:text-[15px] font-semibold tracking-tight text-[#1C1B19] dark:text-[#F4F5F3] truncate leading-none">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden md:inline text-[10.5px] text-[#6A665E] dark:text-[#8E9794] whitespace-nowrap mr-0.5">
              Shift {activeShift.split(' ')[0]} · {cashierName}
            </span>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Ganti ke mode siang' : 'Ganti ke mode malam'}
              title={isDark ? 'Mode Siang' : 'Mode Malam'}
              aria-pressed={isDark}
              className="inline-flex items-center justify-center gap-1.5 h-[29px] min-w-[29px] px-2 text-[10.5px] font-medium text-[#57534B] dark:text-[#E6E9E7] bg-white dark:bg-[#171B1D] border border-[#E2DDD3] dark:border-white/[0.09] hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] rounded-lg transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Sun className="h-3 w-3 text-[#E5B567]" />
              ) : (
                <Moon className="h-3 w-3 text-[#57534B]" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Siang' : 'Malam'}</span>
            </button>

            {activeView === ActiveView.Kasir ? (
              <>
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1 h-[29px] px-2 text-[11px] font-semibold text-[#174B3A] dark:text-[#7FE3BF] bg-[#E9F2EE] dark:bg-[#162C24] dark:border dark:border-[#2A5A48]/70 hover:bg-[#DCEAE3] dark:hover:bg-[#1D3B30] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label="Buka keranjang belanja"
                >
                  <ShoppingBag className="h-3 w-3 text-[#1F5F4A] dark:text-[#5CD6AB]" />
                  <span className="font-mono tabular-nums">{totalCartItems}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView(ActiveView.Stok);
                    setAddProductModalOpen(true);
                  }}
                  className="hidden lg:inline-flex items-center gap-1 h-[29px] px-2.5 text-[10.5px] font-semibold text-[#1C1B19] dark:text-[#F4F5F3] bg-white dark:bg-[#171B1D] border border-[#DFDBD1] dark:border-white/[0.09] hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] rounded-lg transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3 w-3 text-[#1F5F4A] dark:text-[#5CD6AB]" />
                  Produk Baru
                </button>
              </>
            ) : activeView === ActiveView.Stok ? (
              <button
                type="button"
                onClick={() => setAddProductModalOpen(true)}
                className="inline-flex items-center gap-1 h-[29px] px-2.5 text-[10.5px] sm:text-[11px] font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] rounded-lg transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_12px_-4px_rgba(47,158,120,0.45)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Tambah
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView(ActiveView.Kasir)}
                className="inline-flex items-center gap-1 h-[29px] px-2.5 text-[10.5px] sm:text-[11px] font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] rounded-lg transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_12px_-4px_rgba(47,158,120,0.45)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ke Kasir
              </button>
            )}
          </div>
        </header>

        {/* Quiet Offline Status Strip */}
        {!isOnline && (
          <div className="px-4 py-1.5 bg-[#F8F1E4] dark:bg-[#251E13] border-b border-[#E8D7B8] dark:border-[#4A3A20] flex items-center justify-center gap-2 text-[11px] font-medium text-[#7A511D] dark:text-[#F0C982] shrink-0">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Mode Offline — Data kasir &amp; stok tetap tersimpan di HP</span>
          </div>
        )}

        {/* Active Workspace View */}
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {activeView === ActiveView.Kasir && (
            <CashierView
              products={products}
              cart={cart}
              mobileCartOpen={mobileCartOpen}
              onOpenMobileCart={() => setMobileCartOpen(true)}
              onCloseMobileCart={() => setMobileCartOpen(false)}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onClearCart={handleClearCart}
              onCheckout={handleCheckout}
            />
          )}

          {activeView === ActiveView.Stok && (
            <InventoryView
              products={products}
              isAddModalOpen={addProductModalOpen}
              onCloseAddModal={() => setAddProductModalOpen(false)}
              onOpenAddModal={() => setAddProductModalOpen(true)}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onQuickRestock={handleQuickRestock}
            />
          )}

          {activeView === ActiveView.Kasbon && (
            <KasbonView
              records={kasbonRecords}
              onRecordPayment={handleRecordKasbonPayment}
            />
          )}

          {activeView === ActiveView.Laporan && (
            <ReportsView
              transactions={transactions}
              onViewReceipt={(trx) => setActiveReceipt(trx)}
            />
          )}
        </main>

        {/* Mobile Fixed Bottom Tab Bar */}
        <nav
          aria-label="Navigasi bawah HP"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FCFBF8]/95 dark:bg-[#111415]/90 backdrop-blur-xl border-t border-[#E6E2D9] dark:border-white/[0.065] pb-safe"
        >
          <div className="grid grid-cols-4 h-[52px]">
            {navItems.map(({ id, shortLabel, Icon, count }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[46px] transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1F5F4A] dark:text-[#5CD6AB]'
                      : 'text-[#7A756B] dark:text-[#7F8885] active:text-[#1C1B19] dark:active:text-[#F4F5F3]'
                  }`}
                >
                  <span className="relative">
                    <Icon className="h-[19px] w-[19px]" />
                    {count > 0 && (
                      <span className="absolute -top-1.5 -right-3 text-[10px] font-mono font-bold tabular-nums text-[#9A6324] dark:text-[#E5B567]">
                        {count}
                      </span>
                    )}
                  </span>
                  <span
                    className={`text-[10.5px] leading-tight whitespace-nowrap ${
                      active ? 'font-semibold' : 'font-medium'
                    }`}
                  >
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Receipt Preview, Copy WA & Thermal Print Modal */}
      <ReceiptModal
        transaction={activeReceipt}
        onClose={() => setActiveReceipt(null)}
        onCopied={() => showToast('Teks struk disalin. Siap tempel ke WhatsApp!')}
      />

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[72px] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 text-xs font-medium text-[#F6F4EF] dark:text-[#F4F5F3] bg-[#1C1B19] dark:bg-[#171B1D] dark:border dark:border-white/[0.12] rounded-xl shadow-lg dark:shadow-[0_14px_36px_-8px_rgba(0,0,0,0.85)] whitespace-nowrap max-w-[92vw] truncate"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
