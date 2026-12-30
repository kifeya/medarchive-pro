import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { PaperSize } from '../types';

/**
 * Triggers native browser print isolating ONLY #printable-medical-sheet using @media print CSS.
 */
export function printMedicalSheet(paperSize: PaperSize = 'A5'): void {
  const sheet = document.getElementById('printable-medical-sheet');
  if (!sheet) {
    window.print();
    return;
  }

  const prevSizeClass = sheet.classList.contains('paper-a4') ? 'paper-a4' : 'paper-a5';
  sheet.classList.remove('paper-a4', 'paper-a5');
  sheet.classList.add(paperSize === 'A4' ? 'paper-a4' : 'paper-a5');
  document.body.classList.add('printing-document');

  // Inject dynamic @page size rule so browser print dialog defaults cleanly to A4 or A5
  const styleId = 'dynamic-print-page-size';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: ${paperSize} portrait; margin: 0; } }`;

  const cleanup = () => {
    document.body.classList.remove('printing-document');
    sheet.classList.remove('paper-a4', 'paper-a5');
    sheet.classList.add(prevSizeClass);
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);

  setTimeout(() => {
    window.print();
    // Fallback cleanup in case afterprint doesn't fire in some browsers
    setTimeout(cleanup, 1200);
  }, 80);
}

/**
 * Captures #printable-medical-sheet and downloads a crisp vector-scaled A4/A5 PDF via jsPDF + html2canvas.
 */
export async function downloadMedicalSheetPdf(
  filename: string,
  paperSize: PaperSize = 'A5'
): Promise<{ ok: boolean; error?: string }> {
  const sheet = document.getElementById('printable-medical-sheet');
  if (!sheet) {
    return { ok: false, error: 'Aperçu du document introuvable.' };
  }

  try {
    const canvas = await html2canvas(sheet, {
      scale: 2.2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: paperSize.toLowerCase() as 'a4' | 'a5',
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const ratio = canvas.height / canvas.width;
    const renderHeight = Math.min(pdfHeight, pdfWidth * ratio);

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, renderHeight, undefined, 'FAST');
    const safeName = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
    pdf.save(safeName);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Erreur lors de la génération PDF.',
    };
  }
}
