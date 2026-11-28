import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Eye,
  FileDown,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  WifiOff,
  Building,
  Maximize2,
  Minimize2,
  Download,
  Share2,
} from 'lucide-react';
import { ReportMeta } from '../types/report';
import { PWAInstallButton } from './PWAInstallButton';
import { useOnlineStatus } from '../hooks/usePWAInstall';

const GITHUB_RELEASES_FALLBACK_URL =
  'https://github.com/mrizkyridho13/Dok.-Proyek-Konstruksi-GKM/releases/latest';
const GITHUB_RELEASES_API_URL =
  'https://api.github.com/repos/mrizkyridho13/Dok.-Proyek-Konstruksi-GKM/releases/latest';

function isSafeGithubDownloadUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'github.com' || parsed.hostname.endsWith('.githubusercontent.com'))
    );
  } catch {
    return false;
  }
}

interface HeaderProps {
  meta: ReportMeta;
  activeSheetNumber: number;
  totalSheets: number;
  onUpdateMeta: (newMeta: ReportMeta) => void;
  onTogglePhotoFitMode: () => void;
  onOpenMetaModal: () => void;
  onOpenPreview: () => void;
  onDownloadPDF: () => void;
  onDownloadCurrentJPG: () => void;
  onDownloadDOCX: () => void;
  onOpenShareModal: () => void;
  isSaving: boolean;
  isExporting: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  meta,
  onUpdateMeta,
  onTogglePhotoFitMode,
  onOpenMetaModal,
  onOpenPreview,
  onDownloadPDF,
  onDownloadCurrentJPG,
  onDownloadDOCX,
  onOpenShareModal,
  isSaving,
  isExporting,
}) => {
  const isOnline = useOnlineStatus();
  const isNativeApp = Capacitor.isNativePlatform();
  const isFillMode = (meta.photoFitMode || 'original') === 'fill';
  const [apkDownloadUrl, setApkDownloadUrl] = useState<string>(GITHUB_RELEASES_FALLBACK_URL);

  useEffect(() => {
    if (isNativeApp) return;

    const controller = new AbortController();
    let active = true;

    const resolveLatestApkUrl = async () => {
      try {
        const res = await fetch(GITHUB_RELEASES_API_URL, {
          headers: { Accept: 'application/vnd.github+json' },
          signal: controller.signal,
        });
        if (!res.ok) return;

        const data = (await res.json()) as {
          html_url?: string;
          assets?: Array<{ name?: string; browser_download_url?: string }>;
        };

        const assets = Array.isArray(data.assets) ? data.assets : [];
        const preferredAsset =
          assets.find(
            (a) =>
              typeof a.name === 'string' &&
              a.name.toLowerCase() === 'gkm-docupro.apk' &&
              isSafeGithubDownloadUrl(a.browser_download_url)
          ) ||
          assets.find(
            (a) =>
              typeof a.name === 'string' &&
              a.name.toLowerCase().endsWith('.apk') &&
              isSafeGithubDownloadUrl(a.browser_download_url)
          );

        if (!active) return;

        if (preferredAsset && isSafeGithubDownloadUrl(preferredAsset.browser_download_url)) {
          setApkDownloadUrl(preferredAsset.browser_download_url);
        } else if (isSafeGithubDownloadUrl(data.html_url)) {
          setApkDownloadUrl(data.html_url);
        }
      } catch {
        // Keep fallback URL to /releases/latest on network/offline/rate-limit errors
      }
    };

    void resolveLatestApkUrl();

    return () => {
      active = false;
      controller.abort();
    };
  }, [isNativeApp]);

  const handleToggleLabels = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(20);
    }
    onUpdateMeta({
      ...meta,
      showBeforeAfterLabels: !meta.showBeforeAfterLabels,
    });
  };

  return (
    <header className="w-full max-w-full overflow-x-hidden bg-[#166534] text-white border-b-2 border-[#052E16] select-none shadow-xs">
      <div className="w-full max-w-full sm:max-w-md md:max-w-3xl lg:max-w-4xl mx-auto px-2.5 sm:px-4 py-2 md:py-2.5 space-y-2 overflow-x-hidden">
        {/* Row 1: Brand & Top Utilities with GKM Logo */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 max-w-full">
            <img
              src="/logo.jpg"
              alt="Logo PT. Griya Konstruksi Mandiri"
              className="w-14 h-8 md:w-16 md:h-9 rounded-sm object-contain bg-white px-1 py-0.5 border border-[#052E16] shrink-0 shadow-2xs"
            />
            <div className="min-w-0 leading-tight">
              <div className="font-black text-xs md:text-sm tracking-tight text-white uppercase truncate">
                GKM DOCUPRO
              </div>
              <div className="text-[10px] md:text-xs text-white/90 font-medium truncate">
                {(meta.companyName || 'PT. GRIYA KONSTRUKSI MANDIRI').trim()} &bull; {meta.workCategory || 'Sipil'}
              </div>
            </div>
          </div>

          <div className="w-full sm:w-auto flex flex-wrap items-center gap-2 min-w-0 sm:ml-auto">
            {!isNativeApp && (
              <>
                <PWAInstallButton />
                <a
                  href={apkDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-2.5 rounded-lg bg-[#14532D] hover:bg-[#0B3B1E] active:bg-[#052E16] text-[#FACC15] border border-[#FACC15]/60 text-[11px] md:text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition active:scale-95 max-w-full whitespace-nowrap"
                  title="Download aplikasi Android resmi terbaru (GKM-DocuPro.apk)"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-[#FACC15] shrink-0"
                  >
                    <path d="M17.523 15.341a.999.999 0 0 1-1-.999c0-.552.448-1 1-1s1 .448 1 1a.999.999 0 0 1-1 .999zm-11.046 0a.999.999 0 0 1-1-.999c0-.552.448-1 1-1s1 .448 1 1a.999.999 0 0 1-1 .999zm11.404-6.02l1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.568.152l-2.022 3.503C15.611 8.263 13.86 7.875 12 7.875c-1.86 0-3.611.388-5.136 1.074L4.842 5.446a.416.416 0 0 0-.568-.152.416.416 0 0 0-.152.567l1.997 3.46C2.688 11.187.343 14.658 0 18.75h24c-.343-4.092-2.688-7.563-6.119-9.429z" />
                  </svg>
                  <Download className="w-3 h-3 text-[#FACC15] shrink-0" />
                  <span>Download APK</span>
                </a>
              </>
            )}
            <button
              type="button"
              onClick={onOpenMetaModal}
              className="h-8 px-2.5 md:px-3 bg-[#14532D] hover:bg-[#0B3B1E] active:bg-[#052E16] text-white border border-white/30 text-[11px] md:text-xs font-bold flex items-center justify-center gap-1 transition active:scale-95 max-w-full whitespace-nowrap"
              title="Isi Kop Laporan Proyek (Nama Proyek, Lokasi, Kategori, Item, Pelaksana, Tanggal)"
            >
              <Building className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#FACC15] shrink-0" />
              <span>Data Proyek</span>
            </button>
          </div>
        </div>

        {/* Row 2: Action & Export Buttons (Pratinjau, JPG, PDF, Word) + Share */}
        <div className="flex items-stretch gap-1.5 md:gap-2">
          <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-1.5 md:gap-2 min-w-0">
            <button
              type="button"
              onClick={onOpenPreview}
              className="h-9 md:h-10 bg-[#14532D] hover:bg-[#0B3B1E] active:bg-[#052E16] text-white border border-white/25 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-98"
              title="Pratinjau hasil lembar A4 sebelum diunduh"
            >
              <Eye className="w-3.5 h-3.5 text-white shrink-0" />
              <span>Pratinjau</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onDownloadCurrentJPG}
              className="h-9 md:h-10 bg-[#14532D] hover:bg-[#0B3B1E] active:bg-[#052E16] disabled:opacity-40 text-white border border-white/25 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-98"
              title="Unduh lembar ini format JPG untuk dikirim via WhatsApp"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span>Unduh JPG</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onDownloadPDF}
              className="h-9 md:h-10 bg-white hover:bg-green-50 active:bg-green-100 disabled:opacity-40 text-[#052E16] border border-[#0B3B1E] font-black text-xs flex items-center justify-center gap-1.5 transition active:scale-98 shadow-2xs"
              title="Unduh seluruh halaman dalam 1 file PDF A4"
            >
              <FileDown className="w-3.5 h-3.5 text-[#14532D] stroke-[2.5] shrink-0" />
              <span>Unduh PDF</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onDownloadDOCX}
              className="h-9 md:h-10 bg-[#14532D] hover:bg-[#0B3B1E] active:bg-[#052E16] disabled:opacity-40 text-white border border-white/25 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-98"
              title="Unduh format Word (.docx) agar dapat diedit manual oleh admin proyek"
            >
              <FileText className="w-3.5 h-3.5 text-white shrink-0" />
              <span>Unduh Word</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isExporting}
            onClick={onOpenShareModal}
            className="w-10 md:w-11 shrink-0 bg-[#FACC15] hover:bg-yellow-300 active:bg-yellow-400 disabled:opacity-40 text-slate-950 border border-[#0B3B1E] flex items-center justify-center transition active:scale-95 shadow-2xs"
            title="Bagikan laporan (PDF / JPEG / Word)"
            aria-label="Bagikan laporan"
          >
            <Share2 className="w-4 h-4 md:w-4.5 md:h-4.5 stroke-[2.5]" />
          </button>
        </div>

        {/* Row 3: Progress Label Toggle, Photo Fit Mode Toggle, & Save Status */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pt-1.5 border-t border-white/20 text-[11px]">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleToggleLabels}
              className="flex items-center gap-1.5 text-white hover:text-[#FACC15] transition-colors"
            >
              <div
                className={`w-7 h-4 rounded-full p-0.5 transition-colors ${
                  meta.showBeforeAfterLabels ? 'bg-white' : 'bg-[#14532D]'
                }`}
              >
                <div
                  className={`w-3 h-3 rounded-full transition-transform ${
                    meta.showBeforeAfterLabels
                      ? 'translate-x-3 bg-[#14532D]'
                      : 'translate-x-0 bg-white/70'
                  }`}
                />
              </div>
              <span className="font-medium text-[11px]">
                Label Progres:{' '}
                <strong className={meta.showBeforeAfterLabels ? 'text-[#FACC15]' : 'text-white/80'}>
                  {meta.showBeforeAfterLabels ? 'ON' : 'OFF'}
                </strong>
              </span>
            </button>

            <button
              type="button"
              onClick={onTogglePhotoFitMode}
              className="flex items-center gap-1 px-2 py-0.5 bg-[#14532D] hover:bg-[#0B3B1E] border border-white/25 text-white text-[10px] sm:text-[11px] font-semibold transition active:scale-98"
              title="Ubah tampilan semua foto: Sesuai Aslinya atau Sesuaikan Kotak (isi penuh kolom)"
            >
              {isFillMode ? (
                <Maximize2 className="w-3 h-3 text-[#FACC15] shrink-0" />
              ) : (
                <Minimize2 className="w-3 h-3 text-white shrink-0" />
              )}
              <span>
                Foto:{' '}
                <strong className={isFillMode ? 'text-[#FACC15]' : 'text-white'}>
                  {isFillMode ? 'Sesuaikan Kotak' : 'Sesuai Aslinya'}
                </strong>
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1 text-[10px] text-white/95 font-medium shrink-0 ml-auto">
            <CheckCircle2 className="w-3 h-3 text-[#FACC15]" />
            <span>{isSaving ? 'Menyimpan...' : 'Tersimpan'}</span>
            {!isOnline && (
              <span className="ml-1 text-[#FACC15] font-bold flex items-center gap-0.5">
                &bull; <WifiOff className="w-2.5 h-2.5" /> Offline
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
