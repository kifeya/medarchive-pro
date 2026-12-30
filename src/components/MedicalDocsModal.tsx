import { useEffect, useMemo, useState } from 'react';
import { Download, FileCheck2, FlaskConical, Printer, Save, Send, X } from 'lucide-react';
import type {
  CertificateSubtype,
  ClinicalDocument,
  Language,
  MedArchiveDatabase,
  UserAccount,
} from '../types';
import { COMMON_LAB_TESTS, COMMON_RADIOLOGY_EXAMS, SPECIALIST_LIST } from '../data/medications';
import { dbService } from '../services/db';
import { addDaysIso, createId, formatDisplayDate, todayIsoDate } from '../utils/helpers';
import { downloadMedicalSheetPdf, printMedicalSheet } from '../utils/pdf';
import { MedicalPaperSheet } from './MedicalPaperSheet';

interface MedicalDocsModalProps {
  open: boolean;
  db: MedArchiveDatabase;
  currentUser: UserAccount;
  lang: Language;
  initialPatientId?: string;
  onClose: () => void;
  onSave: (doc: ClinicalDocument) => void;
  onNotify: (tone: 'success' | 'error' | 'warning' | 'info', text: string) => void;
}

type DocTab = 'certificat' | 'orientation' | 'bilan';

export function MedicalDocsModal({
  open,
  db,
  currentUser,
  lang,
  initialPatientId,
  onClose,
  onSave,
  onNotify,
}: MedicalDocsModalProps) {
  const perms = dbService.permissions(currentUser.role);
  const activePatients = useMemo(() => db.patients.filter((p) => !p.deletedAt), [db.patients]);

  const [tab, setTab] = useState<DocTab>('certificat');
  const [patientId, setPatientId] = useState('');
  const [date, setDate] = useState(todayIsoDate());

  // Certificate fields
  const [certSubtype, setCertSubtype] = useState<CertificateSubtype>('arret_travail');
  const [daysOff, setDaysOff] = useState(3);
  const [startDate, setStartDate] = useState(todayIsoDate());
  const [activity, setActivity] = useState('la pratique sportive de loisir');
  const [customBody, setCustomBody] = useState('');

  // Referral fields
  const [recipientSpecialty, setRecipientSpecialty] = useState(SPECIALIST_LIST[0]);
  const [recipientDoctor, setRecipientDoctor] = useState('');
  const [referralReason, setReferralReason] = useState('Avis spécialisé et prise en charge');
  const [clinicalSummary, setClinicalSummary] = useState(
    'Patient adressé pour exploration complémentaire devant une symptomatologie évolutive.'
  );

  // Lab & Radiology request fields
  const [selectedTests, setSelectedTests] = useState<string[]>([
    'NFS (Numération Formule Sanguine)',
    'VS / CRP',
    'Glycémie à jeun',
  ]);
  const [radiologyExams, setRadiologyExams] = useState<string[]>([]);
  const [labContext, setLabContext] = useState('Bilan de suivi / contrôle.');
  const [labUrgent, setLabUrgent] = useState(false);

  const selectedPatient = activePatients.find((p) => p.id === patientId) ?? null;

  useEffect(() => {
    if (!open) return;
    setPatientId(initialPatientId || activePatients[0]?.id || '');
    setDate(todayIsoDate());
    setStartDate(todayIsoDate());
    setCustomBody('');
  }, [open, initialPatientId]);

  const endDate = useMemo(() => addDaysIso(startDate, Math.max(0, daysOff - 1)), [startDate, daysOff]);

  const generatedCertText = useMemo(() => {
    const ptName = selectedPatient
      ? `${selectedPatient.gender === 'F' ? 'Mme' : 'M.'} ${selectedPatient.fullName}`
      : '______________________';
    if (certSubtype === 'arret_travail') {
      return `Je soussigné, ${db.clinic.doctorName}, Docteur en Médecine (${db.clinic.orderNumber}), certifie avoir examiné ce jour ${ptName} et déclare que son état de santé nécessite un arrêt de travail et un repos médical de ${daysOff} jour(s), du ${formatDisplayDate(startDate, lang)} au ${formatDisplayDate(endDate, lang)} inclus.\n\nCertificat délivré à l'intéressé(e) pour servir et valoir ce que de droit.`;
    }
    if (certSubtype === 'aptitude') {
      return `Je soussigné, ${db.clinic.doctorName}, Docteur en Médecine (${db.clinic.orderNumber}), certifie avoir examiné ce jour ${ptName} et ne lui avoir décelé aucune contre-indication clinique apparente à ${activity}.\n\nCertificat établi à la demande de l'intéressé(e) pour servir et valoir ce que de droit.`;
    }
    return `Je soussigné, ${db.clinic.doctorName}, Docteur en Médecine (${db.clinic.orderNumber}), certifie que ${ptName}, examiné(e) ce jour, est cliniquement indemne de toute affection aiguë contagieuse évolutive.\n\nCertificat délivré à l'intéressé(e) pour servir et valoir ce que de droit.`;
  }, [selectedPatient, db.clinic.doctorName, db.clinic.orderNumber, certSubtype, daysOff, startDate, endDate, lang, activity]);

  const generatedReferralText = useMemo(() => {
    const ptName = selectedPatient ? selectedPatient.fullName : '______________________';
    const allergiesText =
      selectedPatient && selectedPatient.allergies.length > 0
        ? `\nAntécédent d'allergie : ${selectedPatient.allergies.join(', ')}.`
        : '';
    return `Cher(e) Confrère,\n\nJe vous prie de bien vouloir examiner ${ptName}, adressé(e) ce jour pour : ${referralReason}.\n\n${clinicalSummary}${allergiesText}\n\nVous remerciant par avance pour votre collaboration, je vous prie d'agréer, Cher(e) Confrère, l'expression de mes salutations distinguées.`;
  }, [selectedPatient, referralReason, clinicalSummary]);

  if (!open) return null;

  const toggleItem = (list: string[], setter: (v: string[]) => void, item: string) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const buildDoc = (): ClinicalDocument => {
    const now = new Date().toISOString();
    const canSign = perms.canSignPrescriptions;

    if (tab === 'certificat') {
      const label =
        certSubtype === 'arret_travail'
          ? `Arrêt de travail (${daysOff}j)`
          : certSubtype === 'aptitude'
            ? 'Aptitude'
            : 'Bonne santé';
      return {
        id: createId('cert'),
        patientId,
        type: 'certificat',
        inputMode: 'manual',
        title: `Certificat médical — ${label}`,
        date,
        city: db.clinic.city,
        paperSize: 'A4',
        lang,
        bodyText: customBody || generatedCertText,
        certificateMeta: {
          subtype: certSubtype,
          daysOff: certSubtype === 'arret_travail' ? daysOff : undefined,
          startDate: certSubtype === 'arret_travail' ? startDate : undefined,
          endDate: certSubtype === 'arret_travail' ? endDate : undefined,
          activity: certSubtype === 'aptitude' ? activity : undefined,
        },
        tags: ['certificat', certSubtype.replace('_', ' ')],
        signedBy: canSign ? db.clinic.doctorName : undefined,
        signedAt: canSign ? now : undefined,
        isDraft: !canSign,
        createdByUserId: currentUser.id,
        createdByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
    }

    if (tab === 'orientation') {
      return {
        id: createId('ref'),
        patientId,
        type: 'orientation',
        inputMode: 'manual',
        title: `Lettre d'orientation — ${recipientSpecialty}`,
        date,
        city: db.clinic.city,
        paperSize: 'A4',
        lang,
        bodyText: customBody || generatedReferralText,
        referralMeta: {
          recipientSpecialty,
          recipientDoctor: recipientDoctor || undefined,
          reason: referralReason,
          clinicalSummary,
        },
        tags: ['orientation', recipientSpecialty.toLowerCase()],
        signedBy: canSign ? db.clinic.doctorName : undefined,
        signedAt: canSign ? now : undefined,
        isDraft: !canSign,
        createdByUserId: currentUser.id,
        createdByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
    }

    return {
      id: createId('lab'),
      patientId,
      type: radiologyExams.length > 0 && selectedTests.length === 0 ? 'radiologie' : 'bilan',
      inputMode: 'manual',
      title: `Demande de bilan (${selectedTests.length + radiologyExams.length} examens)`,
      date,
      city: db.clinic.city,
      paperSize: 'A4',
      lang,
      labRequestMeta: {
        selectedTests,
        radiologyExams,
        clinicalContext: labContext,
        urgent: labUrgent,
      },
      tags: ['demande', 'bilan', ...(radiologyExams.length ? ['radiologie'] : [])],
      signedBy: canSign ? db.clinic.doctorName : undefined,
      signedAt: canSign ? now : undefined,
      isDraft: !canSign,
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  };

  const previewDoc = buildDoc();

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
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'certificat', label: 'Certificat Médical', icon: FileCheck2 },
              { id: 'orientation', label: "Lettre d'orientation", icon: Send },
              { id: 'bilan', label: 'Demande de bilan / radio', icon: FlaskConical },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id as DocTab);
                    setCustomBody('');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    tab === item.id
                      ? 'bg-clinical-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printMedicalSheet('A4')}
              className="btn-secondary py-1.5 text-xs"
            >
              <Printer className="h-4 w-4" /> Imprimer
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await downloadMedicalSheetPdf(`${previewDoc.title}-${date}.pdf`, 'A4');
                onNotify(res.ok ? 'success' : 'error', res.ok ? 'PDF téléchargé.' : res.error || 'Erreur PDF');
              }}
              className="btn-secondary py-1.5 text-xs"
            >
              <Download className="h-4 w-4" /> PDF
            </button>
            <button
              type="button"
              onClick={() => {
                if (!patientId) return;
                onSave(previewDoc);
                onClose();
              }}
              className="btn-primary py-1.5 text-xs"
            >
              <Save className="h-4 w-4" /> Enregistrer
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left Builder */}
          <div className="space-y-4 overflow-y-auto border-e border-slate-200 bg-white p-5 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label-text">Patient</label>
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="input-field"
                >
                  {activePatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} — {p.cin}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="label-text">Date du document</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            {tab === 'certificat' && (
              <div className="space-y-3">
                <div>
                  <label className="label-text">Type de certificat</label>
                  <select
                    value={certSubtype}
                    onChange={(e) => {
                      setCertSubtype(e.target.value as CertificateSubtype);
                      setCustomBody('');
                    }}
                    className="input-field"
                  >
                    <option value="arret_travail">Arrêt de travail / Repos médical</option>
                    <option value="aptitude">Certificat d&apos;aptitude</option>
                    <option value="bonne_sante">Certificat de bonne santé</option>
                  </select>
                </div>

                {certSubtype === 'arret_travail' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label-text">Nombre de jours</label>
                      <input
                        type="number"
                        min="1"
                        max="180"
                        value={daysOff}
                        onChange={(e) => {
                          setDaysOff(Math.max(1, Number(e.target.value) || 1));
                          setCustomBody('');
                        }}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">À compter du</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          setCustomBody('');
                        }}
                        className="input-field"
                      />
                    </div>
                  </div>
                )}

                {certSubtype === 'aptitude' && (
                  <div>
                    <label className="label-text">Activité / Poste concerné</label>
                    <input
                      type="text"
                      value={activity}
                      onChange={(e) => {
                        setActivity(e.target.value);
                        setCustomBody('');
                      }}
                      className="input-field"
                    />
                  </div>
                )}

                <div>
                  <label className="label-text">Texte du certificat (personnalisable)</label>
                  <textarea
                    rows={7}
                    value={customBody || generatedCertText}
                    onChange={(e) => setCustomBody(e.target.value)}
                    className="input-field text-xs leading-relaxed"
                  />
                </div>
              </div>
            )}

            {tab === 'orientation' && (
              <div className="space-y-3">
                <div>
                  <label className="label-text">Spécialité destinataire</label>
                  <select
                    value={recipientSpecialty}
                    onChange={(e) => {
                      setRecipientSpecialty(e.target.value);
                      setCustomBody('');
                    }}
                    className="input-field"
                  >
                    {SPECIALIST_LIST.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Confrère (optionnel)</label>
                  <input
                    type="text"
                    value={recipientDoctor}
                    onChange={(e) => setRecipientDoctor(e.target.value)}
                    placeholder="Ex. Dr. Karim Mansouri"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Motif d&apos;orientation</label>
                  <input
                    type="text"
                    value={referralReason}
                    onChange={(e) => {
                      setReferralReason(e.target.value);
                      setCustomBody('');
                    }}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Résumé clinique</label>
                  <textarea
                    rows={4}
                    value={clinicalSummary}
                    onChange={(e) => {
                      setClinicalSummary(e.target.value);
                      setCustomBody('');
                    }}
                    className="input-field text-xs"
                  />
                </div>
              </div>
            )}

            {tab === 'bilan' && (
              <div className="space-y-4">
                <div>
                  <label className="label-text">Renseignements cliniques</label>
                  <input
                    type="text"
                    value={labContext}
                    onChange={(e) => setLabContext(e.target.value)}
                    className="input-field"
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-red-700">
                  <input
                    type="checkbox"
                    checked={labUrgent}
                    onChange={(e) => setLabUrgent(e.target.checked)}
                    className="h-4 w-4 rounded accent-red-600"
                  />
                  Marquer comme URGENT
                </label>

                <div>
                  <p className="label-text">Analyses biologiques</p>
                  <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5">
                    {COMMON_LAB_TESTS.map((item) => (
                      <label key={item} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={selectedTests.includes(item)}
                          onChange={() => toggleItem(selectedTests, setSelectedTests, item)}
                          className="h-3.5 w-3.5 rounded accent-clinical-700"
                        />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="label-text">Examens de radiologie / imagerie</p>
                  <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5">
                    {COMMON_RADIOLOGY_EXAMS.map((item) => (
                      <label key={item} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={radiologyExams.includes(item)}
                          onChange={() => toggleItem(radiologyExams, setRadiologyExams, item)}
                          className="h-3.5 w-3.5 rounded accent-clinical-700"
                        />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Live A4 Preview */}
          <div className="overflow-y-auto bg-slate-200/65 p-5 lg:col-span-7">
            <MedicalPaperSheet
              clinic={db.clinic}
              patient={selectedPatient}
              document={previewDoc}
              lang={lang}
              showStamp={perms.canSignPrescriptions}
              isUnsignedDraft={!perms.canSignPrescriptions}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
