import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-medium text-[#1C1B19] dark:text-[#F4F5F3] bg-[#EFECE5] dark:bg-[#1D2225] hover:bg-[#E6E2D9] dark:hover:bg-[#262C30] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'w-full flex items-center justify-center gap-2 min-h-[42px] px-3.5 py-2 text-xs font-medium text-[#1C1B19] dark:text-[#F4F5F3] bg-[#FFFFFF] dark:bg-[#171B1D] border border-[#DFDBD1] dark:border-white/[0.08] hover:bg-[#F6F4EF] dark:hover:bg-[#1F2427] rounded-xl transition-colors whitespace-nowrap cursor-pointer dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
        }
      >
        {isInstallable ? (
          <Download className="h-4 w-4 shrink-0 text-[#1F5F4A] dark:text-[#5CD6AB]" />
        ) : (
          <Smartphone className="h-4 w-4 shrink-0 text-[#1F5F4A] dark:text-[#5CD6AB]" />
        )}
        <span>{compact ? 'Pasang HP' : 'Pasang Aplikasi di HP'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1B19]/40 dark:bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="w-full sm:max-w-sm bg-white dark:bg-[#14181A] rounded-t-3xl sm:rounded-2xl border border-[#E6E2D9] dark:border-white/[0.09] shadow-2xl overflow-hidden pb-safe dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.07)]">
            <div className="sm:hidden w-10 h-1 bg-[#D6D1C6] dark:bg-white/15 rounded-full mx-auto mt-3" />
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFECE5] dark:border-white/[0.07]">
              <h3 id="pwa-install-guide-title" className="font-display text-lg font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">
                Pasang di Layar Utama
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#6A665E] dark:text-[#8E9794] hover:bg-[#F6F4EF] dark:hover:bg-[#1D2225] cursor-pointer"
                aria-label="Tutup panduan"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-[#57534B] dark:text-[#CBD1CE] leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">Untuk iPhone / iPad (Safari):</p>
                  <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm">
                    <li>
                      Ketuk tombol <strong className="text-[#1C1B19] dark:text-[#F4F5F3]">Bagikan (Share)</strong> di
                      bagian bawah Safari.
                    </li>
                    <li>
                      Geser ke bawah lalu pilih{' '}
                      <strong className="text-[#1C1B19] dark:text-[#F4F5F3]">Tambahkan ke Layar Utama</strong>.
                    </li>
                    <li>
                      Ketuk <strong className="text-[#1C1B19] dark:text-[#F4F5F3]">Tambah</strong> untuk membuka
                      seperti aplikasi kasir HP.
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-semibold text-[#1C1B19] dark:text-[#F4F5F3]">Untuk HP Android (Chrome):</p>
                  <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm">
                    <li>
                      Buka alamat aplikasi ini di <strong className="text-[#1C1B19] dark:text-[#F4F5F3]">Chrome</strong>{' '}
                      HP Anda.
                    </li>
                    <li>
                      Ketuk menu titik tiga (<strong className="text-[#1C1B19] dark:text-[#F4F5F3]">⋮</strong>) di pojok
                      kanan atas.
                    </li>
                    <li>
                      Pilih <strong className="text-[#1C1B19] dark:text-[#F4F5F3]">Tambahkan ke layar utama</strong>{' '}
                      atau <strong className="text-[#1C1B19] dark:text-[#F4F5F3]">Instal aplikasi</strong>.
                    </li>
                  </ol>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-2 w-full min-h-[46px] rounded-xl bg-[#1F5F4A] dark:bg-gradient-to-b dark:from-[#2F9E78] dark:to-[#237B5D] hover:bg-[#174B3A] dark:hover:from-[#38B489] dark:hover:to-[#2A8F6D] text-white text-sm font-semibold transition-all dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_18px_-6px_rgba(47,158,120,0.45)] cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
