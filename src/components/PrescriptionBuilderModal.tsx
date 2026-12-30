import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Download,
  Lock,
  Plus,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ClinicalDocument,
  Language,
  MedArchiveDatabase,
  MedicationItem,
  PaperSize,
  PaymentMethod,
  PaymentStatus,
  PrescriptionTemplate,
  UserAccount,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { DRUG_CATALOG, DRUG_FORMS } from '../data/medications';
import { dbService } from '../services/db';
import {
  addDaysIso,
  checkAllergyConflicts,
  createId,
  normalizeText,
  todayIsoDate,
} from '../utils/helpers';
import { downloadMedicalSheetPdf, printMedicalSheet } from '../utils/pdf';
import { MedicalPaperSheet } from './MedicalPaperSheet';

interface PrescriptionBuilderModalProps {
  open: boolean;
  db: MedArchiveDatabase;
  currentUser: UserAccount;
  lang: Language;
  t: TranslationStrings;
  initialPatientId?: string;
  renewFrom?: ClinicalDocument | null;
  applyTemplate?: PrescriptionTemplate | null;
  onClose: () => void;
  onSave: (doc: ClinicalDocument, signNow: boolean) => void;
  onNotify: (tone: 'success' | 'error' | 'warning' | 'info', text: string) => void;
}

function emptyMed(): MedicationItem {
  return {
    id: createId('med'),
    name: '',
    dosage: '',
    form: 'Comprimé',
    posology: '',
    duration: '7 jours',
  };
}

