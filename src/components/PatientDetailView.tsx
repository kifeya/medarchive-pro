import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Camera,
  Edit3,
  FilePlus2,
  FileSignature,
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
      {/* Breadcrumb Back */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-clinical-700"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.common.backToPatients}</span>
      </button>

      {/* Patient Identity Card + Zero-Friction Actions */}
      <section className="card p-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-clinical-700 text-lg font-bold text-white shadow-sm">
              {getInitials(patient.fullName)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {patient.fullName}
                </h1>
                <span className="badge bg-slate-100 text-slate-700">
                  {calculateAge(patient.dateOfBirth, lang)} ({patient.gender === 'F' ? 'F' : 'M'})
                </span>
                <span className="badge bg-clinical-50 text-clinical-800">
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

        {/* Always-Visible Pinned Medical Background Header */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 xl:grid-cols-4">
          <div
            className={`rounded-xl border p-3 ${
              patient.allergies.length > 0
                ? 'border-red-200 bg-red-50/80'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <p
              className={`mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                patient.allergies.length > 0 ? 'text-red-700' : 'text-slate-500'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              {t.patient.allergies}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {patient.allergies.length > 0 ? (
                patient.allergies.map((a) => (
                  <span
                    key={a}
                    className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {a}
                  </span>
                ))
              ) : (
                <span className="text-xs font-medium text-slate-500">{t.patient.noAllergies}</span>
              )}
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 ${
              patient.chronicConditions.length > 0
                ? 'border-amber-200 bg-amber-50/70'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <p
              className={`mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                patient.chronicConditions.length > 0 ? 'text-amber-800' : 'text-slate-500'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              {t.patient.chronicConditions}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {patient.chronicConditions.length > 0 ? (
                patient.chronicConditions.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-amber-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-amber-900"
                  >
                    {c}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">{t.common.none}</span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-clinical-800">
              <Pill className="h-3.5 w-3.5" />
              {t.patient.longTermMeds}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {patient.longTermMedications.length > 0 ? (
                patient.longTermMedications.map((m) => (
                  <span
                    key={m}
                    className="rounded-full border border-clinical-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-clinical-900"
                  >
                    {m}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">{t.common.none}</span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <Scissors className="h-3.5 w-3.5" />
              {t.patient.surgicalHistory}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {patient.surgicalHistory.length > 0 ? (
                patient.surgicalHistory.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-400">{t.common.none}</span>
              )}
            </div>
          </div>
        </div>

        {/* Triple-Mode Ordonnance Actions Bar + Medical Docs */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <button
            type="button"
            id="patient-action-write-rx"
            onClick={() => onWritePrescription(patient.id)}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-clinical-700 px-3 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-clinical-800 active:scale-[0.98]"
          >
            <FilePlus2 className="h-4 w-4 shrink-0" />
            <span>{t.patient.writePrescription}</span>
          </button>

          <button
            type="button"
            id="patient-action-scan"
            onClick={() => onImportScan(patient.id)}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-800 shadow-sm transition-all hover:border-clinical-400 hover:bg-clinical-50/40"
          >
            <ScanLine className="h-4 w-4 shrink-0 text-clinical-700" />
            <span>{t.patient.importScan}</span>
          </button>

          <button
            type="button"
            id="patient-action-camera"
            onClick={() => onPhoneCapture(patient.id)}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-800 shadow-sm transition-all hover:border-clinical-400 hover:bg-clinical-50/40"
          >
            <Camera className="h-4 w-4 shrink-0 text-clinical-700" />
            <span>{t.patient.phoneCapture}</span>
          </button>

          <button
            type="button"
            id="patient-action-med-docs"
            onClick={() => onMedicalDoc(patient.id)}
            className="flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-800 transition-all hover:border-clinical-400 hover:bg-white"
          >
            <FileSignature className="h-4 w-4 shrink-0 text-slate-600" />
            <span>{lang === 'fr' ? 'Docs médicaux' : t.patient.medicalDocs}</span>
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
