import { QrCodeImg } from './QrCodeImg';
import type {
  ClinicalDocument,
  ClinicProfile,
  Language,
  MedicationItem,
  PaperSize,
  Patient,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { buildDefaultLogoDataUrl, buildDefaultStampDataUrl } from '../utils/defaults';
import { calculateAge, formatDisplayDate } from '../utils/helpers';

interface MedicalPaperSheetProps {
  clinic: ClinicProfile;
  patient?: Patient | null;
  document: Partial<ClinicalDocument> & {
    type: ClinicalDocument['type'];
    date: string;
    city?: string;
    paperSize?: PaperSize;
    medications?: MedicationItem[];
  };
  lang?: Language;
  showStamp?: boolean;
  isUnsignedDraft?: boolean;
  id?: string;
}

/**
 * Official print-ready A4/A5 medical sheet.
 * Uses pure hex colors (no oklch) so html2canvas + jsPDF and window.print() render reliably.
 */
export function MedicalPaperSheet({
  clinic,
  patient,
  document: doc,
  lang = 'fr',
  showStamp = true,
  isUnsignedDraft = false,
  id = 'printable-medical-sheet',
}: MedicalPaperSheetProps) {
  const docLang = doc.lang || lang;
  const pt = TRANSLATIONS[docLang].paper;
  const isRtl = docLang === 'ar';
  const paperSize: PaperSize = doc.paperSize || 'A5';
  const isA5 = paperSize === 'A5';

  const logoSrc = clinic.logoUrl || buildDefaultLogoDataUrl(clinic.name);
  const stampSrc = clinic.stampUrl || buildDefaultStampDataUrl(clinic);

  const formattedDate = formatDisplayDate(doc.date, docLang);
  const displayCity = doc.city || clinic.city || 'Tunis';

  const headingTitle =
    doc.type === 'certificat'
      ? pt.certificateTitle
      : doc.type === 'orientation'
        ? pt.referralTitle
        : doc.type === 'bilan' || doc.type === 'radiologie'
          ? pt.labRequestTitle
          : doc.type === 'recu'
            ? pt.receiptTitle
            : doc.type === 'note'
              ? docLang === 'ar'
                ? 'ملخص الاستشارة الطبية'
                : docLang === 'en'
                  ? 'CONSULTATION SUMMARY'
                  : 'COMPTE RENDU DE CONSULTATION'
              : pt.prescriptionTitle;

  const qrPayload = JSON.stringify({
    ref: doc.id || 'PREVIEW',
    ord: clinic.orderNumber,
    dr: clinic.doctorName,
    date: doc.date,
    pt: patient ? patient.fullName : '—',
  });

  return (
    <article
      id={id}
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`paper-sheet relative mx-auto flex flex-col justify-between rounded-sm border border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] shadow-paper ${
        isA5 ? 'paper-a5' : 'paper-a4'
      }`}
      style={{
        width: isA5 ? '148mm' : '210mm',
        minHeight: isA5 ? '200mm' : '268mm',
        maxWidth: '100%',
        padding: isA5 ? '10mm 11mm' : '14mm 16mm',
        fontFamily: isRtl
          ? '"IBM Plex Sans Arabic", "Inter", sans-serif'
          : '"Inter", "Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      {/* Top subtle clinical accent strip */}
      <div
        className="absolute inset-x-0 top-0"
        style={{ height: '5px', backgroundColor: '#0F766E' }}
      />

      {/* Unsigned draft watermark */}
      {isUnsignedDraft && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          style={{ zIndex: 2 }}
        >
          <span
            className="select-none text-center font-bold uppercase tracking-widest"
            style={{
              transform: 'rotate(-28deg)',
              color: 'rgba(220, 38, 38, 0.14)',
              fontSize: isA5 ? '15px' : '22px',
              border: '3px dashed rgba(220, 38, 38, 0.18)',
              padding: '8px 18px',
            }}
          >
            {pt.unsignedWatermark}
          </span>
        </div>
      )}

      {/* Main Content */}
      <div className="relative flex-1" style={{ zIndex: 1 }}>
        {/* Clinic Header */}
        <header
          className="flex items-start justify-between gap-4 pb-3"
          style={{ borderBottom: '2px solid #0F766E' }}
        >
          <div className="flex items-start gap-3">
            <img
              src={logoSrc}
              alt={clinic.name}
              className="shrink-0 rounded-lg object-contain"
              style={{
                width: isA5 ? '46px' : '58px',
                height: isA5 ? '46px' : '58px',
                backgroundColor: '#F8FAFC',
              }}
            />
            <div>
              <h2
                className="font-bold leading-tight"
                style={{
                  color: '#0F172A',
                  fontSize: isA5 ? '15px' : '20px',
                  fontFamily: isRtl ? 'inherit' : 'Merriweather, Georgia, serif',
                }}
              >
                {clinic.doctorName}
              </h2>
              <p
                className="mt-0.5 font-semibold uppercase tracking-wide"
                style={{ color: '#0F766E', fontSize: isA5 ? '10px' : '12px' }}
              >
                {clinic.specialty}
              </p>
              <p className="mt-0.5 font-medium" style={{ color: '#334155', fontSize: isA5 ? '9.5px' : '11px' }}>
                {pt.orderLabel} : <strong>{clinic.orderNumber}</strong>
              </p>
            </div>
          </div>

          <div
            className={`shrink-0 text-${isRtl ? 'left' : 'right'}`}
            style={{ color: '#475569', fontSize: isA5 ? '9px' : '10.5px', lineHeight: '1.45' }}
          >
            <p className="font-medium" style={{ color: '#0F172A' }}>
              {clinic.address}
            </p>
            <p>
              {pt.phoneLabel} : {clinic.phone}
            </p>
            <p>{clinic.email}</p>
            {clinic.workingHours && !isA5 && (
              <p className="mt-0.5" style={{ color: '#64748B' }}>
                {clinic.workingHours}
              </p>
            )}
          </div>
        </header>

        {/* Meta Row: City/Date + Patient Info */}
        <section
          className="mt-3 flex flex-wrap items-start justify-between gap-2 rounded-md px-3 py-2"
          style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: isA5 ? '10.5px' : '12px' }}
        >
          <div className="space-y-0.5">
            <p className="font-semibold" style={{ color: '#0F172A' }}>
              {pt.patientLabel} :{' '}
              <span style={{ color: '#0F766E' }}>{patient?.fullName || '_________________________'}</span>
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5" style={{ color: '#475569', fontSize: isA5 ? '9.5px' : '11px' }}>
              <span>
                {pt.ageLabel} : {patient ? calculateAge(patient.dateOfBirth, docLang) : '—'}
              </span>
              {patient?.cin && (
                <span>
                  {pt.cinLabel} : {patient.cin}
                </span>
              )}
              {patient?.insuranceNumber && (
                <span>
                  {pt.cnamLabel} : {patient.insuranceNumber}
                </span>
              )}
            </div>
          </div>
          <div className="font-medium" style={{ color: '#334155', fontSize: isA5 ? '10px' : '11.5px' }}>
            {pt.cityDate(displayCity, formattedDate)}
          </div>
        </section>

        {/* Centered Official Title */}
        <div className="my-4 text-center">
          <h1
            className="inline-block px-4 pb-1 font-bold uppercase tracking-wider"
            style={{
              fontFamily: isRtl ? 'inherit' : 'Merriweather, Georgia, serif',
              fontSize: isA5 ? '14px' : '18px',
              color: '#0F172A',
              borderBottom: '2px solid #0F766E',
            }}
          >
            {headingTitle}
          </h1>
        </div>

        {/* Document Body: Prescription vs Certificate vs Referral vs Lab vs Receipt */}
        {doc.type === 'ordonnance' && (
          <div className="space-y-3" style={{ fontSize: isA5 ? '11px' : '13px' }}>
            {(!doc.medications || doc.medications.length === 0) ? (
              <p className="py-10 text-center italic" style={{ color: '#94A3B8' }}>
                {docLang === 'ar'
                  ? 'أضف الأدوية من القائمة لعرضها هنا…'
                  : docLang === 'en'
                    ? 'Add medications on the left to preview the prescription…'
                    : 'Ajoutez des médicaments à gauche pour visualiser l’ordonnance…'}
              </p>
            ) : (
              <ol className="space-y-3">
                {doc.medications.map((med, idx) => (
                  <li
                    key={med.id || idx}
                    className="pb-2"
                    style={{ borderBottom: '1px dashed #E2E8F0' }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-bold" style={{ color: '#0F172A', fontSize: isA5 ? '11.5px' : '13.5px' }}>
                        <span style={{ color: '#0F766E' }}>{idx + 1}.</span> {med.name}{' '}
                        {med.dosage && <span style={{ color: '#0F172A' }}>{med.dosage}</span>}
                      </p>
                      {med.form && (
                        <span
                          className="shrink-0 rounded px-1.5 py-0.5 font-medium"
                          style={{
                            backgroundColor: '#F0FDFA',
                            color: '#115E59',
                            fontSize: isA5 ? '9px' : '10.5px',
                          }}
                        >
                          {med.form}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 ps-4" style={{ color: '#334155', lineHeight: '1.4' }}>
                      {med.posology}
                    </p>
                    <div className="mt-0.5 flex flex-wrap gap-3 ps-4" style={{ color: '#64748B', fontSize: isA5 ? '9.5px' : '11px' }}>
                      {med.duration && (
                        <span>
                          <strong>{pt.durationLabel} :</strong> {med.duration}
                        </span>
                      )}
                      {med.notes && <span>• {med.notes}</span>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {(doc.type === 'certificat' || doc.type === 'orientation' || doc.type === 'note') && (
          <div className="space-y-4 px-1 py-2">
            {doc.type === 'orientation' && doc.referralMeta?.recipientSpecialty && (
              <div
                className="rounded-md px-3 py-2"
                style={{ backgroundColor: '#F0FDFA', border: '1px solid #CCFBF1', fontSize: isA5 ? '10.5px' : '12px' }}
              >
                <p className="font-semibold" style={{ color: '#0F766E' }}>
                  À l&apos;attention de :{' '}
                  {doc.referralMeta.recipientDoctor
                    ? `${doc.referralMeta.recipientDoctor} — `
                    : 'Cher(e) Confrère — '}
                  {doc.referralMeta.recipientSpecialty}
                </p>
                {doc.referralMeta.reason && (
                  <p className="mt-0.5" style={{ color: '#334155' }}>
                    <strong>Motif :</strong> {doc.referralMeta.reason}
                  </p>
                )}
              </div>
            )}
            <p
              className="whitespace-pre-line"
              style={{
                color: '#1E293B',
                fontSize: isA5 ? '11px' : '13px',
                lineHeight: '1.8',
                textAlign: 'justify',
              }}
            >
              {doc.bodyText || ''}
            </p>
          </div>
        )}

        {(doc.type === 'bilan' || doc.type === 'radiologie') && (
          <div className="space-y-4" style={{ fontSize: isA5 ? '10.5px' : '12.5px' }}>
            {doc.labRequestMeta?.urgent && (
              <p
                className="inline-block rounded px-2.5 py-0.5 text-xs font-bold uppercase"
                style={{ backgroundColor: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }}
              >
                URGENT
              </p>
            )}
            {doc.labRequestMeta?.clinicalContext && (
              <div className="rounded px-3 py-2" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <p className="text-xs font-semibold uppercase" style={{ color: '#64748B' }}>
                  Renseignements cliniques
                </p>
                <p className="mt-0.5" style={{ color: '#1E293B' }}>
                  {doc.labRequestMeta.clinicalContext}
                </p>
              </div>
            )}
            {doc.labRequestMeta?.selectedTests && doc.labRequestMeta.selectedTests.length > 0 && (
              <div>
                <h3 className="mb-1.5 font-bold uppercase tracking-wide" style={{ color: '#0F766E', fontSize: isA5 ? '10.5px' : '12px' }}>
                  Analyses biologiques demandées
                </h3>
                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {doc.labRequestMeta.selectedTests.map((item) => (
                    <li key={item} className="flex items-start gap-1.5" style={{ color: '#0F172A' }}>
                      <span style={{ color: '#0F766E' }}>•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {doc.labRequestMeta?.radiologyExams && doc.labRequestMeta.radiologyExams.length > 0 && (
              <div>
                <h3 className="mb-1.5 font-bold uppercase tracking-wide" style={{ color: '#0F766E', fontSize: isA5 ? '10.5px' : '12px' }}>
                  Examens d&apos;imagerie / Radiologie
                </h3>
                <ul className="space-y-1.5">
                  {doc.labRequestMeta.radiologyExams.map((item) => (
                    <li key={item} className="flex items-start gap-1.5" style={{ color: '#0F172A' }}>
                      <span style={{ color: '#0F766E' }}>•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {doc.bodyText && (
              <p className="whitespace-pre-line" style={{ color: '#334155', lineHeight: '1.6' }}>
                {doc.bodyText}
              </p>
            )}
          </div>
        )}

        {doc.type === 'recu' && doc.billing && (
          <div className="space-y-4 py-4" style={{ fontSize: isA5 ? '11px' : '13px' }}>
            <div className="rounded-md p-4" style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div className="flex justify-between py-1.5" style={{ borderBottom: '1px solid #E2E8F0' }}>
                <span style={{ color: '#64748B' }}>Référence reçu</span>
                <strong style={{ color: '#0F172A' }}>{doc.billing.receiptNumber || doc.id}</strong>
              </div>
              <div className="flex justify-between py-1.5" style={{ borderBottom: '1px solid #E2E8F0' }}>
                <span style={{ color: '#64748B' }}>Acte médical</span>
                <strong style={{ color: '#0F172A' }}>{doc.title || 'Consultation médicale'}</strong>
              </div>
              <div className="flex justify-between py-1.5" style={{ borderBottom: '1px solid #E2E8F0' }}>
                <span style={{ color: '#64748B' }}>Mode de règlement</span>
                <strong className="uppercase" style={{ color: '#0F172A' }}>
                  {doc.billing.method === 'cash'
                    ? 'Espèces'
                    : doc.billing.method === 'card'
                      ? 'Carte bancaire'
                      : 'CNAM / Tiers payant'}
                </strong>
              </div>
              <div className="flex items-center justify-between pt-3">
                <span className="font-bold uppercase" style={{ color: '#0F172A' }}>
                  Montant total acquitté
                </span>
                <span className="text-xl font-bold" style={{ color: '#0F766E' }}>
                  {doc.billing.amount.toFixed(2)} {clinic.currency}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Notes & Follow-Up */}
        {(doc.notes || doc.followUpDate) && doc.type !== 'recu' && (
          <div
            className="mt-5 rounded-md px-3 py-2"
            style={{ backgroundColor: '#F8FAFC', borderLeft: '3px solid #0F766E', fontSize: isA5 ? '10px' : '11.5px' }}
          >
            {doc.notes && (
              <div>
                <span className="font-bold" style={{ color: '#0F766E' }}>
                  {pt.adviceLabel} :{' '}
                </span>
                <span style={{ color: '#334155' }}>{doc.notes}</span>
              </div>
            )}
            {doc.followUpDate && (
              <p className="mt-1 font-semibold" style={{ color: '#0F172A' }}>
                {pt.followUpLabel} : {formatDisplayDate(doc.followUpDate, docLang)}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer: QR verification on left, Doctor Stamp & Signature on right */}
      <footer className="relative mt-6 pt-3" style={{ zIndex: 1 }}>
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <QrCodeImg value={qrPayload} size={isA5 ? 54 : 68} alt="QR Verification" darkColor="#0F172A" />
            <div style={{ color: '#64748B', fontSize: isA5 ? '8px' : '9.5px', lineHeight: '1.35' }}>
              <p className="font-semibold uppercase" style={{ color: '#334155' }}>
                {pt.verifyQrLabel}
              </p>
              <p className="font-mono">{(doc.id || 'DOC-PREVIEW').toUpperCase()}</p>
              {clinic.orderNumber && <p>{clinic.orderNumber}</p>}
            </div>
          </div>

          <div className="flex flex-col items-center text-center" style={{ minWidth: isA5 ? '140px' : '185px' }}>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide" style={{ color: '#475569' }}>
              {pt.signatureLabel}
            </p>
            {showStamp && !isUnsignedDraft ? (
              <img
                src={stampSrc}
                alt="Cachet et signature"
                className="object-contain"
                style={{ width: isA5 ? '138px' : '175px', height: isA5 ? '64px' : '82px' }}
              />
            ) : (
              <div
                className="flex items-center justify-center rounded border border-dashed text-[10px]"
                style={{
                  width: isA5 ? '135px' : '170px',
                  height: isA5 ? '58px' : '72px',
                  borderColor: '#CBD5E1',
                  color: '#94A3B8',
                }}
              >
                {isUnsignedDraft
                  ? docLang === 'ar'
                    ? 'بانتظار إمضاء الطبيب'
                    : docLang === 'en'
                      ? 'Pending signature'
                      : 'En attente de signature'
                  : clinic.doctorName}
              </div>
            )}
            <p className="mt-0.5 text-[10.5px] font-bold" style={{ color: '#0F172A' }}>
              {clinic.doctorName}
            </p>
          </div>
        </div>

        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 text-[8.5px]"
          style={{ borderTop: '1px solid #E2E8F0', color: '#64748B' }}
        >
          <span className="italic">{clinic.motto}</span>
          <span className="font-semibold" style={{ color: '#475569' }}>
            {clinic.emergencyNote}
          </span>
        </div>
      </footer>
    </article>
  );
}
