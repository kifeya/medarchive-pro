import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, FileText, ScanText, Search, User, X } from 'lucide-react';
import type { ClinicalDocument, Language, MedArchiveDatabase, Patient } from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { dbService } from '../services/db';
import { calculateAge, formatDisplayDate } from '../utils/helpers';

interface GlobalSearchModalProps {
  open: boolean;
  db: MedArchiveDatabase;
  lang: Language;
  t: TranslationStrings;
  onClose: () => void;
  onSelectPatient: (patient: Patient) => void;
  onSelectDocument: (doc: ClinicalDocument) => void;
}

export function GlobalSearchModal({
  open,
  db,
  lang,
  t,
  onClose,
  onSelectPatient,
  onSelectDocument,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => dbService.globalSearch(db, query), [db, query]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[100] flex items-start justify-center bg-slate-900/45 p-4 pt-16 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-modal animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t.topbar.searchPlaceholder}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-clinical-700" />
          <input
            ref={inputRef}
            id="global-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.topbar.searchPlaceholder}
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 sm:inline">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3">
          {results.patients.length === 0 && results.documents.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">{t.common.noResults}</div>
          ) : (
            <div className="space-y-4">
              {results.patients.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {t.nav.patients} ({results.patients.length})
                  </p>
                  <div className="space-y-1">
                    {results.patients.map((patient) => (
                      <button
                        key={patient.id}
                        type="button"
                        onClick={() => {
                          onSelectPatient(patient);
                          onClose();
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors hover:bg-clinical-50"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-clinical-100 text-xs font-bold text-clinical-800">
                          <User className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {patient.fullName}
                            </span>
                            <span className="text-xs text-slate-500">
                              {calculateAge(patient.dateOfBirth, lang)}
                            </span>
                            {patient.allergies.length > 0 && (
                              <span className="badge bg-red-50 text-red-700">
                                <AlertTriangle className="h-3 w-3" />
                                {patient.allergies.length}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-500">
                            CIN: {patient.cin} • {patient.phone} • {patient.insuranceNumber || '—'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.documents.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {t.nav.archive} ({results.documents.length})
                  </p>
                  <div className="space-y-1">
                    {results.documents.map(({ doc, patient, snippet, matchInOcr }) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          onSelectDocument(doc);
                          onClose();
                        }}
                        className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-start transition-colors hover:bg-slate-50"
                      >
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                          {matchInOcr ? (
                            <ScanText className="h-4 w-4 text-clinical-700" />
                          ) : (
                            <FileText className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {doc.title}
                            </span>
                            <span className="badge bg-slate-100 text-slate-700">
                              {t.docTypes[doc.type]}
                            </span>
                            {matchInOcr && (
                              <span className="badge bg-clinical-50 text-clinical-800">OCR</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {patient?.fullName ?? '—'} • {formatDisplayDate(doc.date, lang)}
                          </p>
                          {snippet && (
                            <p className="mt-1 line-clamp-2 rounded bg-slate-50 px-2 py-1 text-xs text-slate-600">
                              {snippet}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
