import React, { useEffect, useState } from 'react';
import {
  X,
  Building2,
  User,
  Calendar,
  FileText,
  Check,
  MapPin,
  Layers,
  Tag,
} from 'lucide-react';
import {
  ReportMeta,
  DateMode,
  WorkCategory,
  DEFAULT_BEFORE_LABEL,
  DEFAULT_AFTER_LABEL,
} from '../types/report';
import { useBackHandler } from '../hooks/useAndroidBackButton';

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const WORK_CATEGORIES: WorkCategory[] = ['Sipil', 'MEP', 'Furniture', 'Umum'];

function parseMonthYearFromDate(dateStr: string): { monthIdx: number; year: number } {
  const now = new Date();
  const trimmed = (dateStr || '').trim();

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    if (m >= 0 && m <= 11 && y >= 2000 && y <= 2100) {
      return { monthIdx: m, year: y };
    }
  }

  const lower = trimmed.toLowerCase();
  const foundIdx = MONTH_NAMES_ID.findIndex((name) => lower.includes(name.toLowerCase()));
  const yearMatch = trimmed.match(/(\d{4})/);
  if (foundIdx !== -1) {
    return {
      monthIdx: foundIdx,
      year: yearMatch ? Number(yearMatch[1]) : now.getFullYear(),
    };
  }

  return { monthIdx: now.getMonth(), year: now.getFullYear() };
}

interface ReportInfoModalProps {
  isOpen: boolean;
  meta: ReportMeta;
  onSave: (meta: ReportMeta) => void;
  onClose: () => void;
}

