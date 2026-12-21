import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { KasbonRecord } from '../types/pos';
import { formatDateTime, formatRupiah } from '../utils/format';

interface KasbonViewProps {
  records: KasbonRecord[];
  onRecordPayment: (kasbonId: string, amount: number, note: string) => void;
}

type StatusFilter = 'all' | 'belum-lunas' | 'lunas';

export function KasbonView({ records, onRecordPayment }: KasbonViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<KasbonRecord | null>(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payNote, setPayNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const summary = useMemo(() => {
    let activeDebt = 0;
    let unpaidCustomers = 0;
    let totalCollected = 0;

    for (const r of records) {
      const remaining = Math.max(0, r.totalDebt - r.paidAmount);
      activeDebt += remaining;
      totalCollected += r.paidAmount;
      if (r.status === 'belum-lunas') unpaidCustomers += 1;
    }

    return { activeDebt, unpaidCustomers, totalCollected };
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.customerName.toLowerCase().includes(q) ||
        r.receiptNumber.toLowerCase().includes(q) ||
        r.itemsSummary.toLowerCase().includes(q)
      );
    });
  }, [records, filter, search]);

  const openPaymentModal = (rec: KasbonRecord) => {
    const remaining = Math.max(0, rec.totalDebt - rec.paidAmount);
    setSelectedRecord(rec);
    setPayAmountInput(String(remaining));
    setPayNote('');
    setError(null);
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    const remaining = Math.max(0, selectedRecord.totalDebt - selectedRecord.paidAmount);
    const amount = Number(payAmountInput.replace(/\D/g, '')) || 0;

    if (amount <= 0) {
      setError('Masukkan nominal pembayaran yang valid.');
      return;
    }
    if (amount > remaining) {
      setError(`Nominal melebihi sisa kasbon (${formatRupiah(remaining)}).`);
      return;
    }

    onRecordPayment(selectedRecord.id, amount, payNote.trim() || 'Cicilan tunai');
    setSelectedRecord(null);
    setPayAmountInput('');
    setPayNote('');
    setError(null);
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3.5 sm:py-5 pb-24 lg:pb-8 space-y-4 sm:space-y-5">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="col-span-2 sm:col-span-1 surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#6A665E] dark:text-[#8E9794]">Piutang Belum Lunas</p>
          <p className="font-display text-2xl sm:text-[26px] font-semibold tabular-nums text-[#9A6324] dark:text-[#E5B567] mt-1">
            {formatRupiah(summary.activeDebt)}
          </p>
        </div>
        <div className="surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#6A665E] dark:text-[#8E9794]">Catatan Aktif</p>
          <p className="font-display text-2xl sm:text-[26px] font-semibold tabular-nums text-[#1C1B19] dark:text-[#F4F5F3] mt-1">
            {summary.unpaidCustomers}
            <span className="block sm:inline text-xs font-sans font-normal text-[#7A756B] dark:text-[#6A7370] sm:ml-2">
              belum lunas
            </span>
          </p>
        </div>
        <div className="surface-card rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4">
          <p className="text-xs font-medium text-[#6A665E] dark:text-[#8E9794]">Sudah Dibayar</p>
          <p className="font-display text-2xl sm:text-[26px] font-semibold tabular-nums text-[#1F5F4A] dark:text-[#5CD6AB] mt-1">
            {formatRupiah(summary.totalCollected)}
          </p>
        </div>
      </div>

      {/* Ledger Table & Mobile Cards */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-[#EFECE5] dark:border-white/[0.065] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="h-3.5 w-3.5 text-[#8A8478] dark:text-[#6A7370] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama pelanggan atau struk..."
              className="w-full min-h-[40px] sm:min-h-[34px] pl-9 pr-3 py-1.5 text-base sm:text-xs bg-[#F6F4EF] dark:bg-[#0F1213] border border-[#E6E2D9] dark:border-white/[0.08] rounded-xl text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] focus:bg-white dark:focus:bg-[#161A1C] focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A] dark:focus:ring-1 dark:focus:ring-[#34B38A]/30 transition-all"
            />
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-[#EFECE5] dark:bg-[#0F1213] dark:border dark:border-white/[0.06] rounded-xl">
            {[
              { id: 'all' as const, label: 'Semua' },
              { id: 'belum-lunas' as const, label: 'Belum Lunas' },
              { id: 'lunas' as const, label: 'Lunas' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[34px] sm:min-h-[28px] px-3 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white dark:bg-[#232A2E] text-[#1C1B19] dark:text-[#F4F5F3] shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-[#6A665E] dark:text-[#8E9794] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Card List (< md) */}
        <div className="md:hidden divide-y divide-[#EFECE5] dark:divide-white/[0.06]">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-[#7A756B] dark:text-[#8E9794] text-xs px-4">
              Belum ada catatan kasbon pada filter ini.
            </p>
          ) : (
            filtered.map((rec) => {
              const remaining = Math.max(0, rec.totalDebt - rec.paidAmount);
              return (
                <div key={rec.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">{rec.customerName}</p>
                      <p className="text-[11px] font-mono text-[#7A756B] dark:text-[#8E9794] mt-0.5">
                        {rec.phone || 'Tanpa No. HP'} · {rec.receiptNumber}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap ${
                        rec.status === 'lunas'
                          ? 'text-[#1F5F4A] dark:text-[#5CD6AB]'
                          : 'text-[#9A6324] dark:text-[#E5B567]'
                      }`}
                    >
                      {rec.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}
                    </span>
                  </div>

                  <p className="text-xs text-[#57534B] dark:text-[#CBD1CE] leading-relaxed">{rec.itemsSummary}</p>

                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#F1EEE7] dark:border-white/[0.06] text-xs">
                    <div>
                      <span className="block text-[11px] text-[#8A8478] dark:text-[#6A7370]">Total Bon</span>
                      <span className="font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">
                        {formatRupiah(rec.totalDebt)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#8A8478] dark:text-[#6A7370]">Terbayar</span>
                      <span className="font-mono tabular-nums font-semibold text-[#1F5F4A] dark:text-[#5CD6AB]">
                        {formatRupiah(rec.paidAmount)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-[#8A8478] dark:text-[#6A7370]">Sisa</span>
                      <span className="font-mono tabular-nums font-bold text-[#1C1B19] dark:text-[#F4F5F3]">
                        {formatRupiah(remaining)}
                      </span>
                    </div>
                  </div>

                  {rec.status === 'belum-lunas' && (
                    <button
                      type="button"
                      onClick={() => openPaymentModal(rec)}
                      className="w-full min-h-[42px] py-2 text-xs font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] active:bg-[#174B3A] rounded-xl transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-4px_rgba(47,158,120,0.45)] cursor-pointer"
                    >
                      Catat Pembayaran / Lunasi
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFECE5] dark:border-white/[0.065] bg-[#FAF9F5] dark:bg-[#0F1213] text-[11px] font-semibold text-[#6A665E] dark:text-[#8E9794]">
                <th className="py-3 pl-5 pr-3">Pelanggan</th>
                <th className="py-3 px-3">Belanjaan &amp; Waktu</th>
                <th className="py-3 px-3 text-right">Total Bon</th>
                <th className="py-3 px-3 text-right">Terbayar</th>
                <th className="py-3 px-3 text-right">Sisa</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EEE7] dark:divide-white/[0.06] text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#7A756B] dark:text-[#8E9794]">
                    Belum ada catatan kasbon pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => {
                  const remaining = Math.max(0, rec.totalDebt - rec.paidAmount);
                  return (
                    <tr key={rec.id} className="hover:bg-[#FAF9F5] dark:hover:bg-white/[0.025] transition-colors">
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <p className="font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">{rec.customerName}</p>
                        <p className="text-[11px] text-[#7A756B] dark:text-[#8E9794] font-mono">
                          {rec.phone || 'Tanpa No. HP'} · {rec.receiptNumber}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        <p className="text-[#45423B] dark:text-[#CBD1CE] truncate">{rec.itemsSummary}</p>
                        <p className="text-[11px] text-[#8A8478] dark:text-[#6A7370] mt-0.5 tabular-nums">
                          {formatDateTime(rec.createdAt)}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-medium text-[#1C1B19] dark:text-[#F4F5F3] whitespace-nowrap">
                        {formatRupiah(rec.totalDebt)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#1F5F4A] dark:text-[#5CD6AB] whitespace-nowrap">
                        {formatRupiah(rec.paidAmount)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-[#1C1B19] dark:text-[#F4F5F3] whitespace-nowrap">
                        {formatRupiah(remaining)}
                      </td>
                      <td className="py-3.5 px-3 font-medium whitespace-nowrap">
                        {rec.status === 'lunas' ? (
                          <span className="text-[#1F5F4A] dark:text-[#5CD6AB]">Lunas</span>
                        ) : (
                          <span className="text-[#9A6324] dark:text-[#E5B567]">Belum Lunas</span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        {rec.status === 'belum-lunas' ? (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(rec)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white dark:text-[#0B0D0E] bg-[#1C1B19] dark:bg-[#F4F5F3] hover:bg-[#32302C] dark:hover:bg-[#E2E5E2] rounded-lg transition-colors cursor-pointer"
                          >
                            Bayar Bon
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#8A8478] dark:text-[#6A7370]">Selesai</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal (Bottom Sheet on Mobile) */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1B19]/40 dark:bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-white dark:bg-[#14181A] border border-[#E6E2D9] dark:border-white/[0.09] rounded-t-3xl sm:rounded-2xl shadow-2xl dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.07)] overflow-hidden pb-safe">
            <div className="sm:hidden w-10 h-1 bg-[#D6D1C6] dark:bg-white/15 rounded-full mx-auto mt-3" />
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#EFECE5] dark:border-white/[0.07]">
              <h2 className="font-display text-lg font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">
                Catat Pembayaran Kasbon
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#6A665E] dark:text-[#8E9794] hover:bg-[#F6F4EF] dark:hover:bg-[#1D2225] cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="p-5 sm:p-6 space-y-4">
              <div className="space-y-1.5 text-xs bg-[#F6F4EF] dark:bg-[#0F1213] p-4 rounded-xl border border-[#E6E2D9] dark:border-white/[0.08]">
                <div className="flex justify-between">
                  <span className="text-[#6A665E] dark:text-[#8E9794]">Pelanggan</span>
                  <span className="font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">
                    {selectedRecord.customerName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6A665E] dark:text-[#8E9794]">Sisa Kasbon</span>
                  <span className="font-mono tabular-nums font-bold text-[#9A6324] dark:text-[#E5B567]">
                    {formatRupiah(
                      Math.max(0, selectedRecord.totalDebt - selectedRecord.paidAmount)
                    )}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#45423B] dark:text-[#CBD1CE]">Nominal Bayar (Rp)</label>
                  <button
                    type="button"
                    onClick={() =>
                      setPayAmountInput(
                        String(
                          Math.max(0, selectedRecord.totalDebt - selectedRecord.paidAmount)
                        )
                      )
                    }
                    className="text-xs font-semibold text-[#1F5F4A] dark:text-[#5CD6AB] hover:underline cursor-pointer"
                  >
                    Lunasi Semua
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={payAmountInput}
                  onChange={(e) => {
                    setPayAmountInput(e.target.value.replace(/\D/g, ''));
                    setError(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F4F5F3] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#45423B] dark:text-[#CBD1CE] mb-1.5">
                  Catatan (opsional)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Mis. Bayar tunai / transfer QRIS"
                  className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm text-[#1C1B19] dark:text-[#F4F5F3] placeholder:text-[#9A9488] dark:placeholder:text-[#5C6461] bg-white dark:bg-[#0F1213] border border-[#DFDBD1] dark:border-white/[0.08] rounded-xl focus:outline-none focus:border-[#1F5F4A] dark:focus:border-[#34B38A]"
                />
              </div>

              {selectedRecord.payments.length > 0 && (
                <div className="pt-3 border-t border-[#EFECE5] dark:border-white/[0.07]">
                  <p className="text-[11px] font-semibold text-[#6A665E] dark:text-[#8E9794] mb-2">
                    Riwayat Cicilan Sebelumnya
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#57534B] dark:text-[#CBD1CE]">
                    {selectedRecord.payments.map((p) => (
                      <li key={p.id} className="flex justify-between tabular-nums">
                        <span>
                          {formatDateTime(p.date)} · {p.note}
                        </span>
                        <span className="font-mono font-semibold text-[#1F5F4A] dark:text-[#5CD6AB]">
                          {formatRupiah(p.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {error && <p className="text-xs font-medium text-[#A63232] dark:text-[#F07F7F]">{error}</p>}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EFECE5] dark:border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#57534B] dark:text-[#CBD1CE] bg-white dark:bg-[#171B1D] border border-[#DFDBD1] dark:border-white/[0.09] rounded-xl hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] rounded-xl dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-4px_rgba(47,158,120,0.45)] cursor-pointer"
                >
                  Simpan Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
