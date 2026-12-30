import { useMemo, useState } from 'react';
import {
  Camera,
  FileText,
  RotateCcw,
  ScanLine,
  ScanText,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  ClinicalDocument,
  DocumentType,
  Language,
  MedArchiveDatabase,
  Patient,
  UserRole,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { dbService } from '../services/db';
import { formatDisplayDate, normalizeText } from '../utils/helpers';

interface GlobalArchiveViewProps {
  db: MedArchiveDatabase;
  role: UserRole;
  lang: Language;
  t: TranslationStrings;
  onOpenDocument: (doc: ClinicalDocument) => void;
  onOpenOcr: (doc: ClinicalDocument) => void;
  onRenewDocument: (doc: ClinicalDocument) => void;
  onSelectPatient: (patient: Patient) => void;
  onDeleteDocument: (docId: string) => void;
  onImportScan: () => void;
}

export function GlobalArchiveView({
  db,
  role,
  lang,
  t,
  onOpenDocument,
  onOpenOcr,
  onRenewDocument,
  onSelectPatient,
  onDeleteDocument,
  onImportScan,
}: GlobalArchiveViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DocumentType>('all');
  const [modeFilter, setModeFilter] = useState<'all' | 'scan' | 'ocr'>('all');
  const perms = dbService.permissions(role);

  const patientMap = useMemo(
    () => new Map(db.patients.filter((p) => !p.deletedAt).map((p) => [p.id, p])),
    [db.patients]
  );

  const docs = useMemo(() => {
    const q = normalizeText(query);
    return db.documents
      .filter((d) => !d.deletedAt)
      .filter((d) => (typeFilter === 'all' ? true : d.type === typeFilter))
      .filter((d) => {
        if (modeFilter === 'scan') return d.inputMode === 'scan' || d.inputMode === 'camera';
        if (modeFilter === 'ocr') return Boolean(d.ocrText?.trim());
        return true;
      })
      .filter((d) => {
        if (!q) return true;
        const pt = patientMap.get(d.patientId);
        const meds = (d.medications ?? []).map((m) => `${m.name} ${m.dosage}`).join(' ');
        return normalizeText(
          `${d.title} ${pt?.fullName ?? ''} ${pt?.cin ?? ''} ${d.notes ?? ''} ${d.ocrText ?? ''} ${meds} ${d.tags.join(' ')}`
        ).includes(q);
      })
      .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
  }, [db.documents, patientMap, query, typeFilter, modeFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-h1 text-ink">{t.nav.archive}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            <span className="font-mono tabular-nums">{docs.length}</span> document(s) indexé(s) — recherche plein texte &amp; OCR
          </p>
        </div>
        <button type="button" onClick={onImportScan} className="btn-primary">
          <ScanLine className="h-4 w-4" />
          <span>{t.patient.importScan}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card space-y-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher titre, patient, médicament, tag ou contenu OCR…"
              className="input-field ps-9"
            />
          </div>
          <div className="flex gap-1.5">
            {[
              { id: 'all', label: t.common.all },
              { id: 'scan', label: 'Scans / Photos' },
              { id: 'ocr', label: 'OCR indexé' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModeFilter(m.id as typeof modeFilter)}
                className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  modeFilter === m.id
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]'
                    : 'border border-line bg-surface-muted text-ink-secondary hover:text-ink'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'ordonnance', 'bilan', 'radiologie', 'certificat', 'orientation', 'recu'] as const).map(
            (typeId) => (
              <button
                key={typeId}
                type="button"
                onClick={() => setTypeFilter(typeId)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  typeFilter === typeId
                    ? 'chip-accent border'
                    : 'border border-line bg-surface-muted text-ink-secondary hover:text-ink'
                }`}
              >
                {typeId === 'all' ? t.common.filterAll : t.docTypes[typeId]}
              </button>
            )
          )}
        </div>
      </div>

      {/* Results Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 text-start">Document</th>
                <th className="px-4 py-3 text-start">{t.nav.patients}</th>
                <th className="px-4 py-3 text-start">Type / Source</th>
                <th className="px-4 py-3 text-start">Date</th>
                <th className="px-5 py-3 text-end">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {docs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-400">
                    {t.common.noResults}
                  </td>
                </tr>
              ) : (
                docs.map((doc) => {
                  const pt = patientMap.get(doc.patientId);
                  return (
                    <tr key={doc.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                            {doc.fileDataUrl ? (
                              <img
                                src={doc.fileDataUrl}
                                alt=""
                                className="h-9 w-9 rounded-lg object-cover"
                              />
                            ) : (
                              <FileText className="h-4 w-4 text-clinical-700" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc)}
                              className="truncate text-start font-bold text-slate-900 hover:text-clinical-700"
                            >
                              {doc.title}
                            </button>
                            <div className="mt-0.5 flex flex-wrap gap-1">
                              {doc.ocrText && (
                                <span className="badge bg-clinical-50 text-clinical-800">OCR</span>
                              )}
                              {doc.tags.slice(0, 3).map((tag) => (
                                <span key={tag} className="text-[11px] text-slate-400">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {pt ? (
                          <button
                            type="button"
                            onClick={() => onSelectPatient(pt)}
                            className="font-medium text-slate-700 hover:text-clinical-700"
                          >
                            {pt.fullName}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="badge bg-slate-100 text-slate-700">
                            {t.docTypes[doc.type]}
                          </span>
                          {doc.inputMode === 'scan' && (
                            <ScanLine className="h-3.5 w-3.5 text-slate-400" />
                          )}
                          {doc.inputMode === 'camera' && (
                            <Camera className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDisplayDate(doc.date, lang)}
                      </td>
                      <td className="px-5 py-3.5 text-end">
                        <div className="inline-flex items-center gap-1">
                          {doc.fileDataUrl && (
                            <button
                              type="button"
                              onClick={() => onOpenOcr(doc)}
                              className="btn-ghost px-2 py-1 text-xs text-clinical-700"
                              title="OCR / Vérifier texte"
                            >
                              <ScanText className="h-4 w-4" />
                            </button>
                          )}
                          {doc.type === 'ordonnance' && doc.medications && doc.medications.length > 0 && (
                            <button
                              type="button"
                              onClick={() => onRenewDocument(doc)}
                              className="btn-ghost px-2 py-1 text-xs"
                              title="Renouveler"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenDocument(doc)}
                            className="btn-secondary px-2.5 py-1 text-xs"
                          >
                            {t.common.view}
                          </button>
                          {perms.canDeleteRecords && (
                            <button
                              type="button"
                              onClick={() => onDeleteDocument(doc.id)}
                              className="btn-ghost p-1.5 text-slate-400 hover:text-red-600"
                              title="Mettre à la corbeille"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
