import { useMemo, useState } from 'react';
import { Download, Receipt } from 'lucide-react';
import { PaymentMethod, ShiftName, Transaction } from '../types/pos';
import { formatDateTime, formatRupiah } from '../utils/format';

interface ReportsViewProps {
  transactions: Transaction[];
  onViewReceipt: (trx: Transaction) => void;
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.Tunai]: 'Tunai',
  [PaymentMethod.QRIS]: 'QRIS',
  [PaymentMethod.Kasbon]: 'Kasbon',
};

export function ReportsView({ transactions, onViewReceipt }: ReportsViewProps) {
  const [shiftFilter, setShiftFilter] = useState<'all' | ShiftName>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (shiftFilter !== 'all' && t.shift !== shiftFilter) return false;
      if (paymentFilter !== 'all' && t.paymentMethod !== paymentFilter) return false;
      return true;
    });
  }, [transactions, shiftFilter, paymentFilter]);

  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let totalSausageQty = 0;
    let totalOtherQty = 0;
    let tunaiTotal = 0;
    let qrisTotal = 0;
    let kasbonTotal = 0;

    const productSales = new Map<
      string,
      { name: string; qty: number; revenue: number; isSausage: boolean }
    >();

    for (const trx of filteredTransactions) {
      totalRevenue += trx.total;
      if (trx.paymentMethod === PaymentMethod.Tunai) tunaiTotal += trx.total;
      if (trx.paymentMethod === PaymentMethod.QRIS) qrisTotal += trx.total;
      if (trx.paymentMethod === PaymentMethod.Kasbon) kasbonTotal += trx.total;

      for (const item of trx.items) {
        if (item.isSausage) totalSausageQty += item.qty;
        else totalOtherQty += item.qty;

        const existing = productSales.get(item.productId);
        if (existing) {
          existing.qty += item.qty;
          existing.revenue += item.subtotal;
        } else {
          productSales.set(item.productId, {
            name: item.name,
            qty: item.qty,
            revenue: item.subtotal,
            isSausage: item.isSausage,
          });
        }
      }
    }

    const topSausages = Array.from(productSales.values())
      .filter((p) => p.isSausage)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const maxRevenue = topSausages[0]?.revenue || 1;

    return {
      totalRevenue,
      totalSausageQty,
      totalOtherQty,
      tunaiTotal,
      qrisTotal,
      kasbonTotal,
      topSausages,
      maxRevenue,
    };
  }, [filteredTransactions]);

  const handleExportCsv = () => {
    const header = [
      'No Struk',
      'Waktu',
      'Shift',
      'Kasir',
      'Pelanggan',
      'Metode',
      'Total',
      'Item',
    ];
    const rows = filteredTransactions.map((t) => [
      t.receiptNumber,
      formatDateTime(t.createdAt),
      t.shift,
      t.cashierName,
      t.customerName || '-',
      PAYMENT_LABELS[t.paymentMethod],
      String(t.total),
      t.items.map((i) => `${i.qty}x ${i.name}`).join('; '),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-warung-sosis-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3.5 sm:py-5 pb-24 lg:pb-8 space-y-4 sm:space-y-5">
      {/* 4-Column Metric Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#6A665E] dark:text-[#8E9794]">Total Omzet</p>
          <p className="font-display text-xl sm:text-[26px] font-semibold tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] mt-1">
            {formatRupiah(metrics.totalRevenue)}
          </p>
          <p className="text-[11px] text-[#7A756B] dark:text-[#6A7370] mt-1 tabular-nums">
            {filteredTransactions.length} transaksi
          </p>
        </div>

        <div className="surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#6A665E] dark:text-[#8E9794]">Sosis Terjual</p>
          <p className="font-display text-xl sm:text-[26px] font-semibold tabular-nums text-[#1F5F4A] dark:text-[#5CD6AB] mt-1">
            {metrics.totalSausageQty}
            <span className="text-xs font-sans font-normal text-[#7A756B] dark:text-[#6A7370] ml-1.5">pak/pcs</span>
          </p>
          <p className="text-[11px] text-[#7A756B] dark:text-[#6A7370] mt-1 tabular-nums">
            Frozen lain: {metrics.totalOtherQty} item
          </p>
        </div>

        <div className="surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#6A665E] dark:text-[#8E9794]">Tunai &amp; QRIS</p>
          <p className="font-display text-xl sm:text-[26px] font-semibold tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] mt-1">
            {formatRupiah(metrics.tunaiTotal + metrics.qrisTotal)}
          </p>
          <p className="text-[11px] text-[#7A756B] dark:text-[#6A7370] mt-1 font-mono tabular-nums truncate">
            Tunai {formatRupiah(metrics.tunaiTotal)}
          </p>
        </div>

        <div className="surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#6A665E] dark:text-[#8E9794]">Masuk Kasbon</p>
          <p className="font-display text-xl sm:text-[26px] font-semibold tabular-nums text-[#9A6324] dark:text-[#E5B567] mt-1">
            {formatRupiah(metrics.kasbonTotal)}
          </p>
          <p className="text-[11px] text-[#7A756B] dark:text-[#6A7370] mt-1">Tempo pelanggan</p>
        </div>
      </div>

      {/* Top Selling Sausages */}
      <div className="surface-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">
              Sosis Paling Laris
            </h2>
            <p className="text-xs text-[#6A665E] dark:text-[#8E9794] mt-0.5">
              Berdasarkan nilai penjualan pada filter shift yang dipilih
            </p>
          </div>
        </div>

        {metrics.topSausages.length === 0 ? (
          <p className="text-xs text-[#7A756B] dark:text-[#8E9794] py-4">
            Belum ada penjualan sosis pada periode ini.
          </p>
        ) : (
          <div className="space-y-3.5">
            {metrics.topSausages.map((item, idx) => {
              const pct = Math.max(8, Math.round((item.revenue / metrics.maxRevenue) * 100));
              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1C1B19] dark:text-[#F4F5F3] truncate">
                      {idx + 1}. {item.name}
                    </span>
                    <span className="font-mono tabular-nums text-[#6A665E] dark:text-[#8E9794] shrink-0">
                      {item.qty} terjual ·{' '}
                      <strong className="text-[#1C1B19] dark:text-[#F4F5F3]">{formatRupiah(item.revenue)}</strong>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#EFECE5] dark:bg-[#1D2225] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1F5F4A] dark:bg-gradient-to-r dark:from-[#237B5D] dark:to-[#5CD6AB] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-[#EFECE5] dark:border-white/[0.065] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value as 'all' | ShiftName)}
              aria-label="Filter shift"
              className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 text-xs font-medium bg-[#F6F4EF] dark:bg-[#0F1213] border border-[#E6E2D9] dark:border-white/[0.08] rounded-xl text-[#1C1B19] dark:text-[#F4F5F3] focus:bg-white dark:focus:bg-[#161A1C] focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A]"
            >
              <option value="all">Semua Shift (24 Jam)</option>
              {Object.values(ShiftName).map((s) => (
                <option key={s} value={s}>
                  Shift {s}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-4 sm:flex items-center gap-1 p-1 bg-[#EFECE5] dark:bg-[#0F1213] dark:border dark:border-white/[0.06] rounded-xl">
              {(['all', PaymentMethod.Tunai, PaymentMethod.QRIS, PaymentMethod.Kasbon] as const).map(
                (m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentFilter(m)}
                    className={`min-h-[34px] sm:min-h-[26px] px-2.5 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      paymentFilter === m
                        ? 'bg-white dark:bg-[#232A2E] text-[#1C1B19] dark:text-[#F4F5F3] shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'text-[#6A665E] dark:text-[#8E9794] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3]'
                    }`}
                  >
                    {m === 'all' ? 'Semua' : PAYMENT_LABELS[m]}
                  </button>
                )
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 text-xs font-semibold text-[#1C1B19] dark:text-[#F4F5F3] bg-white dark:bg-[#171B1D] border border-[#DFDBD1] dark:border-white/[0.09] hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#1F5F4A] dark:text-[#5CD6AB]" />
            Unduh CSV
          </button>
        </div>

        {/* Mobile Transaction Cards (< md) */}
        <div className="md:hidden divide-y divide-[#EFECE5] dark:divide-white/[0.06]">
          {filteredTransactions.length === 0 ? (
            <p className="py-12 text-center text-[#7A756B] dark:text-[#8E9794] text-xs px-4">
              Belum ada riwayat transaksi untuk filter yang dipilih.
            </p>
          ) : (
            filteredTransactions.map((trx) => (
              <div key={trx.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-bold text-[#1C1B19] dark:text-[#F4F5F3]">
                      {trx.receiptNumber}
                    </p>
                    <p className="text-[11px] text-[#7A756B] dark:text-[#8E9794] mt-0.5 tabular-nums">
                      {formatDateTime(trx.createdAt)} · {trx.shift.split(' ')[0]} ·{' '}
                      {trx.cashierName}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      trx.paymentMethod === PaymentMethod.Kasbon
                        ? 'text-[#9A6324] dark:text-[#E5B567]'
                        : trx.paymentMethod === PaymentMethod.QRIS
                          ? 'text-[#2C5E7A] dark:text-[#7CC4E0]'
                          : 'text-[#1F5F4A] dark:text-[#5CD6AB]'
                    }`}
                  >
                    {PAYMENT_LABELS[trx.paymentMethod]}
                  </span>
                </div>

                <p className="text-xs text-[#57534B] dark:text-[#CBD1CE] leading-relaxed">
                  {trx.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                </p>

                {trx.customerName && (
                  <p className="text-[11px] text-[#7A756B] dark:text-[#8E9794]">Pelanggan: {trx.customerName}</p>
                )}

                <div className="flex items-center justify-between pt-2.5 border-t border-[#F1EEE7] dark:border-white/[0.06]">
                  <span className="text-sm font-bold font-mono tabular-nums text-[#1C1B19] dark:text-[#F4F5F3]">
                    {formatRupiah(trx.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewReceipt(trx)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#1C1B19] dark:text-[#F4F5F3] bg-[#F6F4EF] dark:bg-[#1D2225] border border-[#E6E2D9] dark:border-white/[0.08] active:bg-[#EFECE5] dark:active:bg-[#262C30] rounded-xl cursor-pointer"
                  >
                    <Receipt className="h-3.5 w-3.5 text-[#1F5F4A] dark:text-[#5CD6AB]" />
                    Lihat Struk
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFECE5] dark:border-white/[0.065] bg-[#FAF9F5] dark:bg-[#0F1213] text-[11px] font-semibold text-[#6A665E] dark:text-[#8E9794]">
                <th className="py-3 pl-5 pr-3">No. Struk &amp; Waktu</th>
                <th className="py-3 px-3">Shift · Kasir</th>
                <th className="py-3 px-3">Ringkasan Item</th>
                <th className="py-3 px-3">Metode</th>
                <th className="py-3 px-3 text-right">Total</th>
                <th className="py-3 pl-3 pr-5 text-right">Struk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EEE7] dark:divide-white/[0.06] text-xs">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#7A756B] dark:text-[#8E9794]">
                    Belum ada riwayat transaksi untuk filter yang dipilih.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((trx) => (
                  <tr key={trx.id} className="hover:bg-[#FAF9F5] dark:hover:bg-white/[0.025] transition-colors">
                    <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                      <p className="font-mono font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">{trx.receiptNumber}</p>
                      <p className="text-[11px] text-[#7A756B] dark:text-[#8E9794] tabular-nums">
                        {formatDateTime(trx.createdAt)}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-[#57534B] dark:text-[#CBD1CE]">
                      <span>{trx.shift.split(' ')[0]}</span>
                      <span className="text-[#C7C1B5] dark:text-white/20"> · </span>
                      <span>{trx.cashierName}</span>
                    </td>
                    <td className="py-3.5 px-3 max-w-xs">
                      <p className="text-[#45423B] dark:text-[#CBD1CE] truncate">
                        {trx.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                      </p>
                      {trx.customerName && (
                        <p className="text-[11px] text-[#7A756B] dark:text-[#8E9794] mt-0.5">
                          Pelanggan: {trx.customerName}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 font-medium whitespace-nowrap">
                      <span
                        className={
                          trx.paymentMethod === PaymentMethod.Kasbon
                            ? 'text-[#9A6324] dark:text-[#E5B567]'
                            : trx.paymentMethod === PaymentMethod.QRIS
                              ? 'text-[#2C5E7A] dark:text-[#7CC4E0]'
                              : 'text-[#1F5F4A] dark:text-[#5CD6AB]'
                        }
                      >
                        {PAYMENT_LABELS[trx.paymentMethod]}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-[#1C1B19] dark:text-[#F4F5F3] whitespace-nowrap">
                      {formatRupiah(trx.total)}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewReceipt(trx)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1B19] dark:text-[#F4F5F3] bg-[#F6F4EF] dark:bg-[#1D2225] border border-[#E6E2D9] dark:border-white/[0.08] hover:bg-[#EFECE5] dark:hover:bg-[#262C30] rounded-lg transition-colors cursor-pointer"
                      >
                        <Receipt className="h-3.5 w-3.5 text-[#1F5F4A] dark:text-[#5CD6AB]" />
                        Struk
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
