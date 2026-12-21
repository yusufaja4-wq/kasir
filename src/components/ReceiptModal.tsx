import { Check, Copy, Printer, X } from 'lucide-react';
import { PaymentMethod, Transaction } from '../types/pos';
import { formatDateTime, formatRupiah } from '../utils/format';

interface ReceiptModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onCopied?: () => void;
}

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  [PaymentMethod.Tunai]: 'Tunai',
  [PaymentMethod.QRIS]: 'QRIS',
  [PaymentMethod.Kasbon]: 'Kasbon',
};

function buildPlainTextReceipt(t: Transaction): string {
  const lines = [
    'WARUNG SOSIS MADURA',
    'Agen & Eceran Sosis Mentah / Frozen',
    '--------------------------------',
    `No Struk : ${t.receiptNumber}`,
    `Waktu    : ${formatDateTime(t.createdAt)}`,
    `Kasir    : ${t.cashierName} (${t.shift.split(' ')[0]})`,
    ...(t.customerName ? [`Pelanggan: ${t.customerName}`] : []),
    '--------------------------------',
    ...t.items.map(
      (i) =>
        `${i.name}\n  ${i.qty} ${i.unit} x ${formatRupiah(i.unitPrice)}${i.isWholesale ? ' (Grosir)' : ''} = ${formatRupiah(i.subtotal)}`
    ),
    '--------------------------------',
    `Subtotal : ${formatRupiah(t.subtotal)}`,
    ...(t.discount > 0 ? [`Diskon   : -${formatRupiah(t.discount)}`] : []),
    `TOTAL    : ${formatRupiah(t.total)}`,
    `Metode   : ${PAYMENT_LABEL[t.paymentMethod]}`,
    ...(t.paymentMethod === PaymentMethod.Kasbon
      ? [
          `DP/Bayar : ${formatRupiah(t.amountPaid)}`,
          `Sisa Bon : ${formatRupiah(Math.max(0, t.total - t.amountPaid))}`,
        ]
      : [
          `Bayar    : ${formatRupiah(t.amountPaid)}`,
          `Kembali  : ${formatRupiah(t.change)}`,
        ]),
    '--------------------------------',
    'Terima kasih, mampir lagi ya!',
    'Simpan di freezer · Buka 24 jam',
  ];
  return lines.join('\n');
}

