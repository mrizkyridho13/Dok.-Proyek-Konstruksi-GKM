import React from 'react';
import { Plus, Trash2, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { Sheet } from '../types/report';

interface SheetTabsProps {
  sheets: Sheet[];
  activeSheetIndex: number;
  onSelectSheet: (index: number) => void;
  onAddSheet: () => void;
  onRequestDeleteSheet: (index: number) => void;
  onRequestResetAll: () => void;
}

export const SheetTabs: React.FC<SheetTabsProps> = ({
  sheets,
  activeSheetIndex,
  onSelectSheet,
  onAddSheet,
  onRequestDeleteSheet,
  onRequestResetAll,
}) => {
  const currentSheet = sheets[activeSheetIndex] || sheets[0];
  const totalSheets = sheets.length;

  let currentSheetFilled = 0;
  currentSheet.rows.forEach((r) => {
    if (r.beforePhoto) currentSheetFilled++;
    if (r.afterPhoto) currentSheetFilled++;
  });

  return (
    <div className="w-full max-w-full overflow-x-hidden bg-[#14532D] text-white p-2.5 sm:p-3 border border-[#0B3B1E] space-y-2 select-none shadow-2xs">
      {/* 1. Main Sheet Pager */}
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <button
          type="button"
          disabled={activeSheetIndex === 0}
          onClick={() => onSelectSheet(activeSheetIndex - 1)}
          className="h-9 w-9 bg-[#166534] hover:bg-[#0B3B1E] active:bg-[#052E16] disabled:opacity-35 flex items-center justify-center border border-white/30 text-white shrink-0 transition"
          title="Lembar Sebelumnya"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 min-w-0 flex items-center justify-center gap-1.5 bg-[#0B3B1E] border border-white/25 h-9 px-2">
          <select
            value={activeSheetIndex}
            onChange={(e) => onSelectSheet(Number(e.target.value))}
            className="bg-transparent text-white text-xs sm:text-sm font-bold focus:outline-hidden cursor-pointer truncate max-w-full"
          >
            {sheets.map((s, idx) => {
              const f1 = idx * 6 + 1;
              const f6 = idx * 6 + 6;
              return (
                <option key={s.id || idx} value={idx} className="bg-[#0B3B1E] text-white">
                  Lembar {idx + 1} / {totalSheets} (Foto #{f1} - #{f6})
                </option>
              );
            })}
          </select>
        </div>

        <button
          type="button"
          disabled={activeSheetIndex === totalSheets - 1}
          onClick={() => onSelectSheet(activeSheetIndex + 1)}
          className="h-9 w-9 bg-[#166534] hover:bg-[#0B3B1E] active:bg-[#052E16] disabled:opacity-35 flex items-center justify-center border border-white/30 text-white shrink-0 transition"
          title="Lembar Berikutnya"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {sheets.length < 35 && (
          <button
            type="button"
            onClick={onAddSheet}
            className="h-9 px-2.5 bg-[#FACC15] hover:bg-yellow-300 active:bg-yellow-400 text-slate-950 font-extrabold text-xs flex items-center gap-1 border border-[#052E16] shrink-0 transition"
            title="Tambah Lembar Baru"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden xs:inline">Lembar</span>
          </button>
        )}
      </div>

      {/* 2. Sub-Bar: Info Ringkas & Aksi Hapus / Reset */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-white/90 pt-1 border-t border-white/20">
        <div>
          Foto Lembar Ini: <strong className="text-[#FACC15] tabular-nums">{currentSheetFilled}/6</strong> &bull; Total Lembar: <strong className="text-white tabular-nums">{totalSheets}</strong>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {totalSheets > 1 && (
            <button
              type="button"
              onClick={() => onRequestDeleteSheet(activeSheetIndex)}
              className="px-2 py-1 bg-[#E11D48] hover:bg-rose-700 text-white border border-rose-900 text-[10px] font-bold flex items-center gap-1 transition"
            >
              <Trash2 className="w-3 h-3" />
              <span>Hapus Lembar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRequestResetAll}
            className="px-2 py-1 bg-[#0B3B1E] hover:bg-[#052E16] text-white border border-white/25 text-[10px] font-semibold flex items-center gap-1 transition"
            title="Kembali ke 1 lembar kosong"
          >
            <RotateCcw className="w-3 h-3 text-[#FACC15]" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
