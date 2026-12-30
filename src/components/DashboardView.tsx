import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Camera,
  Clock,
  FilePlus2,
  FileText,
  MessageCircle,
  ScanLine,
  TrendingUp,
  UserPlus,
  Users,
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
  t: TranslationStrings;
  onNavigate: (nav: NavSection) => void;
  onSelectPatient: (patient: Patient) => void;
  onOpenDoc: (doc: ClinicalDocument) => void;
  onNewPatient: () => void;
  onNewPrescription: (patientId?: string) => void;
  onOpenScan: (patientId?: string) => void;
  onOpenCamera: (patientId?: string) => void;
  onUpdateAptStatus: (aptId: string, status: AppointmentEntry['status']) => void;
}

export function DashboardView({
  db,
  lang,
  t,
  onNavigate,
  onSelectPatient,
  onOpenDoc,
  onNewPatient,
  onNewPrescription,
  onOpenScan,
  onOpenCamera,
  onUpdateAptStatus,
}: DashboardViewProps) {
  const activePatients = db.patients.filter((p) => !p.deletedAt);
  const activeDocs = db.documents.filter((d) => !d.deletedAt);
  const waitingList = db.appointments.filter((a) => a.status !== 'done');
  const today = todayIsoDate();
  const currentMonth = today.slice(0, 7);

  const todayRevenue =
    activeDocs
      .filter((d) => d.date === today && d.billing && d.billing.status === 'paid')
      .reduce((sum, d) => sum + (d.billing?.amount ?? 0), 0) +
    db.appointments
      .filter((a) => a.paymentStatus === 'paid' && a.arrivedAt.startsWith(today))
      .reduce((sum, a) => sum + a.fee, 0);

  const monthlyRevenue =
    activeDocs
      .filter((d) => d.date.startsWith(currentMonth) && d.billing)
      .reduce((sum, d) => sum + (d.billing?.amount ?? 0), 0) +
    db.appointments
      .filter((a) => a.paymentStatus === 'paid' && a.arrivedAt.startsWith(currentMonth))
      .reduce((sum, a) => sum + a.fee, 0);

  const upcomingFollowUps = activeDocs
    .filter((d) => d.followUpDate && d.followUpDate >= today)
    .sort((a, b) => (a.followUpDate || '').localeCompare(b.followUpDate || ''))
    .slice(0, 4);

  const recentDocs = [...activeDocs]
    .sort((a, b) => (b.createdAt || b.date).localeCompare(a.createdAt || a.date))
    .slice(0, 5);

  const patientMap = new Map(activePatients.map((p) => [p.id, p]));

  const kpis = [
    {
      label: t.dashboard.totalPatients,
      value: String(activePatients.length),
      icon: Users,
      tint: 'bg-clinical-50 text-clinical-700',
      action: () => onNavigate('patients'),
    },
    {
      label: t.dashboard.waitingNow,
      value: String(waitingList.length),
      icon: Clock,
      tint: 'bg-slate-100 text-slate-700',
      action: () => onNavigate('waiting-room'),
    },
    {
      label: t.dashboard.docsThisMonth,
      value: String(activeDocs.length),
      icon: FileText,
      tint: 'bg-clinical-50 text-clinical-700',
      action: () => onNavigate('archive'),
    },
    {
      label: t.dashboard.todayRevenue,
      value: `${todayRevenue} ${db.clinic.currency}`,
      sub: `${t.dashboard.monthlyRevenue} : ${monthlyRevenue} ${db.clinic.currency}`,
      icon: TrendingUp,
      tint: 'bg-slate-100 text-slate-700',
      action: () => onNavigate('billing'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t.dashboard.greeting}, {db.clinic.doctorName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t.dashboard.subtitle} — {db.clinic.city}, {formatDisplayDate(today, lang)}
          </p>
        </div>

        {/* Fast Action Strip */}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onNewPatient} className="btn-secondary">
            <UserPlus className="h-4 w-4 text-slate-500" />
            <span>{t.patient.addPatientTitle.split(' ')[0]}</span>
          </button>
          <button type="button" onClick={() => onOpenScan()} className="btn-secondary">
            <ScanLine className="h-4 w-4 text-clinical-700" />
            <span>{t.patient.importScan}</span>
          </button>
          <button type="button" onClick={() => onOpenCamera()} className="btn-secondary">
            <Camera className="h-4 w-4 text-clinical-700" />
            <span>{t.patient.phoneCapture}</span>
          </button>
          <button type="button" onClick={() => onNewPrescription()} className="btn-primary">
            <FilePlus2 className="h-4 w-4" />
            <span>{t.topbar.newPrescription.replace('+ ', '')}</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.action}
              className="card group flex items-start justify-between gap-3 p-5 text-start transition-all duration-150 hover:border-clinical-300 hover:shadow-elevated"
            >
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase leading-snug tracking-wide text-slate-500">
                  {kpi.label}
                </p>
                <p className="mt-2 whitespace-nowrap text-2xl font-bold tracking-tight text-slate-900">{kpi.value}</p>
                {kpi.sub && <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>}
              </div>
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.tint}`}>
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Waiting Queue */}
        <section className="card flex flex-col lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-clinical-700" />
              <h2 className="text-sm font-bold text-slate-900">{t.dashboard.activeQueue}</h2>
              <span className="badge bg-clinical-50 text-clinical-800">{waitingList.length}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('waiting-room')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-clinical-700 hover:text-clinical-800"
            >
              {t.nav.waitingRoom}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {waitingList.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-400">{t.waiting.emptyCol}</p>
            ) : (
              waitingList.map((apt) => {
                const pt = patientMap.get(apt.patientId);
                return (
                  <div
                    key={apt.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => pt && onSelectPatient(pt)}
                          className="truncate text-sm font-bold text-slate-900 hover:text-clinical-700"
                        >
                          {pt?.fullName ?? 'Patient'}
                        </button>
                        {apt.priority === 'urgent' && (
                          <span className="badge bg-red-50 text-red-700">
                            <AlertTriangle className="h-3 w-3" />
                            {t.common.urgent}
                          </span>
                        )}
                        <span
                          className={`badge ${
                            apt.status === 'in_consultation'
                              ? 'bg-clinical-100 text-clinical-900'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {apt.status === 'in_consultation'
                            ? t.waiting.colConsultation
                            : t.waiting.colWaiting}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {apt.reason} • {formatTime(apt.arrivedAt)} ({minutesSince(apt.arrivedAt)} min)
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
                          onClick={() => onUpdateAptStatus(apt.id, 'in_consultation')}
                          className="btn-primary px-3 py-1.5 text-xs"
                        >
                          {t.waiting.startConsult}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateAptStatus(apt.id, 'done')}
                          className="btn-secondary px-3 py-1.5 text-xs"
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

        {/* Upcoming Follow-Ups + WhatsApp reminders */}
        <section className="card flex flex-col lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-4 w-4 text-clinical-700" />
              <h2 className="text-sm font-bold text-slate-900">{t.dashboard.upcomingFollowUps}</h2>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {upcomingFollowUps.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-400">{t.common.noResults}</p>
            ) : (
              upcomingFollowUps.map((doc) => {
                const pt = patientMap.get(doc.patientId);
                if (!pt || !doc.followUpDate) return null;
                const waUrl = buildWhatsAppReminderUrl(pt, db.clinic, doc.followUpDate, lang);
                return (
                  <div key={doc.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectPatient(pt)}
                        className="truncate text-sm font-semibold text-slate-900 hover:text-clinical-700"
                      >
                        {pt.fullName}
                      </button>
                      <p className="text-xs text-slate-500">
                        {t.paper.followUpLabel} :{' '}
                        <strong className="text-slate-700">
                          {formatDisplayDate(doc.followUpDate, lang)}
                        </strong>
                      </p>
                    </div>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-clinical-200 bg-clinical-50 px-2.5 py-1.5 text-xs font-semibold text-clinical-800 transition-colors hover:bg-clinical-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </a>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Recent Archived Documents */}
      <section className="card">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">{t.dashboard.recentDocuments}</h2>
          <button
            type="button"
            onClick={() => onNavigate('archive')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-clinical-700 hover:text-clinical-800"
          >
            {t.nav.archive}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2.5 text-start">Document</th>
                <th className="px-4 py-2.5 text-start">{t.nav.patients}</th>
                <th className="px-4 py-2.5 text-start">Type</th>
                <th className="px-4 py-2.5 text-start">Date</th>
                <th className="px-5 py-2.5 text-end">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentDocs.map((doc) => {
                const pt = patientMap.get(doc.patientId);
                return (
                  <tr key={doc.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => onOpenDoc(doc)}
                        className="font-semibold text-slate-900 hover:text-clinical-700"
                      >
                        {doc.title}
                      </button>
                      {doc.ocrText && (
                        <span className="ms-2 badge bg-clinical-50 text-clinical-700">OCR</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{pt?.fullName ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className="badge bg-slate-100 text-slate-700">{t.docTypes[doc.type]}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDisplayDate(doc.date, lang)}</td>
                    <td className="px-5 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => onOpenDoc(doc)}
                        className="text-xs font-semibold text-clinical-700 hover:underline"
                      >
                        {t.common.view}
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
  );
}
