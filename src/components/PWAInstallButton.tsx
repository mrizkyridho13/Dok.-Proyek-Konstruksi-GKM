import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download, Smartphone, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (Capacitor.isNativePlatform()) {
    return null;
  }

  if (isInstalled) {
    return (
      <div className="hidden sm:flex items-center gap-1 h-8 px-2.5 bg-[#14532D] text-white border border-white/30 text-[11px] font-bold whitespace-nowrap">
        <Check className="w-3 h-3 text-[#FACC15] shrink-0" />
        <span>Mode Aplikasi</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="h-8 flex items-center justify-center gap-1.5 rounded-lg bg-[#FACC15] hover:bg-yellow-300 px-3 text-[11px] md:text-xs font-extrabold text-slate-950 shadow-sm transition active:scale-95 border border-[#0B3B1E] max-w-full whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 text-slate-950 stroke-[3] shrink-0" />
        <span>Install Aplikasi (PWA)</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="h-8 flex items-center justify-center gap-1.5 rounded-lg bg-[#14532D] hover:bg-[#0B3B1E] px-2.5 text-[11px] md:text-xs font-medium text-white border border-white/30 transition max-w-full whitespace-nowrap"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
          <span>Pasang di HP</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-3 border border-[#14532D]">
              <h3 className="text-base font-bold text-slate-900">Pasang GKM DOCUPRO di iPhone</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.<br />
                2. Geser ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-lg bg-[#166534] hover:bg-[#14532D] py-2 text-xs font-bold text-white"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