export function ReceiptModal({ transaction, onClose, onCopied }: ReceiptModalProps) {
  if (!transaction) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = async () => {
    const text = buildPlainTextReceipt(transaction);
    try {
      await navigator.clipboard.writeText(text);
      onCopied?.();
    } catch {
      // Fallback for older mobile browsers
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      onCopied?.();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1B19]/40 dark:bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="w-full sm:max-w-md bg-white dark:bg-[#14181A] border border-[#E6E2D9] dark:border-white/[0.09] rounded-t-3xl sm:rounded-2xl shadow-xl dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.07)] overflow-hidden flex flex-col max-h-[92dvh] pb-safe">
        <div className="sm:hidden w-10 h-1 bg-[#D6D1C6] dark:bg-white/15 rounded-full mx-auto mt-2.5 shrink-0" />
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#EFECE5] dark:border-white/[0.07] shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E9F2EE] dark:bg-[#162C24] dark:border dark:border-[#2A5A48]/70 text-[#1F5F4A] dark:text-[#5CD6AB]">
              <Check className="h-4 w-4" />
            </span>
            <h2 id="receipt-modal-title" className="font-display text-lg font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">
              Struk Transaksi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#6A665E] dark:text-[#8E9794] hover:text-[#1C1B19] dark:hover:text-[#F4F5F3] hover:bg-[#EFECE5] dark:hover:bg-[#1D2225] transition-colors cursor-pointer"
            aria-label="Tutup struk"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-6 bg-[#F6F4EF] dark:bg-[#0B0D0E]">
          {/* 58mm Thermal Receipt Simulation (kept crisp paper-white for realistic preview & thermal print) */}
          <div
            id="thermal-receipt-print"
            className="mx-auto max-w-[300px] bg-white border border-[#E6E2D9] dark:border-white/10 rounded-sm px-5 py-6 font-mono text-[12px] leading-relaxed text-[#1C1B19] shadow-sm dark:shadow-[0_14px_34px_-10px_rgba(0,0,0,0.8)]"
          >
            <div className="text-center border-b border-dashed border-[#CFC9BC] pb-3 mb-3">
              <p className="text-sm font-bold tracking-tight text-[#1C1B19]">
                WARUNG SOSIS MADURA
              </p>
              <p className="text-[11px] text-[#57534B] mt-0.5">
                Agen &amp; Eceran Sosis Mentah / Frozen
              </p>
              <p className="text-[11px] text-[#7A756B]">
                Jl. Raya Kemerdekaan No. 18 · Buka 24 Jam
              </p>
            </div>

            <div className="space-y-1 text-[11px] text-[#57534B] border-b border-dashed border-[#CFC9BC] pb-3 mb-3">
              <div className="flex justify-between gap-2">
                <span>No. Struk</span>
                <span className="font-semibold text-[#1C1B19] tabular-nums">
                  {transaction.receiptNumber}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Waktu</span>
                <span className="tabular-nums">{formatDateTime(transaction.createdAt)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Kasir</span>
                <span>{transaction.cashierName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Shift</span>
                <span>{transaction.shift.split(' ')[0]}</span>
              </div>
              {transaction.customerName && (
                <div className="flex justify-between gap-2">
                  <span>Pelanggan</span>
                  <span className="font-medium text-[#1C1B19]">{transaction.customerName}</span>
                </div>
              )}
            </div>

            <div className="space-y-2.5 border-b border-dashed border-[#CFC9BC] pb-3 mb-3">
              {transaction.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`}>
                  <div className="font-medium text-[#1C1B19] leading-snug">{item.name}</div>
                  <div className="flex justify-between items-baseline text-[11px] text-[#57534B] mt-0.5">
                    <span className="tabular-nums">
                      {item.qty} {item.unit} x {formatRupiah(item.unitPrice)}
                      {item.isWholesale ? ' (Grosir)' : ''}
                    </span>
                    <span className="font-semibold text-[#1C1B19] tabular-nums">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-[11px] border-b border-dashed border-[#CFC9BC] pb-3 mb-3">
              <div className="flex justify-between">
                <span className="text-[#57534B]">Subtotal</span>
                <span className="tabular-nums">{formatRupiah(transaction.subtotal)}</span>
              </div>
              {transaction.discount > 0 && (
                <div className="flex justify-between text-[#1F5F4A]">
                  <span>Diskon</span>
                  <span className="tabular-nums">-{formatRupiah(transaction.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[13px] font-bold text-[#1C1B19] pt-1">
                <span>TOTAL</span>
                <span className="tabular-nums">{formatRupiah(transaction.total)}</span>
              </div>
            </div>

            <div className="space-y-1 text-[11px] border-b border-dashed border-[#CFC9BC] pb-3 mb-3">
              <div className="flex justify-between">
                <span className="text-[#57534B]">Pembayaran</span>
                <span className="font-semibold text-[#1C1B19]">
                  {PAYMENT_LABEL[transaction.paymentMethod]}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534B]">
                  {transaction.paymentMethod === PaymentMethod.Kasbon ? 'DP / Bayar Awal' : 'Bayar'}
                </span>
                <span className="tabular-nums">{formatRupiah(transaction.amountPaid)}</span>
              </div>
              {transaction.paymentMethod === PaymentMethod.Kasbon ? (
                <div className="flex justify-between font-semibold text-[#9A6324]">
                  <span>Sisa Kasbon</span>
                  <span className="tabular-nums">
                    {formatRupiah(Math.max(0, transaction.total - transaction.amountPaid))}
                  </span>
                </div>
              ) : (
                <div className="flex justify-between">
                  <span className="text-[#57534B]">Kembalian</span>
                  <span className="font-semibold tabular-nums">
                    {formatRupiah(transaction.change)}
                  </span>
                </div>
              )}
            </div>

            <div className="text-center text-[11px] text-[#7A756B] space-y-0.5 pt-1">
              <p className="font-medium text-[#45423B]">Terima kasih, mampir lagi ya!</p>
              <p>Simpan di freezer · Buka 24 jam nonstop</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 px-4 sm:px-5 py-3.5 border-t border-[#EFECE5] dark:border-white/[0.07] bg-white dark:bg-[#111415] shrink-0">
          <button
            type="button"
            onClick={handleCopyText}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1C1B19] dark:text-[#F4F5F3] bg-white dark:bg-[#171B1D] border border-[#DFDBD1] dark:border-white/[0.09] rounded-xl hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="h-4 w-4" />
            Salin WA
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1C1B19] dark:text-[#F4F5F3] bg-white dark:bg-[#171B1D] border border-[#DFDBD1] dark:border-white/[0.09] rounded-xl hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Cetak
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] rounded-xl hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_18px_-6px_rgba(47,158,120,0.45)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Transaksi Baru
          </button>
        </div>
      </div>
    </div>
  );
}
