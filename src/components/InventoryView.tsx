import { useMemo, useRef, useState } from 'react';
import { Camera, ImagePlus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { IMAGE_PRESET_OPTIONS, PRODUCT_IMAGES } from '../data/initialData';
import { Product, ProductCategory } from '../types/pos';
import { CATEGORY_LABELS, formatRupiah, SHORT_CATEGORY_LABELS } from '../utils/format';
import { compressProductImage } from '../utils/image';
import { ProductThumbnail } from './ProductThumbnail';

interface InventoryViewProps {
  products: Product[];
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  onOpenAddModal: () => void;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onQuickRestock: (productId: string, addQty: number) => void;
}

interface ProductFormState {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unit: string;
  weightInfo: string;
  price: string;
  wholesalePrice: string;
  wholesaleMinQty: string;
  stock: string;
  minStock: string;
  imageUrl: string;
}

const EMPTY_FORM: ProductFormState = {
  id: '',
  sku: '',
  name: '',
  category: ProductCategory.SosisAyam,
  unit: 'pak',
  weightInfo: '',
  price: '',
  wholesalePrice: '',
  wholesaleMinQty: '',
  stock: '20',
  minStock: '5',
  imageUrl: PRODUCT_IMAGES.ayamMentah,
};

export function InventoryView({
  products,
  isAddModalOpen,
  onCloseAddModal,
  onOpenAddModal,
  onSaveProduct,
  onDeleteProduct,
  onQuickRestock,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [quickPhotoTarget, setQuickPhotoTarget] = useState<Product | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const quickPhotoInputRef = useRef<HTMLInputElement>(null);

  const handleFormPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessingPhoto(true);
    setFormError(null);
    try {
      const dataUrl = await compressProductImage(file);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleQuickPhotoTrigger = (product: Product) => {
    setQuickPhotoTarget(product);
    quickPhotoInputRef.current?.click();
  };

  const handleQuickPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !quickPhotoTarget) return;

    try {
      const dataUrl = await compressProductImage(file);
      onSaveProduct({ ...quickPhotoTarget, imageUrl: dataUrl });
    } catch {
      // ignore invalid file silently or user can retry via modal
    } finally {
      setQuickPhotoTarget(null);
    }
  };

  const modalVisible = isAddModalOpen || editingProduct !== null;

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setForm({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      unit: p.unit,
      weightInfo: p.weightInfo ?? '',
      price: String(p.price),
      wholesalePrice: p.wholesalePrice ? String(p.wholesalePrice) : '',
      wholesaleMinQty: p.wholesaleMinQty ? String(p.wholesaleMinQty) : '',
      stock: String(p.stock),
      minStock: String(p.minStock),
      imageUrl: p.imageUrl,
    });
    setFormError(null);
  };

  const closeModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    onCloseAddModal();
  };

  const handleOpenFreshAdd = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      sku: `SOS-${String(products.length + 1).padStart(3, '0')}`,
    });
    setFormError(null);
    onOpenAddModal();
  };

  const stats = useMemo(() => {
    const sausageCount = products.filter((p) => p.isSausage).length;
    const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
    const totalInventoryValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);
    return { sausageCount, lowStockCount, totalInventoryValue };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (onlyLowStock && p.stock > p.minStock) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [products, search, categoryFilter, onlyLowStock]);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(form.price);
    const stockNum = Number(form.stock);
    const minStockNum = Number(form.minStock) || 5;
    const wholesalePriceNum = form.wholesalePrice ? Number(form.wholesalePrice) : undefined;
    const wholesaleMinNum = form.wholesaleMinQty ? Number(form.wholesaleMinQty) : undefined;

    if (!form.name.trim()) {
      setFormError('Nama produk wajib diisi.');
      return;
    }
    if (!priceNum || priceNum <= 0) {
      setFormError('Harga eceran harus lebih dari 0.');
      return;
    }
    if (Number.isNaN(stockNum) || stockNum < 0) {
      setFormError('Stok tidak boleh negatif.');
      return;
    }

    const isSausage = form.category !== ProductCategory.Pelengkap;
    const saved: Product = {
      id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
      sku: form.sku.trim() || `SOS-${String(products.length + 1).padStart(3, '0')}`,
      name: form.name.trim(),
      category: form.category,
      unit: form.unit.trim() || 'pak',
      weightInfo: form.weightInfo.trim() || undefined,
      price: priceNum,
      wholesalePrice:
        wholesalePriceNum && wholesalePriceNum > 0 ? wholesalePriceNum : undefined,
      wholesaleMinQty:
        wholesalePriceNum && wholesalePriceNum > 0 ? wholesaleMinNum || 3 : undefined,
      stock: stockNum,
      minStock: minStockNum,
      imageUrl: form.imageUrl || PRODUCT_IMAGES.ayamMentah,
      isSausage,
    };

    onSaveProduct(saved);
    closeModal();
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3.5 sm:py-5 pb-24 lg:pb-8 space-y-4 sm:space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#7A756B] dark:text-[#8E9794]">Varian Produk</p>
          <p className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] mt-1">
            {products.length}
            <span className="block sm:inline text-[11px] sm:text-xs font-sans font-normal text-[#8A8478] dark:text-[#6A7370] sm:ml-2">
              {stats.sausageCount} aneka sosis
            </span>
          </p>
        </div>
        <div className="surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#7A756B] dark:text-[#8E9794]">Stok Menipis</p>
          <p
            className={`font-display text-2xl sm:text-[26px] font-semibold tracking-tight tabular-nums mt-1 ${
              stats.lowStockCount > 0
                ? 'text-[#9A6324] dark:text-[#E5B567]'
                : 'text-[#1F5F4A] dark:text-[#5CD6AB]'
            }`}
          >
            {stats.lowStockCount}
            <span className="block sm:inline text-[11px] sm:text-xs font-sans font-normal text-[#8A8478] dark:text-[#6A7370] sm:ml-2">
              perlu kulakan
            </span>
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#7A756B] dark:text-[#8E9794]">Estimasi Nilai Stok</p>
          <p className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] mt-1">
            {formatRupiah(stats.totalInventoryValue)}
          </p>
        </div>
      </div>

      {/* Controls & Data Table */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-[#EFECE5] dark:border-white/[0.065] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 flex-1">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="h-3.5 w-3.5 text-[#9A9488] dark:text-[#6A7370] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau SKU..."
                className="w-full min-h-[40px] sm:min-h-[34px] pl-9 pr-3 py-1.5 text-base sm:text-xs text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-[#F6F4EF] dark:bg-[#0F1213] border border-[#E6E2D9] dark:border-white/[0.08] rounded-xl focus:bg-white dark:focus:bg-[#161A1C] focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30 transition-all"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | ProductCategory)}
                aria-label="Filter kategori produk"
                className="flex-1 sm:flex-none min-h-[40px] sm:min-h-[34px] px-3 py-1.5 text-xs font-medium bg-[#F6F4EF] dark:bg-[#0F1213] border border-[#E6E2D9] dark:border-white/[0.08] rounded-xl text-[#45423B] dark:text-[#CBD1CE] focus:bg-white dark:focus:bg-[#161A1C] focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-all"
              >
                <option value="all">Semua Kategori</option>
                {Object.values(ProductCategory).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyLowStock((prev) => !prev)}
                className={`min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  onlyLowStock
                    ? 'bg-[#F8F1E4] dark:bg-[#251E13] border-[#DEC499] dark:border-[#4A3A20] text-[#855219] dark:text-[#F0C982]'
                    : 'bg-white dark:bg-[#171B1D] border-[#E6E2D9] dark:border-white/[0.08] text-[#57534B] dark:text-[#CBD1CE] hover:bg-[#FAF9F5] dark:hover:bg-[#1F2427]'
                }`}
              >
                Menipis ({stats.lowStockCount})
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenFreshAdd}
            className="hidden lg:inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] rounded-xl transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-4px_rgba(47,158,120,0.45)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Produk
          </button>
        </div>

        {/* Hidden Quick Photo Input for 1-Tap Thumbnail Change */}
        <input
          ref={quickPhotoInputRef}
          type="file"
          accept="image/*"
          onChange={handleQuickPhotoChange}
          className="hidden"
          aria-hidden="true"
        />

        {/* Mobile Card List (< md) */}
        <div className="md:hidden divide-y divide-[#F1EEE7] dark:divide-white/[0.06]">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-[#7A756B] dark:text-[#8E9794] text-xs px-4">
              Tidak ada produk yang cocok dengan filter saat ini.
            </p>
          ) : (
            filtered.map((p) => {
              const isOut = p.stock <= 0;
              const isLow = !isOut && p.stock <= p.minStock;
              return (
                <div key={p.id} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleQuickPhotoTrigger(p)}
                      className="relative h-14 w-[72px] rounded-xl shrink-0 border border-[#E6E2D9] dark:border-white/[0.08] overflow-hidden group cursor-pointer"
                      aria-label={`Ganti foto ${p.name}`}
                      title="Ketuk untuk ganti foto"
                    >
                      <ProductThumbnail
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-full w-full"
                      />
                      <span className="absolute bottom-1 right-1 h-5 w-5 rounded-md bg-[#1C1B19]/65 text-white flex items-center justify-center">
                        <Camera className="h-3 w-3" />
                      </span>
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1C1B19] dark:text-[#F4F5F3] leading-snug">{p.name}</p>
                      <p className="text-xs text-[#7A756B] dark:text-[#8E9794] mt-0.5 truncate">
                        {SHORT_CATEGORY_LABELS[p.category]}
                        {p.weightInfo ? ` · ${p.weightInfo}` : ''}
                      </p>
                      <div className="flex items-baseline justify-between gap-2 mt-1.5">
                        <span className="text-sm font-semibold font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3]">
                          {formatRupiah(p.price)}
                          <span className="text-[11px] font-sans font-normal text-[#8A8478] dark:text-[#6A7370]">
                            /{p.unit}
                          </span>
                        </span>
                        <span
                          className={`text-xs font-mono font-semibold tabular-nums ${
                            isOut
                              ? 'text-[#A63232] dark:text-[#F07F7F]'
                              : isLow
                                ? 'text-[#9A6324] dark:text-[#E5B567]'
                                : 'text-[#1F5F4A] dark:text-[#5CD6AB]'
                          }`}
                        >
                          Stok {p.stock} {p.unit}
                        </span>
                      </div>
                      {p.wholesalePrice && p.wholesaleMinQty && (
                        <p className="text-[11px] font-mono tabular-nums text-[#7A756B] dark:text-[#8E9794] mt-0.5">
                          Grosir ≥{p.wholesaleMinQty}: {formatRupiah(p.wholesalePrice)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onQuickRestock(p.id, 10)}
                      className="flex-1 min-h-[40px] px-3 py-2 text-xs font-semibold text-[#1C1B19] dark:text-[#F4F5F3] bg-[#F6F4EF] dark:bg-[#1D2225] border border-[#E6E2D9] dark:border-white/[0.08] active:bg-[#EFECE5] dark:active:bg-[#262C30] rounded-xl cursor-pointer"
                    >
                      +10 Stok
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#45423B] dark:text-[#CBD1CE] bg-white dark:bg-[#171B1D] border border-[#E6E2D9] dark:border-white/[0.08] active:bg-[#FAF9F5] dark:active:bg-[#1F2427] rounded-xl cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Ubah
                    </button>
                    {confirmDeleteId === p.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteProduct(p.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#A63232] dark:bg-[#B83B3B] rounded-xl cursor-pointer"
                      >
                        Hapus?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#8A8478] dark:text-[#6A7370] active:text-[#A63232] dark:active:text-[#F07F7F] active:bg-[#F9EFEF] dark:active:bg-[#2B181A] bg-white dark:bg-[#171B1D] border border-[#E6E2D9] dark:border-white/[0.08] rounded-xl cursor-pointer"
                        aria-label={`Hapus ${p.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFECE5] dark:border-white/[0.065] bg-[#FAF9F5] dark:bg-[#0F1213] text-[11px] font-semibold text-[#7A756B] dark:text-[#8E9794]">
                <th className="py-3 pl-5 pr-3">Produk</th>
                <th className="py-3 px-3">Kategori</th>
                <th className="py-3 px-3 text-right">Harga Ecer</th>
                <th className="py-3 px-3 text-right">Harga Grosir</th>
                <th className="py-3 px-3 text-right">Stok</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EEE7] dark:divide-white/[0.06] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#7A756B] dark:text-[#8E9794] text-xs">
                    Tidak ada produk yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isOut = p.stock <= 0;
                  const isLow = !isOut && p.stock <= p.minStock;
                  return (
                    <tr key={p.id} className="hover:bg-[#FAF9F5] dark:hover:bg-white/[0.025] transition-colors">
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex items-center gap-3 min-w-[210px]">
                          <button
                            type="button"
                            onClick={() => handleQuickPhotoTrigger(p)}
                            className="relative h-10 w-[52px] rounded-lg shrink-0 border border-[#E6E2D9] dark:border-white/[0.08] overflow-hidden group cursor-pointer"
                            aria-label={`Ganti foto ${p.name}`}
                            title="Klik untuk ganti foto produk"
                          >
                            <ProductThumbnail
                              src={p.imageUrl}
                              alt={p.name}
                              className="h-full w-full"
                            />
                            <span className="absolute inset-0 bg-[#1C1B19]/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Camera className="h-3.5 w-3.5" />
                            </span>
                          </button>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1C1B19] dark:text-[#F4F5F3] truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] font-mono text-[#7A756B] dark:text-[#8E9794]">
                              {p.sku} · /{p.unit}
                              {p.weightInfo ? ` · ${p.weightInfo}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#57534B] dark:text-[#CBD1CE] whitespace-nowrap">
                        {SHORT_CATEGORY_LABELS[p.category]}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold text-[#1C1B19] dark:text-[#F4F5F3] whitespace-nowrap">
                        {formatRupiah(p.price)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[#57534B] dark:text-[#CBD1CE] whitespace-nowrap">
                        {p.wholesalePrice && p.wholesaleMinQty
                          ? `${formatRupiah(p.wholesalePrice)} (≥${p.wholesaleMinQty})`
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold text-[#1C1B19] dark:text-[#F4F5F3] whitespace-nowrap">
                        {p.stock} {p.unit}
                      </td>
                      <td className="py-3 px-3 text-xs font-medium whitespace-nowrap">
                        {isOut ? (
                          <span className="text-[#A63232] dark:text-[#F07F7F]">Habis</span>
                        ) : isLow ? (
                          <span className="text-[#9A6324] dark:text-[#E5B567]">Stok Menipis</span>
                        ) : (
                          <span className="text-[#1F5F4A] dark:text-[#5CD6AB]">Aman</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onQuickRestock(p.id, 10)}
                            className="px-2.5 py-1.5 text-[11px] font-mono font-semibold text-[#1C1B19] dark:text-[#F4F5F3] bg-[#F6F4EF] dark:bg-[#1D2225] border border-[#E6E2D9] dark:border-white/[0.08] hover:bg-[#EFECE5] dark:hover:bg-[#262C30] rounded-lg transition-colors cursor-pointer"
                            title="Tambah stok 10"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="h-8 w-8 inline-flex items-center justify-center text-[#6A665E] dark:text-[#8E9794] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3] hover:bg-[#EFECE5] dark:hover:bg-[#1D2225] rounded-lg transition-colors cursor-pointer"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {confirmDeleteId === p.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(p.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#A63232] dark:bg-[#B83B3B] rounded-lg cursor-pointer"
                            >
                              Hapus?
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              className="h-8 w-8 inline-flex items-center justify-center text-[#8A8478] dark:text-[#6A7370] hover:text-[#A63232] dark:hover:text-[#F07F7F] hover:bg-[#F9EFEF] dark:hover:bg-[#2B181A] rounded-lg transition-colors cursor-pointer"
                              aria-label={`Hapus ${p.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal (Bottom Sheet on Mobile) */}
      {modalVisible && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1B19]/40 dark:bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg bg-white dark:bg-[#14181A] border border-[#E6E2D9] dark:border-white/[0.09] rounded-t-3xl sm:rounded-2xl shadow-xl dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.07)] overflow-hidden pb-safe">
            <div className="sm:hidden w-10 h-1 bg-[#D6D1C6] dark:bg-white/15 rounded-full mx-auto mt-2.5" />
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#EFECE5] dark:border-white/[0.07]">
              <h2 className="font-display text-lg font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">
                {editingProduct ? 'Ubah Produk Sosis' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#6A665E] dark:text-[#8E9794] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3] hover:bg-[#EFECE5] dark:hover:bg-[#1D2225] transition-colors cursor-pointer"
                aria-label="Tutup form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-4 sm:p-5 space-y-4 max-h-[80dvh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Mis. Champ Sosis Ayam 500g"
                    className="w-full px-3 py-2 text-base sm:text-sm text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">Kode SKU</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="SOS-025"
                    className="w-full px-3 py-2 text-base sm:text-sm font-mono text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProductCategory })
                    }
                    className="w-full px-3 py-2 text-base sm:text-sm text-[#1C1B19] dark:text-[#F4F5F3] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl bg-white dark:bg-[#0F1213] focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                  >
                    {Object.values(ProductCategory).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">Satuan</label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="pak / pcs / 250g / ikat"
                    className="w-full px-3 py-2 text-base sm:text-sm text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">
                  Berat / Isi Kemasan (opsional)
                </label>
                <input
                  type="text"
                  value={form.weightInfo}
                  onChange={(e) => setForm({ ...form, weightInfo: e.target.value })}
                  placeholder="Mis. 500g · isi 15"
                  className="w-full px-3 py-2 text-base sm:text-sm text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">
                    Harga Ecer (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="8500"
                    className="w-full px-3 py-2 text-base sm:text-sm font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">
                    Harga Grosir (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.wholesalePrice}
                    onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
                    placeholder="Opsional"
                    className="w-full px-3 py-2 text-base sm:text-sm font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">
                    Min. Grosir
                  </label>
                  <input
                    type="number"
                    min={2}
                    value={form.wholesaleMinQty}
                    onChange={(e) => setForm({ ...form, wholesaleMinQty: e.target.value })}
                    placeholder="5"
                    className="w-full px-3 py-2 text-base sm:text-sm font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">
                    Stok Saat Ini
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3 py-2 text-base sm:text-sm font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1">
                    Batas Peringatan Stok
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                    className="w-full px-3 py-2 text-base sm:text-sm font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE]">Foto Produk</label>
                  {form.imageUrl.startsWith('data:') && (
                    <span className="text-[11px] font-medium text-[#1F5F4A] dark:text-[#5CD6AB]">
                      Foto kustom dipilih
                    </span>
                  )}
                </div>

                {/* Live Preview + Camera / Gallery Upload */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 bg-[#F6F4EF] dark:bg-[#0F1213] border border-[#E6E2D9] dark:border-white/[0.08] rounded-2xl">
                  <ProductThumbnail
                    src={form.imageUrl}
                    alt={form.name || 'Pratinjau foto produk'}
                    className="h-28 sm:h-20 w-full sm:w-28 rounded-xl border border-[#E6E2D9] dark:border-white/[0.08] shrink-0"
                  />

                  <div className="flex-1 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isProcessingPhoto}
                        onClick={() => cameraInputRef.current?.click()}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 text-xs font-semibold text-white dark:text-[#0B0D0E] bg-[#1C1B19] dark:bg-[#F4F5F3] hover:bg-[#32302C] dark:hover:bg-[#E2E5E2] disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Camera className="h-4 w-4 shrink-0" />
                        Kamera HP
                      </button>
                      <button
                        type="button"
                        disabled={isProcessingPhoto}
                        onClick={() => galleryInputRef.current?.click()}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 text-xs font-semibold text-[#1C1B19] dark:text-[#F4F5F3] bg-white dark:bg-[#171B1D] border border-[#DFDBD1] dark:border-white/[0.09] hover:bg-[#FAF9F5] dark:hover:bg-[#1F2427] disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ImagePlus className="h-4 w-4 shrink-0" />
                        Galeri
                      </button>
                    </div>
                    <p className="text-[11px] text-[#7A756B] dark:text-[#8E9794]">
                      {isProcessingPhoto
                        ? 'Mengompres foto...'
                        : 'Foto otomatis disesuaikan ke rasio 4:3 agar ringan di HP.'}
                    </p>
                  </div>

                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFormPhotoChange}
                    className="hidden"
                  />
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFormPhotoChange}
                    className="hidden"
                  />
                </div>

                {/* Preset Built-in Photos */}
                <div>
                  <p className="text-[11px] text-[#7A756B] dark:text-[#8E9794] mb-1.5">Atau pilih foto bawaan:</p>
                  <div className="grid grid-cols-3 gap-2">
                    {IMAGE_PRESET_OPTIONS.map((opt) => {
                      const active = form.imageUrl === opt.url;
                      return (
                        <button
                          key={opt.url}
                          type="button"
                          onClick={() => setForm({ ...form, imageUrl: opt.url })}
                          className={`p-1.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#1F5F4A] dark:border-[#34B38A] bg-[#E9F2EE]/60 dark:bg-[#162C24]'
                              : 'border-[#E6E2D9] dark:border-white/[0.075] hover:border-[#CFC9BC] dark:hover:border-white/[0.16]'
                          }`}
                        >
                          <ProductThumbnail
                            src={opt.url}
                            alt={opt.label}
                            className="h-12 w-full rounded-lg object-cover"
                          />
                          <span className="block text-[11px] font-medium text-[#45423B] dark:text-[#CBD1CE] truncate mt-1">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {formError && <p className="text-xs font-medium text-[#A63232] dark:text-[#F07F7F]">{formError}</p>}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFECE5] dark:border-white/[0.07]">
                <button
                  type="button"
                  onClick={closeModal}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#57534B] dark:text-[#CBD1CE] bg-white dark:bg-[#171B1D] border border-[#DFDBD1] dark:border-white/[0.09] rounded-xl hover:bg-[#FAF9F5] dark:hover:bg-[#1F2427] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 text-xs font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] rounded-xl transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-4px_rgba(47,158,120,0.45)] cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