export const ReportInfoModal: React.FC<ReportInfoModalProps> = ({
  isOpen,
  meta,
  onSave,
  onClose,
}) => {
  const [formData, setFormData] = useState<ReportMeta>(meta);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        ...meta,
        companyName: meta.companyName || 'PT. GRIYA KONSTRUKSI MANDIRI',
        workCategory: meta.workCategory || 'Sipil',
        workScope: meta.workScope || '',
        beforeLabelText: meta.beforeLabelText || DEFAULT_BEFORE_LABEL,
        afterLabelText: meta.afterLabelText || DEFAULT_AFTER_LABEL,
        dateMode: meta.dateMode || (/^\d{4}-\d{2}-\d{2}$/.test(meta.date || '') ? 'full' : 'month'),
      });
    }
  }, [isOpen, meta]);

  useBackHandler(isOpen, onClose, 40);

  if (!isOpen) return null;

  const activeDateMode: DateMode = formData.dateMode || 'full';
  const { monthIdx, year } = parseMonthYearFromDate(formData.date);

  const handleSwitchDateMode = (mode: DateMode) => {
    if (mode === 'month') {
      const parsed = parseMonthYearFromDate(formData.date);
      setFormData({
        ...formData,
        dateMode: 'month',
        date: `${MONTH_NAMES_ID[parsed.monthIdx]} ${parsed.year}`,
      });
    } else {
      const parsed = parseMonthYearFromDate(formData.date);
      const isAlreadyIso = /^\d{4}-\d{2}-\d{2}$/.test(formData.date || '');
      const mm = String(parsed.monthIdx + 1).padStart(2, '0');
      const dd = String(new Date().getDate()).padStart(2, '0');
      setFormData({
        ...formData,
        dateMode: 'full',
        date: isAlreadyIso ? formData.date : `${parsed.year}-${mm}-${dd}`,
      });
    }
  };

  const handleMonthYearChange = (newMonthIdx: number, newYear: number) => {
    const safeYear = Number.isFinite(newYear)
      ? Math.min(2100, Math.max(2000, newYear))
      : new Date().getFullYear();
    const safeMonth = Math.min(11, Math.max(0, newMonthIdx));
    setFormData({
      ...formData,
      dateMode: 'month',
      date: `${MONTH_NAMES_ID[safeMonth]} ${safeYear}`,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  const isProgressPreset =
    (formData.beforeLabelText || '').trim().toUpperCase() === DEFAULT_BEFORE_LABEL &&
    (formData.afterLabelText || '').trim().toUpperCase() === DEFAULT_AFTER_LABEL;

  const isBeforeAfterPreset =
    (formData.beforeLabelText || '').trim().toUpperCase() === 'BEFORE' &&
    (formData.afterLabelText || '').trim().toUpperCase() === 'AFTER';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#14532D] animate-in fade-in zoom-in-95 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#166534] text-white p-3 flex items-center justify-between border-b border-[#14532D]">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#FACC15]" />
            <div>
              <h3 className="font-bold text-sm leading-tight">Data Kop Laporan Proyek</h3>
              <p className="text-[10px] text-white/90">Tercetak pada kop atas setiap lembar A4</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#14532D] text-white hover:bg-[#0B3B1E] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          {/* Nama Perusahaan dengan Logo GKM */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#14532D]" />
              Nama Perusahaan
            </label>
            <div className="flex items-center gap-2">
              <img
                src="/logo.jpg"
                alt="Logo PT. Griya Konstruksi Mandiri"
                className="w-14 h-8 rounded-xs border border-[#14532D] object-contain px-1 py-0.5 shrink-0 bg-white"
              />
              <input
                type="text"
                value={formData.companyName || 'PT. GRIYA KONSTRUKSI MANDIRI'}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-bold bg-slate-50 border border-slate-300 rounded-none focus:outline-hidden focus:bg-white focus:border-[#166534]"
              />
            </div>
          </div>

          {/* 1. Nama Proyek / Klien */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#14532D]" />
              1. Nama Proyek / Klien
            </label>
            <input
              type="text"
              value={formData.projectName}
              onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
              placeholder="Contoh: Renovasi Gedung / Interior Kantor"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] font-medium"
            />
          </div>

          {/* 2. Lokasi / Area Pekerjaan */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#14532D]" />
              2. Lokasi / Area Pekerjaan
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="Contoh: Lantai 2 / Area Produksi"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] font-medium"
            />
          </div>

          {/* 3. Kategori Pekerjaan */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#14532D]" />
              3. Kategori Pekerjaan
            </label>
            <select
              value={formData.workCategory || 'Sipil'}
              onChange={(e) =>
                setFormData({ ...formData, workCategory: e.target.value as WorkCategory })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] font-semibold text-slate-900"
            >
              {WORK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Item / Lingkup Pekerjaan */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#14532D]" />
              4. Item / Lingkup Pekerjaan
            </label>
            <input
              type="text"
              value={formData.workScope}
              onChange={(e) => setFormData({ ...formData, workScope: e.target.value })}
              placeholder="Contoh: Pemasangan Plafon & Instalasi Kabel"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] font-medium"
            />
          </div>

          {/* 5. Pelaksana / Mandor / PIC */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#14532D]" />
              5. Pelaksana / Mandor / PIC
            </label>
            <input
              type="text"
              value={formData.technicianName}
              onChange={(e) => setFormData({ ...formData, technicianName: e.target.value })}
              placeholder="Contoh: Budi Santoso / Tim Sipil 1"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] font-medium"
            />
          </div>

          {/* 6. Tanggal Laporan */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#14532D]" />
                6. Tanggal Laporan
              </label>
              <div className="grid grid-cols-2 border border-slate-300 overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleSwitchDateMode('full')}
                  className={`px-2 py-1 text-[10px] font-bold transition ${
                    activeDateMode === 'full'
                      ? 'bg-[#166534] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Tanggal Lengkap
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchDateMode('month')}
                  className={`px-2 py-1 text-[10px] font-bold border-l border-slate-300 transition ${
                    activeDateMode === 'month'
                      ? 'bg-[#166534] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Bulan &amp; Tahun
                </button>
              </div>
            </div>

            {activeDateMode === 'full' ? (
              <input
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(formData.date) ? formData.date : ''}
                onChange={(e) =>
                  setFormData({ ...formData, dateMode: 'full', date: e.target.value })
                }
                className="w-full px-2.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] font-medium"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={monthIdx}
                  onChange={(e) => handleMonthYearChange(Number(e.target.value), year)}
                  className="w-full px-2.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] font-medium"
                >
                  {MONTH_NAMES_ID.map((mName, idx) => (
                    <option key={mName} value={idx}>
                      {mName}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  value={year}
                  onChange={(e) => handleMonthYearChange(monthIdx, Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#166534] font-medium"
                />
              </div>
            )}
          </div>

          {/* Label Kolom Foto (Progres Konstruksi / Before-After) */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#14532D]" />
                Label Header Foto (Grid 2x3)
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      beforeLabelText: DEFAULT_BEFORE_LABEL,
                      afterLabelText: DEFAULT_AFTER_LABEL,
                    })
                  }
                  className={`px-2 py-0.5 text-[10px] font-bold border ${
                    isProgressPreset
                      ? 'bg-[#166534] text-white border-[#14532D]'
                      : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  0% - 100%
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      beforeLabelText: 'BEFORE',
                      afterLabelText: 'AFTER',
                    })
                  }
                  className={`px-2 py-0.5 text-[10px] font-bold border ${
                    isBeforeAfterPreset
                      ? 'bg-[#166534] text-white border-[#14532D]'
                      : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  Before / After
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                  Label Kolom Kiri
                </span>
                <input
                  type="text"
                  value={formData.beforeLabelText || ''}
                  onChange={(e) => setFormData({ ...formData, beforeLabelText: e.target.value })}
                  placeholder="0% / Kondisi Awal"
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                />
              </div>
              <div>
                <span className="text-[10px] font-semibold text-slate-500 block mb-0.5">
                  Label Kolom Kanan
                </span>
                <input
                  type="text"
                  value={formData.afterLabelText || ''}
                  onChange={(e) => setFormData({ ...formData, afterLabelText: e.target.value })}
                  placeholder="100% / Hasil Pekerjaan"
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md focus:outline-hidden focus:ring-2 focus:ring-[#166534]"
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-bold bg-[#166534] hover:bg-[#14532D] text-white flex items-center gap-1.5 border border-[#0B3B1E] shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              Simpan Data
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
