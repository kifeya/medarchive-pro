import {
  Download,
  MessageCircle,
  Printer,
  RotateCcw,
  ScanText,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ClinicalDocument,
  Language,
  MedArchiveDatabase,
  UserRole,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { dbService } from '../services/db';
import { buildWhatsAppReminderUrl, formatDisplayDate } from '../utils/helpers';
import { downloadMedicalSheetPdf, printMedicalSheet } from '../utils/pdf';
import { MedicalPaperSheet } from './MedicalPaperSheet';

interface DocumentViewerModalProps {
  open: boolean;
  document: ClinicalDocument | null;
  db: MedArchiveDatabase;
  role: UserRole;
  lang: Language;
  t: TranslationStrings;
  onClose: () => void;
  onRenew: (doc: ClinicalDocument) => void;
  onOpenOcr: (doc: ClinicalDocument) => void;
  onDelete: (docId: string) => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function DocumentViewerModal({
  open,
  document: doc,
  db,
  role,
  lang,
  t,
  onClose,
  onRenew,
  onOpenOcr,
  onDelete,
  onNotify,
}: DocumentViewerModalProps) {
  if (!open || !doc) return null;

  const perms = dbService.permissions(role);
  const patient = db.patients.find((p) => p.id === doc.patientId) ?? null;
  const waUrl =
    patient && doc.followUpDate
      ? buildWhatsAppReminderUrl(patient, db.clinic, doc.followUpDate, lang)
      : null;

  const isUploadedFile = Boolean(doc.fileDataUrl);

  return (
    <div
      className="no-print fixed inset-0 z-[98] flex items-center justify-center bg-slate-900/55 p-2 backdrop-blur-[2px] sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="flex h-[93vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-surface-canvas shadow-modal animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-slate-900">{doc.title}</h2>
            <p className="text-xs text-slate-500">
              {patient?.fullName ?? '—'} • {formatDisplayDate(doc.date, lang)} •{' '}
              {t.docTypes[doc.type]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isUploadedFile && (
              <button
                type="button"
                onClick={() => onOpenOcr(doc)}
                className="btn-secondary py-1.5 text-xs"
              >
                <ScanText className="h-3.5 w-3.5 text-clinical-700" /> OCR / Texte
              </button>
            )}

            {doc.type === 'ordonnance' && doc.medications && doc.medications.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRenew(doc);
                }}
                className="btn-secondary py-1.5 text-xs text-clinical-800"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {t.patient.renew}
              </button>
            )}

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary py-1.5 text-xs text-clinical-700"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            )}

            {!isUploadedFile && (
              <>
                <button
                  type="button"
                  onClick={() => printMedicalSheet(doc.paperSize || 'A5')}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Printer className="h-3.5 w-3.5" /> {t.common.print}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await downloadMedicalSheetPdf(
                      `${doc.title.replace(/\s+/g, '-')}-${doc.date}.pdf`,
                      doc.paperSize || 'A5'
                    );
                    onNotify(
                      res.ok ? 'success' : 'error',
                      res.ok ? 'PDF téléchargé.' : res.error || 'Erreur PDF'
                    );
                  }}
                  className="btn-primary py-1.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> PDF
                </button>
              </>
            )}

            {perms.canDeleteRecords && (
              <button
                type="button"
                onClick={() => {
                  onDelete(doc.id);
                  onClose();
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                title="Mettre à la corbeille"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-slate-200/65 p-5">
          {isUploadedFile ? (
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-4 shadow-paper lg:col-span-7">
                {doc.fileMimeType === 'application/pdf' ? (
                  <iframe
                    src={doc.fileDataUrl}
                    title={doc.title}
                    className="h-[68vh] w-full rounded"
                  />
                ) : (
                  <img
                    src={doc.fileDataUrl}
                    alt={doc.title}
                    className="max-h-[72vh] w-auto rounded object-contain"
                  />
                )}
              </div>
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card lg:col-span-5">
                <h3 className="text-sm font-bold text-slate-900">Informations &amp; Texte OCR</h3>
                {doc.notes && (
                  <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{doc.notes}</p>
                )}
                <div className="flex-1 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 p-3 font-mono text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {doc.ocrText || 'Aucun texte OCR indexé pour le moment. Cliquez sur « OCR / Texte ».'}
                </div>
              </div>
            </div>
          ) : (
            <MedicalPaperSheet
              clinic={db.clinic}
              patient={patient}
              document={doc}
              lang={doc.lang || lang}
              showStamp={!doc.isDraft}
              isUnsignedDraft={Boolean(doc.isDraft)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
