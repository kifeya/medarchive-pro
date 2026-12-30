import {
  AlertTriangle,
  ArrowUpRight,
  MessageCircle,
  Phone,
  Search,
  UserPlus,
} from 'lucide-react';
import type {
  AppointmentEntry,
  ClinicalDocument,
  Language,
  MedArchiveDatabase,
  NavSection,
  Patient,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { HeroDateClockCard } from './HeroDateClockCard';
import {
  buildWhatsAppReminderUrl,
  formatDisplayDate,
  formatTime,
  minutesSince,
  todayIsoDate,
} from '../utils/helpers';

interface DashboardViewProps {
  db: MedArchiveDatabase;
  lang: Language;
  theme: 'dark' | 'light';
  t: TranslationStrings;
  onNavigate: (nav: NavSection) => void;
  onSelectPatient: (patient: Patient) => void;
  onOpenDoc: (doc: ClinicalDocument) => void;
  onOpenSearch: () => void;
  onNewPatient: () => void;
  onUpdateAptStatus: (aptId: string, status: AppointmentEntry['status']) => void;
}

export function DashboardView({
  db,
  lang,
  theme,
  t,
  onNavigate,
  onSelectPatient,
  onOpenDoc,
  onOpenSearch,
  onNewPatient,
  onUpdateAptStatus,
}: DashboardViewProps) {
  const isLight = theme === 'light';
  const activePatients = db.patients.filter((p) => !p.deletedAt);
  const activeDocs = db.documents.filter((d) => !d.deletedAt);
  const waitingList = db.appointments.filter((a) => a.status !== 'done');
  const activeConsultationApt = waitingList.find((a) => a.status === 'in_consultation') || null;
  const today = todayIsoDate();
  const currentMonth = today.slice(0, 7);

  const todayRevenue =
    activeDocs
      .filter((d) => d.date === today && d.billing)
      .reduce((sum, d) => sum + (d.billing?.amount ?? 0), 0) +
    db.appointments
      .filter(
        (a) =>
          !a.archivedDocumentId &&
          (a.paymentStatus === 'paid' || a.paymentStatus === 'cnam_pending') &&
          a.arrivedAt.startsWith(today)
      )
      .reduce((sum, a) => sum + a.fee, 0);

  const monthlyRevenue =
    activeDocs
      .filter((d) => d.date.startsWith(currentMonth) && d.billing)
      .reduce((sum, d) => sum + (d.billing?.amount ?? 0), 0) +
    db.appointments
      .filter(
        (a) =>
          !a.archivedDocumentId &&
          (a.paymentStatus === 'paid' || a.paymentStatus === 'cnam_pending') &&
          a.arrivedAt.startsWith(currentMonth)
      )
      .reduce((sum, a) => sum + a.fee, 0);

  const upcomingFollowUps = activeDocs
    .filter((d) => d.followUpDate && d.followUpDate >= today)
    .sort((a, b) => (a.followUpDate || '').localeCompare(b.followUpDate || ''))
    .slice(0, 6);

  const recentDocs = [...activeDocs]
    .sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date))
    .slice(0, 5);

  const patientMap = new Map(activePatients.map((p) => [p.id, p]));

  const heroMetrics = [
    {
      label: t.dashboard.totalPatients,
      value: String(activePatients.length),
      meta: lang === 'ar' ? 'ملفات نشطة' : lang === 'en' ? 'Active records' : 'Dossiers actifs',
      action: () => onNavigate('patients'),
    },
    {
      label: t.dashboard.waitingNow,
      value: String(waitingList.length),
      meta: lang === 'ar' ? 'قيد المتابعة' : lang === 'en' ? 'Live queue' : 'File en cours',
      accent: waitingList.length > 0,
      action: () => onNavigate('waiting-room'),
    },
    {
      label: t.dashboard.docsThisMonth,
      value: String(activeDocs.length),
      meta: lang === 'ar' ? 'مؤرشف ومفهرس' : lang === 'en' ? 'Indexed archive' : 'Archive indexée',
      action: () => onNavigate('archive'),
    },
    {
      label: t.dashboard.todayRevenue,
      value: `${todayRevenue} ${db.clinic.currency}`,
      meta: `${t.dashboard.monthlyRevenue} : ${monthlyRevenue} ${db.clinic.currency}`,
      action: () => onNavigate('billing'),
    },
  ];

  return (
    <div className="flex flex-col">
      {/* =================================================================
       * FULL-BLEED ARCHITECTURAL HERO (Light daylight twin / Dark obsidian)
       * ================================================================= */}
      <section className="relative w-full overflow-hidden border-b border-line bg-canvas">
        <img
          src="/hero-clinical-light.jpg"
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-300 ${
            isLight ? 'opacity-95' : 'opacity-0'
          }`}
        />
        <img
          src="/hero-clinical.jpg"
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-300 ${
            isLight ? 'opacity-0' : 'opacity-85'
          }`}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'var(--hero-scrim)' }}
        />

        <div className="relative mx-auto flex max-w-[1440px] flex-col justify-between gap-8 px-6 pb-8 pt-12 lg:px-8 lg:pt-14">
          {/* Row 1: Editorial Greeting (left) + Architectural Date Plaque (right) */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch lg:justify-between">
            <h1 className="type-display text-ink">
              {t.dashboard.greeting},<br />
              <span className="text-ink-secondary">{db.clinic.doctorName}</span>
            </h1>

            <HeroDateClockCard
              city={db.clinic.city}
              orderNumber={db.clinic.orderNumber}
              lang={lang}
              theme={theme}
            />
          </div>

          {/* Row 2: Add Patient + Search grouped on the left */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              id="btn-hero-new-patient"
              onClick={onNewPatient}
              className="btn-primary h-11 shrink-0 px-5"
            >
              <UserPlus className="h-4 w-4" />
              <span>{t.topbar.newPatient.replace('+ ', '')}</span>
            </button>

            <button
              type="button"
              id="btn-hero-search"
              onClick={onOpenSearch}
              className="btn-secondary h-11 min-w-[240px] max-w-[320px] flex-1 justify-start gap-2.5 px-4 text-ink-muted backdrop-blur-md hover:text-ink sm:flex-none sm:w-[300px]"
            >
              <Search className="h-4 w-4 shrink-0 text-ink-subtle" />
              <span className="flex-1 truncate text-start">
                {lang === 'ar'
                  ? 'بحث (مريض، OCR)…'
                  : lang === 'en'
                    ? 'Search (patient, OCR)…'
                    : 'Rechercher (patient, OCR)…'}
              </span>
              <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Signature Unified Hairline-Divided Glass Metric Rail */}
          <div className="glass-rail grid grid-cols-2 divide-y divide-line sm:grid-cols-4 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
            {heroMetrics.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={m.action}
                className="glass-rail-cell glass-rail-cell-interactive group"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="type-eyebrow text-ink-muted">{m.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                </div>
                <div>
                  <p className="font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
                    {m.value}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
                    {m.accent && (
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: 'var(--accent)' }}
                      />
                    )}
                    <span className="truncate">{m.meta}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
       * LOWER OPERATIONAL WORKSPACE (8pt rhythm)
       * ================================================================= */}
      <div className="mx-auto w-full max-w-[1440px] space-y-6 p-6 lg:p-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Active Waiting Queue — 7 cols */}
          <section className="card flex flex-col overflow-hidden lg:col-span-7">
            <header className="flex h-14 items-center justify-between border-b border-line px-6">
              <div className="flex items-center gap-3">
                <h2 className="type-h2 text-ink">{t.dashboard.activeQueue}</h2>
                <span className="badge chip-accent font-mono tabular-nums">{waitingList.length}</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('waiting-room')}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
              >
                {t.nav.waitingRoom}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </header>

            <div className="divide-y divide-line">
              {waitingList.length === 0 ? (
                <p className="px-6 py-12 text-center text-sm text-ink-subtle">{t.waiting.emptyCol}</p>
              ) : (
                waitingList.map((apt) => {
                  const pt = patientMap.get(apt.patientId);
                  return (
                    <div
                      key={apt.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-surface-muted/60"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => pt && onSelectPatient(pt)}
                            className="text-[14px] font-semibold text-ink hover:underline"
                          >
                            {pt?.fullName ?? 'Patient'}
                          </button>
                          {apt.priority === 'urgent' && (
                            <span className="badge chip-allergy">
                              <AlertTriangle className="h-3 w-3" />
                              {t.common.urgent}
                            </span>
                          )}
                          <span
                            className={`badge ${
                              apt.status === 'in_consultation' ? 'chip-accent' : 'chip-neutral'
                            }`}
                          >
                            {apt.status === 'in_consultation'
                              ? t.waiting.colConsultation
                              : t.waiting.colWaiting}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-ink-muted">
                          {apt.reason}{' '}
                          <span className="mx-1.5 text-ink-subtle">·</span>
                          {(() => {
                            const sectionStart =
                              apt.status === 'in_consultation'
                                ? apt.stageEnteredAt || apt.startedAt || apt.arrivedAt
                                : apt.stageEnteredAt || apt.arrivedAt;
                            return (
                              <span className="font-mono tabular-nums text-ink-secondary">
                                {formatTime(sectionStart)} ({minutesSince(sectionStart)} min)
                              </span>
                            );
                          })()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {pt && (
                          <button
                            type="button"
                            onClick={() => onSelectPatient(pt)}
                            className="btn-ghost text-xs"
                          >
                            {t.waiting.openFile}
                          </button>
                        )}
                        {apt.status === 'waiting' ? (
                          <button
                            type="button"
                            disabled={Boolean(activeConsultationApt)}
                            title={
                              activeConsultationApt
                                ? `${patientMap.get(activeConsultationApt.patientId)?.fullName ?? 'Un patient'} ${
                                    lang === 'ar'
                                      ? 'قيد الفحص حالياً'
                                      : lang === 'en'
                                        ? 'is already in consultation'
                                        : 'est déjà en consultation'
                                  }`
                                : undefined
                            }
                            onClick={() => onUpdateAptStatus(apt.id, 'in_consultation')}
                            className="btn-primary h-8 px-3 text-xs"
                          >
                            {t.waiting.startConsult}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUpdateAptStatus(apt.id, 'done')}
                            className="btn-secondary h-8 px-3 text-xs"
                          >
                            {t.waiting.finishConsult}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Upcoming Follow-Ups — 5 cols */}
          <section className="card flex flex-col overflow-hidden lg:col-span-5">
            <header className="flex h-14 items-center justify-between border-b border-line px-6">
              <h2 className="type-h2 text-ink">{t.dashboard.upcomingFollowUps}</h2>
            </header>

            <div className="divide-y divide-line">
              {upcomingFollowUps.length === 0 ? (
                <p className="px-6 py-12 text-center text-sm text-ink-subtle">{t.common.noResults}</p>
              ) : (
                upcomingFollowUps.map((doc) => {
                  const pt = patientMap.get(doc.patientId);
                  if (!pt || !doc.followUpDate) return null;
                  const waUrl = buildWhatsAppReminderUrl(pt, db.clinic, doc.followUpDate, lang);
                  const cleanTel = pt.phone ? pt.phone.replace(/[^\d+]/g, '') : '';
                  const callLabel =
                    lang === 'ar' ? 'اتصال' : lang === 'en' ? 'Call' : 'Appeler';
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-2 px-4 py-4 transition-colors hover:bg-surface-muted/60 xl:px-5"
                    >
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onSelectPatient(pt)}
                          className="block max-w-full truncate text-start text-[13.5px] font-semibold text-ink hover:underline"
                        >
                          {pt.fullName}
                        </button>
                        <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
                          {formatDisplayDate(doc.followUpDate, lang)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {cleanTel && (
                          <a
                            href={`tel:${cleanTel}`}
                            id={`followup-call-${doc.id}`}
                            title={pt.phone}
                            aria-label={`${callLabel} ${pt.fullName}`}
                            className="btn-secondary h-8 shrink-0 gap-1 px-2 text-xs"
                          >
                            <Phone className="h-3.5 w-3.5 text-ink-secondary" />
                            <span>{callLabel}</span>
                          </a>
                        )}
                        <a
                          href={waUrl}
                          id={`followup-wa-${doc.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`WhatsApp · ${pt.phone}`}
                          aria-label={`WhatsApp ${pt.fullName}`}
                          className="btn-secondary h-8 shrink-0 gap-1 px-2 text-xs"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5"
                            style={{ color: 'var(--accent)' }}
                          />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Recent Archived Documents */}
        <section className="card overflow-hidden">
          <header className="flex h-14 items-center justify-between border-b border-line px-6">
            <h2 className="type-h2 text-ink">{t.dashboard.recentDocuments}</h2>
            <button
              type="button"
              onClick={() => onNavigate('archive')}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
            >
              {t.nav.archive}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-[13px]">
              <thead className="border-b border-line text-[11px] font-medium uppercase tracking-[0.07em] text-ink-subtle">
                <tr>
                  <th className="px-6 py-3 text-start">{lang === 'ar' ? 'الوثيقة' : 'Document'}</th>
                  <th className="px-4 py-3 text-start">{t.nav.patients}</th>
                  <th className="px-4 py-3 text-start">{lang === 'ar' ? 'النوع' : 'Type'}</th>
                  <th className="px-4 py-3 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                  <th className="px-6 py-3 text-end">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentDocs.map((doc) => {
                  const pt = patientMap.get(doc.patientId);
                  return (
                    <tr key={doc.id} className="transition-colors hover:bg-surface-muted/60">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => onOpenDoc(doc)}
                            className="font-semibold text-ink hover:underline"
                          >
                            {doc.title}
                          </button>
                          {doc.ocrText && <span className="badge chip-accent">OCR</span>}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-ink-secondary">{pt?.fullName ?? '—'}</td>
                      <td className="px-4 py-4">
                        <span className="badge chip-neutral">{t.docTypes[doc.type]}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-mono text-xs text-ink-muted tabular-nums">
                        {formatDisplayDate(doc.date, lang)}
                      </td>
                      <td className="px-6 py-4 text-end">
                        <button
                          type="button"
                          onClick={() => onOpenDoc(doc)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary transition-colors hover:text-[var(--accent)]"
                        >
                          <span>{t.common.view}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
