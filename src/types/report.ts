export type PhotoFitMode = 'original' | 'fill';
export type DateMode = 'full' | 'month';
export type WorkCategory = 'Sipil' | 'MEP' | 'Furniture' | 'Umum';

export interface PhotoItem {
  id: string;
  dataUrl: string; // Base64 compressed image (max 1440px)
  timestamp?: string; // Captured date/time if recorded
  fitMode?: PhotoFitMode; // Per-photo override: 'fill' = sesuaikan kotak, 'original' = sesuai aslinya
  sourceMediaId?: string; // MediaStore identifier if picked from local gallery / auto-captured
}

export interface UnitRow {
  id: string;
  unitNumber: number; // Row index or pair identifier
  beforeNumber: number; // Exact sequential photo box number (1, 3, 5, 7, 9, 11...)
  afterNumber: number; // Exact sequential photo box number (2, 4, 6, 8, 10, 12...)
  beforePhoto?: PhotoItem;
  afterPhoto?: PhotoItem;
  beforeCaption: string;
  afterCaption: string;
}

export interface Sheet {
  id: string;
  sheetNumber: number; // 1, 2, 3...
  rows: [UnitRow, UnitRow, UnitRow]; // Exact 3 rows (6 photo boxes total per sheet)
}

export interface ReportMeta {
  companyName: string;
  projectName: string; // 1. Nama Proyek / Klien
  location: string; // 2. Lokasi / Area Pekerjaan
  workCategory: WorkCategory; // 3. Kategori Pekerjaan (Sipil | MEP | Furniture | Umum)
  workScope: string; // 4. Item / Lingkup Pekerjaan
  technicianName: string; // 5. Pelaksana / Mandor / PIC
  date: string; // 6. Tanggal Laporan
  dateMode?: DateMode;
  showBeforeAfterLabels: boolean;
  beforeLabelText?: string; // Label kolom kiri (mis. "0% / KONDISI AWAL" atau "BEFORE")
  afterLabelText?: string; // Label kolom kanan (mis. "100% / HASIL PEKERJAAN" atau "AFTER")
  photoFitMode?: PhotoFitMode;
}

export const DEFAULT_BEFORE_LABEL = '0% / KONDISI AWAL';
export const DEFAULT_AFTER_LABEL = '100% / HASIL PEKERJAAN';

export const DEFAULT_META: ReportMeta = {
  companyName: 'PT. GRIYA KONSTRUKSI MANDIRI',
  projectName: '',
  location: '',
  workCategory: 'Sipil',
  workScope: '',
  technicianName: '',
  date: new Date().toISOString().split('T')[0],
  dateMode: 'full',
  showBeforeAfterLabels: true,
  beforeLabelText: DEFAULT_BEFORE_LABEL,
  afterLabelText: DEFAULT_AFTER_LABEL,
  photoFitMode: 'original',
};
