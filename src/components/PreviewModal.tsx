import React, { useEffect, useState } from 'react';
import {
  FileDown,
  FileText,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';
import {
  Sheet,
  ReportMeta,
  DEFAULT_BEFORE_LABEL,
  DEFAULT_AFTER_LABEL,
} from '../types/report';
import { COMPANY_TAGLINE } from '../utils/logoData';
import { useBackHandler } from '../hooks/useAndroidBackButton';

interface PreviewModalProps {
  isOpen: boolean;
  sheets: Sheet[];
  meta: ReportMeta;
  activeSheetIndex: number;
  onClose: () => void;
  onDownloadPDF: () => void;
  onDownloadJPG: (sheetIndex: number) => void;
  onDownloadDOCX: () => void;
  isExporting: boolean;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  isOpen,
  sheets,
  meta,
  activeSheetIndex: initialIndex,
  onClose,
  onDownloadPDF,
  onDownloadJPG,
  onDownloadDOCX,
  isExporting,
}) => {
  const [currentSheetIdx, setCurrentSheetIdx] = useState(initialIndex);

  useEffect(() => {
    if (isOpen) {
      setCurrentSheetIdx(Math.min(initialIndex, Math.max(0, sheets.length - 1)));
    }
  }, [isOpen, initialIndex, sheets.length]);

  useBackHandler(isOpen, onClose, 40);

  if (!isOpen) return null;

  const currentSheet = sheets[currentSheetIdx] || sheets[0];
  const totalSheets = sheets.length;
  const companyDisplay = (meta.companyName || 'PT. GRIYA KONSTRUKSI MANDIRI').trim().toUpperCase();
  const globalFitMode = meta.photoFitMode || 'original';
  const leftLabel = (meta.beforeLabelText || DEFAULT_BEFORE_LABEL).trim().toUpperCase() || DEFAULT_BEFORE_LABEL;
  const rightLabel = (meta.afterLabelText || DEFAULT_AFTER_LABEL).trim().toUpperCase() || DEFAULT_AFTER_LABEL;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex flex-col justify-between p-2 sm:p-3 overflow-hidden select-none">
      {/* Top Header Bar */}
      <div className="w-full max-w-md md:max-w-2xl mx-auto bg-[#166534] text-white px-3 py-2 flex items-center justify-between border border-[#14532D]">
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <Eye className="w-4 h-4 text-[#FACC15]" />
          <span>Pratinjau Lembar A4</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#14532D] border border-white/25">
            <button
              type="button"
              disabled={currentSheetIdx === 0}
              onClick={() => setCurrentSheetIdx((prev) => Math.max(0, prev - 1))}
              className="p-1 text-white hover:text-[#FACC15] disabled:opacity-30"
              title="Lembar Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-bold text-white tabular-nums">
              {currentSheetIdx + 1} / {totalSheets}
            </span>
            <button
              type="button"
              disabled={currentSheetIdx === totalSheets - 1}
              onClick={() => setCurrentSheetIdx((prev) => Math.min(totalSheets - 1, prev + 1))}
              className="p-1 text-white hover:text-[#FACC15] disabled:opacity-30"
              title="Lembar Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 bg-[#14532D] text-white hover:bg-[#0B3B1E] flex items-center justify-center font-bold text-sm border border-white/25"
          >
            &times;
          </button>
        </div>
      </div>

      {/* Middle: A4 Sheet Scaled View (Putih bersih #FFFFFF hemat tinta) */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden my-2 flex justify-center items-start px-1">
        <div className="w-full max-w-md md:max-w-2xl bg-white text-[#052E16] p-2.5 sm:p-3 md:p-4 border border-[#052E16] flex flex-col justify-between shadow-lg">
          <div>
            {/* 1. Header Laporan Resmi dengan Logo GKM */}
            <div className="bg-white border border-[#052E16] border-t-4 border-t-[#166534] p-1.5 md:p-2 flex items-center gap-2 mb-1">
              <img
                src="/logo.jpg"
                alt="Logo PT. Griya Konstruksi Mandiri"
                className="w-12 h-7 md:w-16 md:h-9 object-contain rounded-xs border border-slate-300 px-1 py-0.5 bg-white shrink-0"
              />
              <div className="min-w-0 leading-tight">
                <div className="text-[10px] sm:text-[11px] md:text-xs font-black uppercase text-[#052E16] truncate">
                  {companyDisplay}
                </div>
                <div className="text-[8.5px] md:text-[10px] font-bold text-[#14532D] uppercase truncate">
                  {COMPANY_TAGLINE}
                </div>
              </div>
            </div>

            {/* Kop Meta Info: 2 Baris x 3 Kolom (6 Field Konstruksi) */}
            <div className="grid grid-cols-3 text-[8.5px] sm:text-[9.5px] md:text-[10.5px] border border-[#052E16] mb-2 bg-white leading-tight">
              <div className="p-1 border-b border-r border-[#052E16] min-w-0">
                <span className="text-slate-500 font-medium block">NAMA PROYEK / KLIEN:</span>
                <strong className="text-black block truncate">{meta.projectName || '-'}</strong>
              </div>
              <div className="p-1 border-b border-r border-[#052E16] min-w-0">
                <span className="text-slate-500 font-medium block">LOKASI / AREA:</span>
                <strong className="text-black block truncate">{meta.location || '-'}</strong>
              </div>
              <div className="p-1 border-b border-[#052E16] min-w-0">
                <span className="text-slate-500 font-medium block">KATEGORI:</span>
                <strong className="text-black block truncate uppercase">{meta.workCategory || 'Sipil'}</strong>
              </div>
              <div className="p-1 border-r border-[#052E16] min-w-0">
                <span className="text-slate-500 font-medium block">ITEM / LINGKUP:</span>
                <strong className="text-black block truncate">{meta.workScope || '-'}</strong>
              </div>
              <div className="p-1 border-r border-[#052E16] min-w-0">
                <span className="text-slate-500 font-medium block">PELAKSANA / PIC:</span>
                <strong className="text-black block truncate">{meta.technicianName || '-'}</strong>
              </div>
              <div className="p-1 min-w-0">
                <span className="text-slate-500 font-medium block">TANGGAL LAPORAN:</span>
                <strong className="text-black block truncate">{meta.date}</strong>
              </div>
            </div>

            {/* 2. Grid 2x3 */}
            <div className="space-y-1.5 md:space-y-2">
              {currentSheet.rows.map((row, rIdx) => {
                const baseBoxNum = (currentSheet.sheetNumber - 1) * 6;
                const leftBoxNumber = row.beforeNumber ?? (baseBoxNum + rIdx * 2 + 1);
                const rightBoxNumber = row.afterNumber ?? (baseBoxNum + rIdx * 2 + 2);
                const leftFit = row.beforePhoto?.fitMode || globalFitMode;
                const rightFit = row.afterPhoto?.fitMode || globalFitMode;

                return (
                  <div key={row.id || rIdx} className="grid grid-cols-2 gap-2 md:gap-3 items-start">
                    {/* Left Column */}
                    <div className="flex flex-col border border-[#052E16] min-w-0">
                      {meta.showBeforeAfterLabels && (
                        <div className="bg-[#14532D] text-white text-[8.5px] md:text-[9.5px] font-bold text-center py-0.5 tracking-wider uppercase border-b border-[#052E16] truncate px-1">
                          {leftLabel}
                        </div>
                      )}
                      <div
                        className={`w-full aspect-[87/70] bg-white overflow-hidden flex items-center justify-center ${
                          leftFit === 'fill' ? '' : 'p-0.5'
                        }`}
                      >
                        {row.beforePhoto ? (
                          <img
                            src={row.beforePhoto.dataUrl}
                            alt={leftLabel}
                            className={`w-full h-full ${
                              leftFit === 'fill' ? 'object-fill' : 'object-contain'
                            }`}
                          />
                        ) : (
                          <span className="text-[9px] md:text-[10px] text-slate-400 italic">
                            (Belum Ada Foto)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center border-t border-[#052E16] bg-white">
                        <div className="w-6 md:w-7 py-0.5 bg-white text-center font-bold text-[9px] md:text-[10px] text-[#052E16] border-r border-[#052E16] shrink-0 tabular-nums">
                          {leftBoxNumber}
                        </div>
                        <div className="px-1.5 py-0.5 text-[9px] md:text-[10px] font-bold text-black uppercase truncate flex-1">
                          {row.beforeCaption || '-'}
                        </div>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="flex flex-col border border-[#052E16] min-w-0">
                      {meta.showBeforeAfterLabels && (
                        <div className="bg-[#14532D] text-white text-[8.5px] md:text-[9.5px] font-bold text-center py-0.5 tracking-wider uppercase border-b border-[#052E16] truncate px-1">
                          {rightLabel}
                        </div>
                      )}
                      <div
                        className={`w-full aspect-[87/70] bg-white overflow-hidden flex items-center justify-center ${
                          rightFit === 'fill' ? '' : 'p-0.5'
                        }`}
                      >
                        {row.afterPhoto ? (
                          <img
                            src={row.afterPhoto.dataUrl}
                            alt={rightLabel}
                            className={`w-full h-full ${
                              rightFit === 'fill' ? 'object-fill' : 'object-contain'
                            }`}
                          />
                        ) : (
                          <span className="text-[9px] md:text-[10px] text-slate-400 italic">
                            (Belum Ada Foto)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center border-t border-[#052E16] bg-white">
                        <div className="w-6 md:w-7 py-0.5 bg-white text-center font-bold text-[9px] md:text-[10px] text-[#052E16] border-r border-[#052E16] shrink-0 tabular-nums">
                          {rightBoxNumber}
                        </div>
                        <div className="px-1.5 py-0.5 text-[9px] md:text-[10px] font-bold text-black uppercase truncate flex-1">
                          {row.afterCaption || '-'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Footer */}
          <div className="pt-2 mt-2 border-t border-slate-300 flex items-center justify-between text-[9px] md:text-[10px] text-slate-600">
            <span className="truncate">{companyDisplay}</span>
            <span className="font-bold text-[#052E16] shrink-0">
              Lembar {currentSheetIdx + 1} dari {totalSheets}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Action Buttons: JPG, PDF, Word */}
      <div className="w-full max-w-md md:max-w-2xl mx-auto bg-[#166534] text-white p-2 grid grid-cols-3 gap-1.5 border border-[#14532D]">
        <button
          type="button"
          disabled={isExporting}
          onClick={() => onDownloadJPG(currentSheetIdx)}
          className="py-2 px-2 bg-[#14532D] hover:bg-[#0B3B1E] disabled:opacity-40 text-white border border-white/25 font-bold text-xs flex items-center justify-center gap-1"
        >
          <ImageIcon className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
          <span>JPG ({currentSheetIdx + 1})</span>
        </button>

        <button
          type="button"
          disabled={isExporting}
          onClick={onDownloadPDF}
          className="py-2 px-2 bg-white hover:bg-green-50 disabled:opacity-40 text-[#052E16] border border-[#0B3B1E] font-extrabold text-xs flex items-center justify-center gap-1"
        >
          <FileDown className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
          <span>PDF</span>
        </button>

        <button
          type="button"
          disabled={isExporting}
          onClick={onDownloadDOCX}
          className="py-2 px-2 bg-[#14532D] hover:bg-[#0B3B1E] disabled:opacity-40 text-white border border-white/25 font-bold text-xs flex items-center justify-center gap-1"
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>Word</span>
        </button>
      </div>
    </div>
  );
};
