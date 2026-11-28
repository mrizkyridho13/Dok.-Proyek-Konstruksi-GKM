import React from 'react';
import {
  Sheet,
  PhotoItem,
  PhotoFitMode,
  DEFAULT_BEFORE_LABEL,
  DEFAULT_AFTER_LABEL,
} from '../types/report';
import { PhotoBox } from './PhotoBox';

interface SheetGridProps {
  sheet: Sheet;
  showLabels: boolean;
  beforeLabelText?: string;
  afterLabelText?: string;
  globalFitMode: PhotoFitMode;
  usedMediaIds?: string[];
  onUpdateRow: (
    rowIndex: number,
    field: 'beforePhoto' | 'afterPhoto' | 'beforeCaption' | 'afterCaption',
    value: PhotoItem | string | undefined
  ) => void;
  onCopyCaptionToRight: (rowIndex: number) => void;
}

export const SheetGrid: React.FC<SheetGridProps> = ({
  sheet,
  showLabels,
  beforeLabelText,
  afterLabelText,
  globalFitMode,
  usedMediaIds,
  onUpdateRow,
  onCopyCaptionToRight,
}) => {
  const leftLabel = (beforeLabelText || DEFAULT_BEFORE_LABEL).trim() || DEFAULT_BEFORE_LABEL;
  const rightLabel = (afterLabelText || DEFAULT_AFTER_LABEL).trim() || DEFAULT_AFTER_LABEL;

  return (
    <div className="w-full max-w-full overflow-x-hidden space-y-2.5 md:space-y-3">
      {sheet.rows.map((row, rIdx) => (
        <div
          key={row.id || `row-${rIdx}`}
          className="w-full max-w-full bg-white border border-[#052E16] p-1.5 sm:p-2 md:p-3 rounded-none shadow-2xs min-w-0 overflow-x-hidden"
        >
          {/* Baris Pasangan Komparasi - Bersih Putih Hemat Tinta */}
          <div className="flex items-center justify-between pb-1 mb-1.5 md:mb-2 border-b border-slate-200 text-xs gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-black text-[#052E16] bg-green-50 px-1.5 py-0.5 border border-[#14532D] text-[11px] shrink-0 tabular-nums">
                ITEM #{row.unitNumber}
              </span>
              <span className="text-[11px] text-slate-600 font-medium truncate">
                ({leftLabel} &bull; {rightLabel})
              </span>
            </div>

            {row.beforeCaption && !row.afterCaption && (
              <button
                type="button"
                onClick={() => onCopyCaptionToRight(rIdx)}
                className="text-[10px] font-bold text-[#052E16] bg-green-50 hover:bg-green-100 px-1.5 py-0.5 border border-[#14532D] shrink-0"
              >
                Salin ke Kanan &rarr;
              </button>
            )}
          </div>

          {/* 2 Kolom x 3 Baris: 2 Kolom Foto Pasangan Progres */}
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 md:gap-3 items-start">
            <PhotoBox
              type="before"
              labelText={leftLabel}
              slotId={`${sheet.id}::${rIdx}::before`}
              boxNumber={row.beforeNumber ?? ((sheet.sheetNumber - 1) * 6 + rIdx * 2 + 1)}
              photo={row.beforePhoto}
              caption={row.beforeCaption}
              showLabel={showLabels}
              globalFitMode={globalFitMode}
              usedMediaIds={usedMediaIds}
              onUpdatePhoto={(photo) => onUpdateRow(rIdx, 'beforePhoto', photo)}
              onUpdateCaption={(caption) => onUpdateRow(rIdx, 'beforeCaption', caption)}
              onCopyToRight={() => onCopyCaptionToRight(rIdx)}
            />

            <PhotoBox
              type="after"
              labelText={rightLabel}
              slotId={`${sheet.id}::${rIdx}::after`}
              boxNumber={row.afterNumber ?? ((sheet.sheetNumber - 1) * 6 + rIdx * 2 + 2)}
              photo={row.afterPhoto}
              caption={row.afterCaption}
              showLabel={showLabels}
              globalFitMode={globalFitMode}
              usedMediaIds={usedMediaIds}
              onUpdatePhoto={(photo) => onUpdateRow(rIdx, 'afterPhoto', photo)}
              onUpdateCaption={(caption) => onUpdateRow(rIdx, 'afterCaption', caption)}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
