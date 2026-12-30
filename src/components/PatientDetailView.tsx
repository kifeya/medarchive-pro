import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Edit3,
  FileText,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Pill,
  Printer,
  RotateCcw,
  ScanLine,
  ScanText,
  Scissors,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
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
import {
  buildWhatsAppReminderUrl,
  calculateAge,
  formatDisplayDate,
  getInitials,
  normalizeText,
} from '../utils/helpers';

interface PatientDetailViewProps {
  patient: Patient;
  db: MedArchiveDatabase;
  role: UserRole;
  lang: Language;
  t: TranslationStrings;
  backLabel?: string;
  onBack: () => void;
  onEditPatient: (patient: Patient) => void;
  onDeletePatient: (patientId: string) => void;
  onWritePrescription: (patientId: string) => void;
  onImportScan: (patientId: string) => void;
  onPhoneCapture: (patientId: string) => void;
  onMedicalDoc: (patientId: string) => void;
  onRenewDocument: (doc: ClinicalDocument) => void;
  onOpenDocument: (doc: ClinicalDocument) => void;
  onOpenOcr: (doc: ClinicalDocument) => void;
  onDeleteDocument: (docId: string) => void;
}

export function PatientDetailView({
  patient,
  db,
  role,
  lang,
  t,
  backLabel,
  onBack,
  onEditPatient,
  onDeletePatient,
  onWritePrescription,
  onImportScan,
  onPhoneCapture,
  onMedicalDoc,
  onRenewDocument,
  onOpenDocument,
  onOpenOcr,
  onDeleteDocument,
}: PatientDetailViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | DocumentType>('all');
  const [timelineQuery, setTimelineQuery] = useState('');
  const perms = dbService.permissions(role);

  const patientDocs = useMemo(() => {
    const q = normalizeText(timelineQuery);
    return db.documents
      .filter((d) => !d.deletedAt && d.patientId === patient.id)
      .filter((d) => (typeFilter === 'all' ? true : d.type === typeFilter))
      .filter((d) => {
        if (!q) return true;
        const meds = (d.medications ?? []).map((m) => `${m.name} ${m.dosage}`).join(' ');
        return normalizeText(
          `${d.title} ${d.notes ?? ''} ${d.ocrText ?? ''} ${d.bodyText ?? ''} ${meds} ${d.tags.join(' ')}`
        ).includes(q);
      })
      .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
  }, [db.documents, patient.id, typeFilter, timelineQuery]);

  const filterChips: { id: 'all' | DocumentType; label: string }[] = [
    { id: 'all', label: t.common.filterAll },
    { id: 'ordonnance', label: t.docTypes.ordonnance },
    { id: 'bilan', label: t.docTypes.bilan },
    { id: 'radiologie', label: t.docTypes.radiologie },
    { id: 'certificat', label: t.docTypes.certificat },
    { id: 'orientation', label: t.docTypes.orientation },
    { id: 'recu', label: t.docTypes.recu },
  ];

  const badgeForType = (type: DocumentType) => {
    switch (type) {
      case 'ordonnance':
        return 'bg-clinical-50 text-clinical-800 border-clinical-200';
      case 'bilan':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'radiologie':
        return 'bg-slate-100 text-slate-800 border-slate-200';
      case 'certificat':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'orientation':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'recu':
        return 'bg-slate-50 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-5">
      {/* Contextual Return Button */}
      <button
        type="button"
        id="btn-patient-back"
        onClick={onBack}
        className="btn-secondary h-9 px-3.5 text-xs"
      >
        {lang === 'ar' ? (
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>{backLabel || t.common.backToPatients}</span>
      </button>

      {/* Patient Identity Card + Zero-Friction Actions */}
      <section className="card p-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface-muted font-mono text-lg font-semibold text-ink"
            >
              {getInitials(patient.fullName)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="type-h1 text-ink">
                  {patient.fullName}
                </h1>
                <span className="badge chip-neutral font-mono tabular-nums">
                  {calculateAge(patient.dateOfBirth, lang)} · {patient.gender === 'F' ? 'F' : 'M'}
                </span>
                <span className="badge chip-accent font-mono">
                  {patient.bloodGroup}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span dir="ltr" className="inline-block tabular-nums">{patient.phone}</span>
                </span>
                {patient.cin && <span>CIN : <strong>{patient.cin}</strong></span>}
                {patient.insuranceNumber && (
                  <span>CNAM : <strong>{patient.insuranceNumber}</strong></span>
                )}
                {patient.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span dir="ltr">{patient.email}</span>
                  </span>
                )}
                {patient.address && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {patient.address}
                  </span>
                )}
              </div>
              {patient.emergencyContact?.name && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] text-slate-500">
                  <UserCheck className="h-3.5 w-3.5 text-clinical-600" />
                  {lang === 'ar' ? 'جهة اتصال الطوارئ' : lang === 'en' ? 'Emergency contact' : "Contact d'urgence"} : {patient.emergencyContact.name} (
                  {patient.emergencyContact.relation}) — <span dir="ltr" className="inline-block tabular-nums">{patient.emergencyContact.phone}</span>
                </p>
              )}
            </div>
          </div>

          {/* Patient Secondary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onEditPatient(patient)} className="btn-secondary">
              <Edit3 className="h-4 w-4" />
              <span>{t.common.edit}</span>
            </button>
            {perms.canDeleteRecords && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Déplacer le dossier de ${patient.fullName} dans la corbeille (récupérable 30 jours) ?`
                    )
                  ) {
                    onDeletePatient(patient.id);
                  }
                }}
                className="btn-ghost text-red-600 hover:bg-red-50 hover:text-red-700"
                title="Mettre à la corbeille (30j)"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Always-Visible Pinned Medical Background — Unified Glass Rail */}
        <div className="glass-rail mt-6 grid grid-cols-1 divide-y divide-line sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0 rtl:lg:divide-x-reverse">
          <div
            className="glass-rail-cell"
            style={
              patient.allergies.length > 0
                ? { backgroundColor: 'var(--alert-red-bg)' }
                : undefined
            }
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span
                className="type-eyebrow"
                style={{
                  color: patient.allergies.length > 0 ? 'var(--alert-red-ink)' : 'var(--ink-muted)',
                }}
              >
                {t.patient.allergies}
              </span>
              <ShieldAlert
                className="h-3.5 w-3.5 shrink-0"
                style={{
                  color: patient.allergies.length > 0 ? 'var(--alert-red-ink)' : 'var(--ink-subtle)',
                }}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {patient.allergies.length > 0 ? (
                patient.allergies.map((a) => (
                  <span key={a} className="badge chip-allergy font-semibold">
                    <AlertTriangle className="h-3 w-3" />
                    {a}
                  </span>
                ))
              ) : (
                <span className="text-xs text-ink-muted">{t.patient.noAllergies}</span>
              )}
            </div>
          </div>

          <div className="glass-rail-cell">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="type-eyebrow text-ink-muted">{t.patient.chronicConditions}</span>
              <Activity className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {patient.chronicConditions.length > 0 ? (
                patient.chronicConditions.map((c) => (
                  <span key={c} className="badge chip-chronic">
                    {c}
                  </span>
                ))
              ) : (
                <span className="text-xs text-ink-subtle">{t.common.none}</span>
              )}
            </div>
          </div>

          <div className="glass-rail-cell">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="type-eyebrow text-ink-muted">{t.patient.longTermMeds}</span>
              <Pill className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {patient.longTermMedications.length > 0 ? (
                patient.longTermMedications.map((m) => (
                  <span key={m} className="badge chip-accent">
                    {m}
                  </span>
                ))
              ) : (
                <span className="text-xs text-ink-subtle">{t.common.none}</span>
              )}
            </div>
          </div>

          <div className="glass-rail-cell">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="type-eyebrow text-ink-muted">{t.patient.surgicalHistory}</span>
              <Scissors className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {patient.surgicalHistory.length > 0 ? (
                patient.surgicalHistory.map((s) => (
                  <span key={s} className="badge chip-neutral">
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-ink-subtle">{t.common.none}</span>
              )}
            </div>
          </div>
        </div>

        {/* Triple-Mode Ordonnance Actions — Unified Hairline Glass Action Rail */}
        <div className="glass-rail mt-4 grid grid-cols-2 divide-y divide-line sm:grid-cols-4 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
          <button
            type="button"
            id="patient-action-write-rx"
            onClick={() => onWritePrescription(patient.id)}
            className="glass-rail-cell glass-rail-cell-interactive group"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="type-eyebrow text-ink-muted">01 · ORDONNANCE</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
            </div>
            <div>
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                {t.patient.writePrescription}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                <span>A4 / A5 officiel</span>
              </p>
            </div>
          </button>

          <button
            type="button"
            id="patient-action-scan"
            onClick={() => onImportScan(patient.id)}
            className="glass-rail-cell glass-rail-cell-interactive group"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="type-eyebrow text-ink-muted">02 · SCANNER</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
            </div>
            <div>
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                {t.patient.importScan}
              </p>
              <p className="mt-1 text-xs text-ink-muted">PDF, JPG, OCR</p>
            </div>
          </button>

          <button
            type="button"
            id="patient-action-camera"
            onClick={() => onPhoneCapture(patient.id)}
            className="glass-rail-cell glass-rail-cell-interactive group"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="type-eyebrow text-ink-muted">03 · MOBILE</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
            </div>
            <div>
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                {t.patient.phoneCapture}
              </p>
              <p className="mt-1 text-xs text-ink-muted">QR handoff direct</p>
            </div>
          </button>

          <button
            type="button"
            id="patient-action-med-docs"
            onClick={() => onMedicalDoc(patient.id)}
            className="glass-rail-cell glass-rail-cell-interactive group"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="type-eyebrow text-ink-muted">04 · DOCUMENTS</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
            </div>
            <div>
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                {lang === 'fr' ? 'Docs médicaux' : t.patient.medicalDocs}
              </p>
              <p className="mt-1 text-xs text-ink-muted">Certificat, bilan</p>
            </div>
          </button>
        </div>
      </section>

      {/* Chronological Archive Timeline */}
      <section className="card p-5">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">{t.patient.timelineTitle}</h2>
            <p className="text-xs text-slate-500">
              {lang === 'ar'
                ? `${patientDocs.length} وثيقة معروضة`
                : lang === 'en'
                  ? `${patientDocs.length} item(s) displayed`
                  : `${patientDocs.length} élément(s) affiché(s)`}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={timelineQuery}
              onChange={(e) => setTimelineQuery(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'تصفية بكلمة مفتاحية أو نص OCR…'
                  : lang === 'en'
                    ? 'Filter by keyword or OCR text…'
                    : 'Filtrer par mot-clé ou texte OCR…'
              }
              className="input-field ps-9"
            />
          </div>
        </div>

        {/* Type Filter Chips */}
        <div className="mt-3 flex flex-wrap gap-1.5 pb-4">
          {filterChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setTypeFilter(chip.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                typeFilter === chip.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Vertical Timeline */}
        {patientDocs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-14 text-center text-sm text-slate-400">
            {t.common.noResults}
          </div>
        ) : (
          <div className="relative space-y-4 ps-6 before:absolute before:inset-y-2 before:start-[9px] before:w-[2px] before:bg-slate-200">
            {patientDocs.map((doc) => {
              const waUrl = doc.followUpDate
                ? buildWhatsAppReminderUrl(patient, db.clinic, doc.followUpDate, lang)
                : null;
              return (
                <article
                  key={doc.id}
                  className="relative rounded-xl border border-slate-200/90 bg-white p-4 transition-all hover:border-clinical-300 hover:shadow-elevated"
                >
                  {/* Timeline node dot */}
                  <span className="absolute -start-[23px] top-5 h-3 w-3 rounded-full border-2 border-white bg-clinical-600 ring-2 ring-clinical-100" />

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`badge border ${badgeForType(doc.type)}`}>
                          {t.docTypes[doc.type]}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {formatDisplayDate(doc.date, lang)}
                        </span>
                        {doc.inputMode === 'scan' && (
                          <span className="badge bg-slate-100 text-slate-600">
                            <ScanLine className="h-3 w-3" /> Scan
                          </span>
                        )}
                        {doc.inputMode === 'camera' && (
                          <span className="badge bg-slate-100 text-slate-600">
                            <Camera className="h-3 w-3" /> Photo
                          </span>
                        )}
                        {doc.isDraft && (
                          <span className="badge bg-amber-50 text-amber-800">{t.common.draft}</span>
                        )}
                        {doc.ocrText && (
                          <span className="badge bg-clinical-50 text-clinical-700">OCR indexé</span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-slate-900">{doc.title}</h3>

                      {/* Medication preview summary */}
                      {doc.medications && doc.medications.length > 0 && (
                        <ul className="space-y-0.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                          {doc.medications.map((m) => (
                            <li key={m.id}>
                              <strong>{m.name}</strong> {m.dosage} — {m.posology} ({m.duration})
                            </li>
                          ))}
                        </ul>
                      )}

                      {doc.notes && <p className="text-xs text-slate-600">{doc.notes}</p>}

                      {/* Clinical note (Doctor-only visibility) */}
                      {doc.clinicalNote && (
                        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs">
                          {perms.canWriteClinicalNotes ? (
                            <p className="text-slate-700">
                              <strong className="text-slate-900">Note clinique :</strong>{' '}
                              {doc.clinicalNote}
                            </p>
                          ) : (
                            <p className="flex items-center gap-1.5 font-medium text-slate-500">
                              <Lock className="h-3.5 w-3.5" />
                              {t.common.restrictedTooltip}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Tags + billing pill + OCR snippet */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {doc.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
                          >
                            #{tag}
                          </span>
                        ))}
                        {doc.billing && (
                          <span className="badge bg-slate-100 text-slate-700">
                            {doc.billing.amount} {db.clinic.currency} •{' '}
                            {doc.billing.method.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Scan Thumbnail Preview if present */}
                    {doc.fileDataUrl && (
                      <button
                        type="button"
                        onClick={() => onOpenDocument(doc)}
                        className="group relative h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                      >
                        <img
                          src={doc.fileDataUrl}
                          alt={doc.title}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                      </button>
                    )}
                  </div>

                  {/* Timeline Card Actions */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <span className="text-[11px] text-slate-400">
                      Par {doc.createdByName}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenDocument(doc)}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        {doc.fileDataUrl ? (
                          <FileText className="h-3.5 w-3.5" />
                        ) : (
                          <Printer className="h-3.5 w-3.5" />
                        )}
                        <span>{t.common.view} / PDF</span>
                      </button>

                      {doc.type === 'ordonnance' && doc.medications && doc.medications.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onRenewDocument(doc)}
                          className="inline-flex items-center gap-1 rounded-lg border border-clinical-200 bg-clinical-50 px-2.5 py-1 text-xs font-semibold text-clinical-800 hover:bg-clinical-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{t.patient.renew}</span>
                        </button>
                      )}

                      {doc.fileDataUrl && (
                        <button
                          type="button"
                          onClick={() => onOpenOcr(doc)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <ScanText className="h-3.5 w-3.5 text-clinical-700" />
                          <span>{t.patient.ocrExtract}</span>
                        </button>
                      )}

                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-clinical-200 bg-white px-2.5 py-1 text-xs font-semibold text-clinical-700 hover:bg-clinical-50"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      {perms.canDeleteRecords && (
                        <button
                          type="button"
                          onClick={() => onDeleteDocument(doc.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Mettre à la corbeille (30j)"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
