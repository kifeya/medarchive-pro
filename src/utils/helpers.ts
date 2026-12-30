import type { ClinicProfile, Language, MedicationItem, Patient } from '../types';
import { DRUG_CATALOG } from '../data/medications';

export function createId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(dateStr: string, days: number): string {
  const base = dateStr ? new Date(`${dateStr}T12:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return todayIsoDate();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateStr?: string, lang: Language = 'fr'): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const d = String(parsed.getDate()).padStart(2, '0');
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const y = parsed.getFullYear();
  if (lang === 'en') return `${y}-${m}-${d}`;
  return `${d}/${m}/${y}`;
}

export function formatTime(isoStr?: string): string {
  if (!isoStr) return '—';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return '—';
  return `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`;
}

export function calculateAge(dateOfBirth?: string, lang: Language = 'fr'): string {
  if (!dateOfBirth) return '—';
  const dob = new Date(`${dateOfBirth}T12:00:00`);
  if (Number.isNaN(dob.getTime())) return '—';
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    years--;
  }
  if (years < 1) {
    const months = Math.max(
      1,
      (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth())
    );
    if (lang === 'ar') return `${months} شهر`;
    if (lang === 'en') return `${months} mo`;
    return `${months} mois`;
  }
  if (lang === 'ar') return `${years} سنة`;
  if (lang === 'en') return `${years} yrs`;
  return `${years} ans`;
}

export function calculateAgeNumber(dateOfBirth?: string): number {
  if (!dateOfBirth) return 0;
  const dob = new Date(`${dateOfBirth}T12:00:00`);
  if (Number.isNaN(dob.getTime())) return 0;
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    years--;
  }
  return Math.max(0, years);
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function minutesSince(isoStr?: string): number {
  if (!isoStr) return 0;
  const diff = Date.now() - new Date(isoStr).getTime();
  return Math.max(0, Math.round(diff / 60000));
}

export function formatElapsed(isoStr?: string, nowMs: number = Date.now()): string {
  if (!isoStr) return '00:00';
  const startMs = new Date(isoStr).getTime();
  if (Number.isNaN(startMs)) return '00:00';
  const totalSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationBetween(startIso?: string, endIso?: string): string {
  if (!startIso || !endIso) return '—';
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return '—';
  const totalMins = Math.max(1, Math.round((e - s) / 60000));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  return `${totalMins} min`;
}

export function daysRemainingInTrash(deletedAt?: string | null): number {
  if (!deletedAt) return 30;
  const elapsedDays = (Date.now() - new Date(deletedAt).getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.ceil(30 - elapsedDays));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Checks drafted medications against the patient's recorded allergies.
 * Returns matched conflict messages for clinical safety banners.
 */
export function checkAllergyConflicts(
  patient: Patient | null | undefined,
  medications: MedicationItem[]
): { medName: string; allergy: string }[] {
  if (!patient || !patient.allergies.length || !medications.length) return [];
  const conflicts: { medName: string; allergy: string }[] = [];

  for (const med of medications) {
    if (!med.name.trim()) continue;
    const medNorm = normalizeText(med.name);
    const catalogMatch = DRUG_CATALOG.find(
      (item) => normalizeText(item.name).includes(medNorm) || medNorm.includes(normalizeText(item.name.split(' ')[0]))
    );
    const medKeywords = [medNorm, ...(catalogMatch?.classKeywords.map(normalizeText) ?? [])];

    for (const allergy of patient.allergies) {
      const algNorm = normalizeText(allergy);
      if (!algNorm) continue;
      const directHit = medNorm.includes(algNorm) || algNorm.includes(medNorm.split(' ')[0]);
      const classHit = medKeywords.some(
        (kw) => kw.length >= 3 && (algNorm.includes(kw) || kw.includes(algNorm))
      );
      if (directHit || classHit) {
        if (!conflicts.some((c) => c.medName === med.name && c.allergy === allergy)) {
          conflicts.push({ medName: med.name, allergy });
        }
      }
    }
  }
  return conflicts;
}

/**
 * Builds a pre-filled WhatsApp wa.me reminder link for Tunisian/international numbers.
 */
export function buildWhatsAppReminderUrl(
  patient: Patient,
  clinic: ClinicProfile,
  followUpDate: string,
  lang: Language = 'fr'
): string {
  const digits = patient.phone.replace(/\D/g, '');
  const formattedDate = formatDisplayDate(followUpDate, lang);
  let msg = '';
  if (lang === 'ar') {
    msg = `مرحباً ${patient.fullName}، تذكير من ${clinic.name} بموعد المراقبة الطبية يوم ${formattedDate}. للاستفسار: ${clinic.phone}`;
  } else if (lang === 'en') {
    msg = `Hello ${patient.fullName}, reminder from ${clinic.name} for your follow-up consultation on ${formattedDate}. Contact: ${clinic.phone}`;
  } else {
    msg = `Bonjour ${patient.fullName}, rappel du ${clinic.name} concernant votre visite de contrôle prévue le ${formattedDate}. Pour confirmer ou reporter : ${clinic.phone}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

/**
 * Exports rows as a UTF-8 CSV (with BOM for proper Excel accent rendering).
 */
export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(';'), ...rows.map((row) => row.map(escapeCell).join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads an arbitrary JSON payload as a formatted file.
 */
export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Processes an image Data URL with rotation, brightness, contrast, optional grayscale,
 * and optional compression/resize so scans remain crisp and lightweight in localStorage.
 */
export function processScanImage(
  srcDataUrl: string,
  options: {
    rotateDeg?: number;
    brightness?: number; // 50..180 (%)
    contrast?: number; // 50..220 (%)
    grayscale?: boolean;
    maxWidth?: number;
    quality?: number;
  }
): Promise<{ dataUrl: string; sizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const rotateDeg = ((options.rotateDeg ?? 0) % 360 + 360) % 360;
      const swap = rotateDeg === 90 || rotateDeg === 270;
      const maxWidth = options.maxWidth ?? 1400;
      const naturalW = img.width || 800;
      const naturalH = img.height || 1000;
      const scale = Math.min(1, maxWidth / Math.max(naturalW, naturalH));
      const drawW = Math.round(naturalW * scale);
      const drawH = Math.round(naturalH * scale);

      const canvas = document.createElement('canvas');
      canvas.width = swap ? drawH : drawW;
      canvas.height = swap ? drawW : drawH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const b = options.brightness ?? 100;
      const c = options.contrast ?? 100;
      const g = options.grayscale ? 'grayscale(100%)' : '';
      ctx.filter = `brightness(${b}%) contrast(${c}%) ${g}`.trim();

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotateDeg * Math.PI) / 180);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

      const outDataUrl = canvas.toDataURL('image/jpeg', options.quality ?? 0.82);
      const sizeBytes = Math.round((outDataUrl.length * 3) / 4);
      resolve({ dataUrl: outDataUrl, sizeBytes });
    };
    img.onerror = () => reject(new Error('Unable to load image for processing'));
    img.src = srcDataUrl;
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
