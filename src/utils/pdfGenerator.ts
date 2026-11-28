import jsPDF from 'jspdf';
import {
  Sheet,
  ReportMeta,
  DEFAULT_BEFORE_LABEL,
  DEFAULT_AFTER_LABEL,
} from '../types/report';
import { COMPANY_LOGO_BASE64, COMPANY_NAME, COMPANY_TAGLINE } from './logoData';
import { optimizeJpegForExport } from './imageCompressor';

/**
 * Generates an official multi-page A4 construction progress report PDF
 * for PT. Griya Konstruksi Mandiri (Sipil, MEP & Furniture).
 * Crisp white canvas (#FFFFFF) for ink-friendly printing with GKM brand header.
 */
export async function generateReportPDF(
  sheets: Sheet[],
  meta: ReportMeta
): Promise<Blob> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const totalPages = sheets.length;

  for (let pageIdx = 0; pageIdx < sheets.length; pageIdx++) {
    if (pageIdx > 0) {
      doc.addPage();
    }

    const sheet = sheets[pageIdx];
    await renderPDFPage(doc, sheet, meta, pageIdx + 1, totalPages);
  }

  return doc.output('blob');
}

async function renderPDFPage(
  doc: jsPDF,
  sheet: Sheet,
  meta: ReportMeta,
  pageNumber: number,
  totalPages: number
) {
  const pageWidth = 210;
  const pageHeight = 297;
  const marginLeft = 14;
  const marginRight = 14;
  const marginTop = 6.5;
  const usableWidth = pageWidth - marginLeft - marginRight; // 182mm

  // Outer document frame border (crisp dark forest/black border)
  doc.setDrawColor(26, 46, 5);
  doc.setLineWidth(0.35);
  doc.rect(8, 6, pageWidth - 16, pageHeight - 12); // bottom = 291mm

  // 1. HEADER SECTION with PT. GRIYA KONSTRUKSI MANDIRI LOGO
  let curY = marginTop;

  // Title Box with Logo
  const titleBoxHeight = 12.5;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(26, 46, 5);
  doc.setLineWidth(0.35);
  doc.rect(marginLeft, curY, usableWidth, titleBoxHeight);

  // Thin GKM dark green accent bar on top edge of header box
  doc.setFillColor(22, 101, 52); // #166534
  doc.rect(marginLeft, curY, usableWidth, 1.1, 'F');

  // Embed Company Logo at Top-Left (720x400 aspect ratio 1.8:1)
  try {
    doc.addImage(COMPANY_LOGO_BASE64, 'JPEG', marginLeft + 2, curY + 2.1, 16.5, 9.2, undefined, 'MEDIUM');
  } catch (e) {
    console.warn('Failed to embed logo into PDF:', e);
  }

  // Company Name & Tagline
  const companyDisplay = (meta.companyName || COMPANY_NAME).trim().toUpperCase() || COMPANY_NAME;
  const headerMaxW = usableWidth - 23;

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 46, 22);
  drawPDFSingleLine(doc, companyDisplay, marginLeft + 20.5, curY + 5.6, headerMaxW, 10, 7.5);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 83, 45); // #14532D
  drawPDFSingleLine(
    doc,
    COMPANY_TAGLINE,
    marginLeft + 20.5,
    curY + 10.1,
    headerMaxW,
    7.4,
    5.8
  );

  curY += titleBoxHeight;

  // Metadata Table: 2 Rows x 3 Columns (6 Construction Header Fields)
  const metaRowH = 6.0;
  const metaBoxHeight = metaRowH * 2;
  doc.setDrawColor(26, 46, 5);
  doc.setLineWidth(0.35);
  doc.rect(marginLeft, curY, usableWidth, metaBoxHeight);

  const col1W = usableWidth * 0.42;
  const col2W = usableWidth * 0.34;
  const col3W = usableWidth - col1W - col2W;

  // Vertical dividers & horizontal middle divider
  doc.line(marginLeft + col1W, curY, marginLeft + col1W, curY + metaBoxHeight);
  doc.line(marginLeft + col1W + col2W, curY, marginLeft + col1W + col2W, curY + metaBoxHeight);
  doc.line(marginLeft, curY + metaRowH, marginLeft + usableWidth, curY + metaRowH);

  const padX = 1.8;
  const drawMetaCell = (
    x: number,
    y: number,
    w: number,
    label: string,
    value: string
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.4);
    doc.setTextColor(80, 95, 75);
    doc.text(label, x + padX, y + 2.2);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    drawPDFSingleLine(doc, value || '-', x + padX, y + 4.9, w - padX * 2, 6.8, 5.2);
  };

  // Row 1: Nama Proyek/Klien, Lokasi/Area, Kategori
  drawMetaCell(marginLeft, curY, col1W, 'NAMA PROYEK / KLIEN:', (meta.projectName || '').trim() || '-');
  drawMetaCell(marginLeft + col1W, curY, col2W, 'LOKASI / AREA PEKERJAAN:', (meta.location || '').trim() || '-');
  drawMetaCell(marginLeft + col1W + col2W, curY, col3W, 'KATEGORI PEKERJAAN:', (meta.workCategory || 'Sipil').toUpperCase());

  // Row 2: Item/Lingkup Pekerjaan, Pelaksana/Mandor/PIC, Tanggal Laporan
  drawMetaCell(marginLeft, curY + metaRowH, col1W, 'ITEM / LINGKUP PEKERJAAN:', (meta.workScope || '').trim() || '-');
  drawMetaCell(marginLeft + col1W, curY + metaRowH, col2W, 'PELAKSANA / MANDOR / PIC:', (meta.technicianName || '').trim() || '-');
  drawMetaCell(marginLeft + col1W + col2W, curY + metaRowH, col3W, 'TANGGAL LAPORAN:', meta.date || new Date().toISOString().split('T')[0]);

  curY += metaBoxHeight + 2.5;

  // 2. GRID 2 x 3 SECTION
  const colGap = 8;
  const photoW = (usableWidth - colGap) / 2; // 87mm
  const photoH = 68.5; // 68.5mm height (fits cleanly with 2-row kop)
  const labelHeight = meta.showBeforeAfterLabels ? 3.8 : 0;
  const captionH = 6.8;
  const rowSpacing = 2.8;

  const leftLabel = (meta.beforeLabelText || DEFAULT_BEFORE_LABEL).trim().toUpperCase() || DEFAULT_BEFORE_LABEL;
  const rightLabel = (meta.afterLabelText || DEFAULT_AFTER_LABEL).trim().toUpperCase() || DEFAULT_AFTER_LABEL;
  const baseBoxNum = (pageNumber - 1) * 6;

  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const rowData = sheet.rows[rIdx];
    if (!rowData) continue;

    const rowTop = curY + rIdx * (labelHeight + photoH + captionH + rowSpacing);

    const leftBoxNumber = rowData.beforeNumber ?? (baseBoxNum + rIdx * 2 + 1);
    const rightBoxNumber = rowData.afterNumber ?? (baseBoxNum + rIdx * 2 + 2);

    const globalFitMode = meta.photoFitMode || 'original';
    const leftFitMode = rowData.beforePhoto?.fitMode || globalFitMode;
    const rightFitMode = rowData.afterPhoto?.fitMode || globalFitMode;

    // Left Column
    await renderSlotPDF(
      doc,
      marginLeft,
      rowTop,
      photoW,
      photoH,
      labelHeight,
      captionH,
      leftLabel,
      leftBoxNumber,
      rowData.beforePhoto?.dataUrl,
      rowData.beforeCaption,
      meta.showBeforeAfterLabels,
      leftFitMode
    );

    // Right Column
    await renderSlotPDF(
      doc,
      marginLeft + photoW + colGap,
      rowTop,
      photoW,
      photoH,
      labelHeight,
      captionH,
      rightLabel,
      rightBoxNumber,
      rowData.afterPhoto?.dataUrl,
      rowData.afterCaption,
      meta.showBeforeAfterLabels,
      rightFitMode
    );
  }

  // 3. FOOTER SECTION
  const footerLineY = 285.5;
  const footerTextY = 288.8;
  doc.setDrawColor(190, 205, 185);
  doc.setLineWidth(0.2);
  doc.line(marginLeft, footerLineY, marginLeft + usableWidth, footerLineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(90, 105, 85);
  doc.text(
    `${companyDisplay} • Dicetak: ${new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`,
    marginLeft,
    footerTextY
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(26, 46, 5);
  doc.text(`Lembar ${pageNumber} dari ${totalPages}`, marginLeft + usableWidth, footerTextY, {
    align: 'right',
  });
}

async function renderSlotPDF(
  doc: jsPDF,
  colX: number,
  slotTop: number,
  photoW: number,
  photoH: number,
  labelH: number,
  captionH: number,
  label: string,
  boxNumber: number,
  photoDataUrl?: string,
  captionText?: string,
  showLabel: boolean = true,
  fitMode: 'original' | 'fill' = 'original'
) {
  let curY = slotTop;

  // 1. Optional Progress Label Bar (GKM Dark Green #14532D)
  if (showLabel) {
    doc.setFillColor(20, 83, 45); // #14532D
    doc.rect(colX, curY, photoW, labelH, 'F');
    doc.setDrawColor(5, 46, 22);
    doc.setLineWidth(0.35);
    doc.rect(colX, curY, photoW, labelH, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(255, 255, 255);
    doc.text(label, colX + photoW / 2, curY + labelH / 2 + 0.85, { align: 'center' });

    curY += labelH;
  }

  // 2. Photo Box Frame (pure white background)
  doc.setFillColor(255, 255, 255);
  doc.rect(colX, curY, photoW, photoH, 'F');

  if (photoDataUrl) {
    try {
      const optimizedJpeg = await optimizeJpegForExport(photoDataUrl, 760, 0.78);

      if (fitMode === 'fill') {
        doc.addImage(optimizedJpeg, 'JPEG', colX, curY, photoW, photoH, undefined, 'MEDIUM');
      } else {
        const dims = await getImageDimensions(optimizedJpeg);
        const innerPad = 0.4;
        const availW = photoW - innerPad * 2;
        const availH = photoH - innerPad * 2;
        const scale = Math.min(availW / dims.width, availH / dims.height);
        const drawW = dims.width * scale;
        const drawH = dims.height * scale;
        const drawX = colX + (photoW - drawW) / 2;
        const drawY = curY + (photoH - drawH) / 2;

        doc.addImage(optimizedJpeg, 'JPEG', drawX, drawY, drawW, drawH, undefined, 'MEDIUM');
      }
    } catch (e) {
      console.error('Failed to add image to PDF:', e);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(180, 180, 180);
      doc.text('(Foto Gagal Dimuat)', colX + photoW / 2, curY + photoH / 2, { align: 'center' });
    }
  } else {
    doc.setFillColor(250, 252, 248);
    doc.rect(colX, curY, photoW, photoH, 'F');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text('(Belum Ada Foto)', colX + photoW / 2, curY + photoH / 2, { align: 'center' });
  }

  // Crisp Border around the photo box
  doc.setDrawColor(26, 46, 5);
  doc.setLineWidth(0.35);
  doc.rect(colX, curY, photoW, photoH, 'S');

  curY += photoH;

  // 3. Bottom unit number box & caption box
  const numBoxW = 11.5;
  const captionBoxW = photoW - numBoxW;

  // Unit Number Box
  doc.setFillColor(255, 255, 255);
  doc.rect(colX, curY, numBoxW, captionH, 'F');
  doc.setDrawColor(26, 46, 5);
  doc.setLineWidth(0.35);
  doc.rect(colX, curY, numBoxW, captionH, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(26, 46, 5);
  doc.text(String(boxNumber), colX + numBoxW / 2, curY + captionH / 2 + 1.05, { align: 'center' });

  // Caption Box
  doc.setFillColor(255, 255, 255);
  doc.rect(colX + numBoxW, curY, captionBoxW, captionH, 'F');
  doc.setDrawColor(26, 46, 5);
  doc.setLineWidth(0.35);
  doc.rect(colX + numBoxW, curY, captionBoxW, captionH, 'S');

  const textToDraw = (captionText || '').trim();
  const capPadX = 1.8;
  const maxWidth = captionBoxW - capPadX * 2;

  if (textToDraw) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    const upper = textToDraw.toUpperCase();

    let fittedSingle = false;
    for (const fs of [7, 6.4, 5.8]) {
      doc.setFontSize(fs);
      if (doc.getTextWidth(upper) <= maxWidth) {
        doc.text(upper, colX + numBoxW + capPadX, curY + captionH / 2 + 0.9);
        fittedSingle = true;
        break;
      }
    }

    if (!fittedSingle) {
      doc.setFontSize(5.5);
      const lines = doc.splitTextToSize(upper, maxWidth) as string[];
      if (lines.length >= 2) {
        doc.text(lines[0], colX + numBoxW + capPadX, curY + 2.7);
        let second = lines[1];
        if (lines.length > 2 || doc.getTextWidth(second) > maxWidth) {
          while (second.length > 3 && doc.getTextWidth(second + '...') > maxWidth) {
            second = second.slice(0, -1);
          }
          second += '...';
        }
        doc.text(second, colX + numBoxW + capPadX, curY + 5.2);
      } else {
        doc.text(lines[0] || '', colX + numBoxW + capPadX, curY + captionH / 2 + 0.9);
      }
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(203, 213, 225);
    doc.text('-', colX + numBoxW + capPadX, curY + captionH / 2 + 0.9);
  }
}

function drawPDFSingleLine(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxFontSize: number,
  minFontSize: number
) {
  let fs = maxFontSize;
  while (fs > minFontSize) {
    doc.setFontSize(fs);
    if (doc.getTextWidth(text) <= maxWidth) break;
    fs -= 0.4;
  }
  doc.setFontSize(fs);
  let display = text;
  if (doc.getTextWidth(display) > maxWidth) {
    while (display.length > 3 && doc.getTextWidth(display + '...') > maxWidth) {
      display = display.slice(0, -1);
    }
    display += '...';
  }
  doc.text(display, x, y);
}

function getImageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || img.width || 1,
        height: img.naturalHeight || img.height || 1,
      });
    img.onerror = reject;
    img.src = src;
  });
}