export function PrescriptionBuilderModal({
  open,
  db,
  currentUser,
  lang,
  t,
  initialPatientId,
  renewFrom,
  applyTemplate,
  onClose,
  onSave,
  onNotify,
}: PrescriptionBuilderModalProps) {
  const perms = dbService.permissions(currentUser.role);
  const activePatients = useMemo(() => db.patients.filter((p) => !p.deletedAt), [db.patients]);

  const [patientId, setPatientId] = useState('');
  const [title, setTitle] = useState('Ordonnance médicale');
  const [date, setDate] = useState(todayIsoDate());
  const [city, setCity] = useState(db.clinic.city || 'Tunis');
  const [paperSize, setPaperSize] = useState<PaperSize>('A5');
  const [docLang, setDocLang] = useState<Language>(lang);
  const [medications, setMedications] = useState<MedicationItem[]>([emptyMed()]);
  const [notes, setNotes] = useState('');
  const [clinicalNote, setClinicalNote] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [tagsText, setTagsText] = useState('ordonnance');
  const [includeBilling, setIncludeBilling] = useState(true);
  const [fee, setFee] = useState(String(db.clinic.defaultFee));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [activeAutocompleteIdx, setActiveAutocompleteIdx] = useState<number | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDate(todayIsoDate());
    setCity(db.clinic.city || 'Tunis');
    setDocLang(lang);
    setFee(String(db.clinic.defaultFee));
    setIncludeBilling(true);
    setPaymentMethod('cash');
    setPaymentStatus('paid');
    setActiveAutocompleteIdx(null);

    if (renewFrom) {
      setPatientId(renewFrom.patientId);
      setTitle(`Renouvellement — ${renewFrom.title.replace(/^Renouvellement — /, '')}`);
      setPaperSize(renewFrom.paperSize || 'A5');
      setMedications(
        (renewFrom.medications || []).map((m) => ({ ...m, id: createId('med') }))
      );
      setNotes(renewFrom.notes || '');
      setClinicalNote('');
      setFollowUpDate(addDaysIso(todayIsoDate(), 30));
      setTagsText([...new Set([...(renewFrom.tags || []), 'renouvellement'])].join(', '));
    } else if (applyTemplate) {
      setPatientId(initialPatientId || activePatients[0]?.id || '');
      setTitle(`Ordonnance — ${applyTemplate.name}`);
      setPaperSize('A5');
      setMedications(
        applyTemplate.medications.map((m) => ({ ...m, id: createId('med') }))
      );
      setNotes(applyTemplate.defaultNotes || '');
      setClinicalNote('');
      setFollowUpDate(
        applyTemplate.defaultFollowUpDays
          ? addDaysIso(todayIsoDate(), applyTemplate.defaultFollowUpDays)
          : ''
      );
      setTagsText(applyTemplate.tags.join(', '));
    } else {
      setPatientId(initialPatientId || activePatients[0]?.id || '');
      setTitle('Ordonnance médicale');
      setPaperSize('A5');
      setMedications([emptyMed()]);
      setNotes('');
      setClinicalNote('');
      setFollowUpDate('');
      setTagsText('ordonnance');
    }
  }, [open, initialPatientId, renewFrom, applyTemplate, db.clinic.city, db.clinic.defaultFee, lang]);

  const selectedPatient = useMemo(
    () => activePatients.find((p) => p.id === patientId) ?? null,
    [activePatients, patientId]
  );

  const allergyConflicts = useMemo(
    () => checkAllergyConflicts(selectedPatient, medications),
    [selectedPatient, medications]
  );

  if (!open) return null;

  const insertTemplate = (tpl: PrescriptionTemplate) => {
    setMedications(tpl.medications.map((m) => ({ ...m, id: createId('med') })));
    setTitle(`Ordonnance — ${tpl.name}`);
    setNotes(tpl.defaultNotes || '');
    setTagsText([...new Set(['ordonnance', ...tpl.tags])].join(', '));
    if (tpl.defaultFollowUpDays) {
      setFollowUpDate(addDaysIso(date, tpl.defaultFollowUpDays));
    }
    onNotify('info', `Protocole « ${tpl.name} » inséré.`);
  };

  const updateMed = (idx: number, patch: Partial<MedicationItem>) => {
    setMedications((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const removeMed = (idx: number) => {
    setMedications((prev) => (prev.length === 1 ? [emptyMed()] : prev.filter((_, i) => i !== idx)));
  };

  const buildDocPreview = (): ClinicalDocument => {
    const cleanMeds = medications.filter((m) => m.name.trim());
    const now = new Date().toISOString();
    const canSign = perms.canSignPrescriptions;
    return {
      id: createId('rx'),
      patientId,
      type: 'ordonnance',
      inputMode: applyTemplate ? 'template' : 'manual',
      title: title.trim() || 'Ordonnance médicale',
      date,
      city: city.trim() || db.clinic.city,
      paperSize,
      lang: docLang,
      medications: cleanMeds,
      notes: notes.trim() || undefined,
      clinicalNote: perms.canWriteClinicalNotes && clinicalNote.trim() ? clinicalNote.trim() : undefined,
      followUpDate: followUpDate || undefined,
      tags: tagsText
        .split(',')
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean),
      signedBy: canSign ? db.clinic.doctorName : undefined,
      signedAt: canSign ? now : undefined,
      isDraft: !canSign,
      billing: includeBilling
        ? {
            amount: Number(fee) || 0,
            method: paymentMethod,
            status: paymentStatus,
            receiptNumber: `REC-${new Date().getFullYear()}-${String(db.documents.length + 101).padStart(3, '0')}`,
            paidAt: paymentStatus === 'paid' ? now : undefined,
          }
        : undefined,
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  };

  const previewDoc = buildDocPreview();

  const handleSave = () => {
    if (!patientId) {
      onNotify('error', 'Veuillez sélectionner un patient.');
      return;
    }
    if (previewDoc.medications?.length === 0) {
      onNotify('error', 'Ajoutez au moins un médicament avant d’enregistrer.');
      return;
    }
    onSave(previewDoc, perms.canSignPrescriptions);
    onClose();
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    const ptName = selectedPatient?.fullName.replace(/\s+/g, '-') || 'patient';
    const res = await downloadMedicalSheetPdf(`Ordonnance-${ptName}-${date}.pdf`, paperSize);
    setExportingPdf(false);
    if (res.ok) {
      onNotify('success', 'PDF téléchargé avec succès.');
    } else {
      onNotify('error', res.error || 'Échec de la génération PDF.');
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-[2px] sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="flex h-[94vh] w-full max-w-[1440px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-surface-canvas shadow-modal animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Top Toolbar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-slate-900">
              {renewFrom
                ? 'Renouveler l’ordonnance'
                : perms.canSignPrescriptions
                  ? 'Nouvelle Ordonnance Médicale'
                  : 'Préparer un brouillon (Non signé)'}
            </h2>
            {!perms.canSignPrescriptions && (
              <span className="badge bg-amber-50 text-amber-800">
                <Lock className="h-3 w-3" /> Brouillon secrétaire
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Paper format toggle */}
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              {(['A5', 'A4'] as PaperSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setPaperSize(sz)}
                  className={`rounded-md px-2.5 py-1 transition-all ${
                    paperSize === sz ? 'bg-white text-clinical-800 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            {/* Document language toggle */}
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold uppercase">
              {(['fr', 'en', 'ar'] as Language[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setDocLang(l)}
                  className={`rounded-md px-2 py-1 transition-all ${
                    docLang === l ? 'bg-white text-clinical-800 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => printMedicalSheet(paperSize)}
              className="btn-secondary py-1.5 text-xs"
            >
              <Printer className="h-4 w-4" />
              <span>{t.common.print}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="btn-secondary py-1.5 text-xs"
            >
              <Download className="h-4 w-4" />
              <span>{exportingPdf ? 'PDF…' : 'PDF'}</span>
            </button>

            <button
              type="button"
              id="btn-save-prescription"
              onClick={handleSave}
              className="btn-primary py-1.5 text-xs"
            >
              <Save className="h-4 w-4" />
              <span>
                {perms.canSignPrescriptions ? 'Signer & Archiver' : 'Enregistrer brouillon'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Split-Screen Body */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left Form Panel */}
          <div className="flex flex-col gap-4 overflow-y-auto border-e border-slate-200 bg-white p-5 lg:col-span-6">
            {/* Quick Protocol Templates */}
            {db.prescriptionTemplates.length > 0 && (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Bookmark className="h-3.5 w-3.5 text-clinical-700" />
                  Protocoles favoris (insertion en 1 clic)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {db.prescriptionTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => insertTemplate(tpl)}
                      className="rounded-lg border border-clinical-200 bg-clinical-50/70 px-2.5 py-1 text-xs font-semibold text-clinical-900 transition-colors hover:bg-clinical-100"
                    >
                      + {tpl.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Meta Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-text" htmlFor="rx-patient">
                  Patient *
                </label>
                <select
                  id="rx-patient"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="input-field"
                >
                  {activePatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} — {p.cin || p.phone}
                    </option>
                  ))}
                </select>
              </div>

              {/* Patient Allergy Strip */}
              {selectedPatient && selectedPatient.allergies.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 sm:col-span-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                  <strong className="me-1">Allergies connues :</strong>
                  {selectedPatient.allergies.map((a) => (
                    <span key={a} className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                      {a}
                    </span>
                  ))}
                </div>
              )}

              {/* Live Allergy Cross-Check Conflict Banner */}
              {allergyConflicts.length > 0 && (
                <div className="rounded-lg border-2 border-red-500 bg-red-50 p-3 text-xs text-red-900 sm:col-span-2">
                  <p className="flex items-center gap-1.5 font-bold text-red-700">
                    <AlertTriangle className="h-4 w-4" />
                    ALERTE INTERACTION ALLERGIQUE DÉTECTÉE
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 ps-5">
                    {allergyConflicts.map((c, idx) => (
                      <li key={idx}>
                        <strong>{c.medName}</strong> peut présenter un risque croisé avec l&apos;allergie{' '}
                        <strong>{c.allergy}</strong>.
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <label className="label-text" htmlFor="rx-date">
                  Date
                </label>
                <input
                  id="rx-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text" htmlFor="rx-city">
                  Ville
                </label>
                <input
                  id="rx-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text" htmlFor="rx-title">
                  Titre dans l&apos;archive
                </label>
                <input
                  id="rx-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            {/* Medication Rows */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="label-text mb-0">Médicaments prescrits ({medications.length})</label>
                <button
                  type="button"
                  id="btn-add-med-row"
                  onClick={() => setMedications((prev) => [...prev, emptyMed()])}
                  className="inline-flex items-center gap-1 rounded-lg bg-clinical-50 px-2.5 py-1 text-xs font-bold text-clinical-800 hover:bg-clinical-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Ajouter médicament
                </button>
              </div>

              {medications.map((med, idx) => {
                const suggestions =
                  activeAutocompleteIdx === idx && med.name.trim().length >= 1
                    ? DRUG_CATALOG.filter((d) =>
                        normalizeText(d.name).includes(normalizeText(med.name))
                      ).slice(0, 6)
                    : [];

                return (
                  <div
                    key={med.id}
                    className="relative space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-clinical-800">
                        Médicament #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMed(idx)}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <div className="relative sm:col-span-6">
                        <input
                          type="text"
                          value={med.name}
                          onFocus={() => setActiveAutocompleteIdx(idx)}
                          onBlur={() => setTimeout(() => setActiveAutocompleteIdx(null), 160)}
                          onChange={(e) => {
                            updateMed(idx, { name: e.target.value });
                            setActiveAutocompleteIdx(idx);
                          }}
                          placeholder="Nom du médicament (autocomplétion…)"
                          className="input-field"
                        />
                        {suggestions.length > 0 && (
                          <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-elevated">
                            {suggestions.map((s) => (
                              <button
                                key={`${s.name}-${s.dosage}`}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  updateMed(idx, {
                                    name: s.name,
                                    dosage: s.dosage,
                                    form: s.form,
                                    posology: s.defaultPosology,
                                    duration: s.defaultDuration,
                                  });
                                  setActiveAutocompleteIdx(null);
                                }}
                                className="flex w-full items-center justify-between px-3 py-2 text-start text-xs hover:bg-clinical-50"
                              >
                                <span className="font-semibold text-slate-900">{s.name}</span>
                                <span className="text-slate-500">
                                  {s.dosage} • {s.form}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={med.dosage}
                          onChange={(e) => updateMed(idx, { dosage: e.target.value })}
                          placeholder="Dosage (ex. 1 g)"
                          className="input-field"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <select
                          value={med.form}
                          onChange={(e) => updateMed(idx, { form: e.target.value })}
                          className="input-field"
                        >
                          {DRUG_FORMS.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <div className="sm:col-span-8">
                        <input
                          type="text"
                          value={med.posology}
                          onChange={(e) => updateMed(idx, { posology: e.target.value })}
                          placeholder="Posologie (ex. 1 comprimé matin et soir après repas)"
                          className="input-field"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={med.duration}
                          onChange={(e) => updateMed(idx, { duration: e.target.value })}
                          placeholder="Durée (ex. 7 jours)"
                          className="input-field"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Notes & Follow-Up */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-text" htmlFor="rx-notes">
                  Conseils &amp; recommandations (imprimés)
                </label>
                <textarea
                  id="rx-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Repos, régime alimentaire, signes d'alerte…"
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-text" htmlFor="rx-followup">
                  Prochain contrôle le
                </label>
                <input
                  id="rx-followup"
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-text" htmlFor="rx-tags">
                  Tags (séparés par virgule)
                </label>
                <input
                  id="rx-tags"
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="angine, fièvre, contrôle"
                  className="input-field"
                />
              </div>

              {/* Clinical Private Note — Doctor only */}
              {perms.canWriteClinicalNotes ? (
                <div className="sm:col-span-2">
                  <label className="label-text" htmlFor="rx-clinical-note">
                    Note clinique privée (non imprimée — médecin uniquement)
                  </label>
                  <textarea
                    id="rx-clinical-note"
                    rows={2}
                    value={clinicalNote}
                    onChange={(e) => setClinicalNote(e.target.value)}
                    placeholder="TA, constantes, observations cliniques…"
                    className="input-field"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 sm:col-span-2">
                  <Lock className="h-3.5 w-3.5" />
                  Notes cliniques privées masquées en mode Secrétaire.
                </div>
              )}
            </div>

            {/* Optional Visit Billing */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-700">
                <input
                  type="checkbox"
                  checked={includeBilling}
                  onChange={(e) => setIncludeBilling(e.target.checked)}
                  className="h-4 w-4 rounded accent-clinical-700"
                />
                Enregistrer les honoraires de la consultation
              </label>
              {includeBilling && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div>
                    <label className="label-text">Montant ({db.clinic.currency})</label>
                    <input
                      type="number"
                      min="0"
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Mode</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="input-field"
                    >
                      <option value="cash">Espèces</option>
                      <option value="card">Carte</option>
                      <option value="cnam">CNAM</option>
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Statut</label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                      className="input-field"
                    >
                      <option value="paid">Payé</option>
                      <option value="pending">En attente</option>
                      <option value="cnam_pending">CNAM</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Live Official Paper Preview */}
          <div className="overflow-y-auto bg-slate-200/65 p-5 lg:col-span-6">
            <MedicalPaperSheet
              clinic={db.clinic}
              patient={selectedPatient}
              document={previewDoc}
              lang={docLang}
              showStamp={perms.canSignPrescriptions}
              isUnsignedDraft={!perms.canSignPrescriptions}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
