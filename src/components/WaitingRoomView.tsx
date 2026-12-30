import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FilePlus2,
  GripVertical,
  History,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppointmentEntry,
  Language,
  MedArchiveDatabase,
  Patient,
  PaymentMethod,
  PaymentStatus,
  WaitingStatus,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import {
  addDaysIso,
  createId,
  formatDisplayDate,
  formatDurationBetween,
  formatElapsed,
  formatTime,
  getInitials,
  todayIsoDate,
} from '../utils/helpers';

interface WaitingRoomViewProps {
  db: MedArchiveDatabase;
  lang: Language;
  t: TranslationStrings;
  onAddAppointment: (apt: AppointmentEntry) => void;
  onUpdateStatus: (aptId: string, status: WaitingStatus) => void;
  onUpdateBilling: (
    aptId: string,
    patch: Partial<Pick<AppointmentEntry, 'fee' | 'paymentMethod' | 'paymentStatus'>>
  ) => void;
  onRemoveAppointment: (aptId: string) => void;
  onScheduleFollowUp: (
    aptId: string,
    payload: { date: string; time?: string; reason: string; notes?: string }
  ) => void;
  onSelectPatient: (patient: Patient) => void;
  onNewPrescription: (patientId: string) => void;
  onOpenArchivedDoc: (docId: string) => void;
}

export function WaitingRoomView({
  db,
  lang,
  t,
  onAddAppointment,
  onUpdateStatus,
  onUpdateBilling,
  onRemoveAppointment,
  onScheduleFollowUp,
  onSelectPatient,
  onNewPrescription,
  onOpenArchivedDoc,
}: WaitingRoomViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');
  const [fee, setFee] = useState(String(db.clinic.defaultFee));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending');

  // Follow-up Rendez-vous modal state
  const [rdvApt, setRdvApt] = useState<AppointmentEntry | null>(null);
  const [rdvDate, setRdvDate] = useState('');
  const [rdvTime, setRdvTime] = useState('09:30');
  const [rdvReason, setRdvReason] = useState('');
  const [rdvNotes, setRdvNotes] = useState('');

  // Drag-and-drop state
  const [draggedAptId, setDraggedAptId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<WaitingStatus | null>(null);

  // Live 1s tick for crisp single-section timers (resets to 00:00 on every stage move)
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activePatients = db.patients.filter((p) => !p.deletedAt);
  const patientMap = new Map(activePatients.map((p) => [p.id, p]));

  const ui =
    lang === 'ar'
      ? {
          hint: 'اسحب البطاقة وأفلتها بين الأعمدة أو استخدم الأزرار · مريض واحد فقط في الفحص · نقل المريض إلى «تم الفحص» يؤرشف الاستشارة تلقائياً.',
          history: 'السجل',
          prescription: 'وصفة طبية',
          toConsult: 'للفحص',
          toWaiting: 'للانتظار',
          terminate: 'إنهاء',
          reopen: 'استئناف',
          archivedAuto: 'مؤرشف تلقائياً',
          viewArchive: 'الأرشيف',
          dropHere: 'أفلت المريض هنا',
          roomBusyDrop: (name: string) => `قاعة الفحص مشغولة — ${name} قيد الفحص (الحد الأقصى 1)`,
          roomBusyTip: (name: string) => `${name} قيد الفحص حالياً. أنهِ الفحص أو أعده للانتظار أولاً.`,
          step1: '01 · انتظار',
          step2: '02 · فحص',
          step3: '03 · منتهي ومؤرشف',
          waitTimer: 'الانتظار',
          consultTimer: 'الفحص',
          doneTimer: 'المدة',
          fees: 'الأتعاب',
          paid: 'مدفوع',
          unpaid: 'مستحق',
          dragTitle: 'اسحب لإعادة الترتيب أو النقل',
          rdv: 'موعد',
          rdvTitle: 'تحديد موعد مراقبة',
          rdvDate: 'التاريخ',
          rdvTime: 'الساعة',
          rdvReason: 'سبب الموعد',
          rdvReasonPlaceholder: 'مثال: مراقبة التحاليل، متابعة العلاج…',
          rdvNotes: 'ملاحظات / توصيات للمريض',
          rdvNotesPlaceholder: 'مثال: على الريق، إحضار التحاليل…',
          rdvSave: 'حفظ الموعد',
          rdvPrefix: 'مراقبة — ',
          quickDays: [
            { label: '+7 أيام', days: 7 },
            { label: '+14 يوماً', days: 14 },
            { label: '+شهر', days: 30 },
            { label: '+3 أشهر', days: 90 },
          ],
        }
      : lang === 'en'
        ? {
            hint: 'Drag & drop a patient between columns or use the buttons · Max 1 patient in consultation · Moving to "Completed" auto-archives the visit.',
            history: 'History',
            prescription: 'Prescription',
            toConsult: 'Start',
            toWaiting: 'Waiting',
            terminate: 'Terminate',
            reopen: 'Reopen',
            archivedAuto: 'Auto-archived',
            viewArchive: 'View archive',
            dropHere: 'Drop patient here',
            roomBusyDrop: (name: string) => `Room occupied — ${name} is already in consultation (max 1)`,
            roomBusyTip: (name: string) => `${name} is already in consultation. Complete or return them to waiting first.`,
            step1: '01 · WAITING',
            step2: '02 · CONSULTATION',
            step3: '03 · COMPLETED',
            waitTimer: 'Waiting',
            consultTimer: 'In session',
            doneTimer: 'Duration',
            fees: 'Fees',
            paid: 'Paid',
            unpaid: 'Due',
            dragTitle: 'Drag to move between columns',
            rdv: 'Appointment',
            rdvTitle: 'Schedule follow-up appointment',
            rdvDate: 'Date',
            rdvTime: 'Time',
            rdvReason: 'Reason / Purpose',
            rdvReasonPlaceholder: 'e.g. Lab review, treatment follow-up…',
            rdvNotes: 'Notes / Patient instructions',
            rdvNotesPlaceholder: 'e.g. Fasting, bring previous lab results…',
            rdvSave: 'Save appointment',
            rdvPrefix: 'Follow-up — ',
            quickDays: [
              { label: '+7d', days: 7 },
              { label: '+14d', days: 14 },
              { label: '+1 mo', days: 30 },
              { label: '+3 mo', days: 90 },
            ],
          }
        : {
            hint: 'Glissez-déposez un patient entre les colonnes ou utilisez les boutons · 1 patient max en consultation · « Terminé » archive automatiquement.',
            history: 'Historique',
            prescription: 'Ordonnance',
            toConsult: 'Consultation',
            toWaiting: 'En attente',
            terminate: 'Terminer',
            reopen: 'Reprendre',
            archivedAuto: 'Archivé auto',
            viewArchive: 'Archive',
            dropHere: 'Déposer le patient ici',
            roomBusyDrop: (name: string) => `Cabinet occupé — ${name} est déjà en consultation (max 1)`,
            roomBusyTip: (name: string) => `${name} est déjà en consultation. Terminez ou remettez ce patient en attente d’abord.`,
            step1: '01 · EN ATTENTE',
            step2: '02 · CONSULTATION',
            step3: '03 · TERMINÉ & ARCHIVÉ',
            waitTimer: 'Attente',
            consultTimer: 'En cours',
            doneTimer: 'Durée',
            fees: 'Honoraires',
            paid: 'Payé',
            unpaid: 'À payer',
            dragTitle: 'Glisser pour déplacer',
            rdv: 'Rendez-vous',
            rdvTitle: 'Planifier un rendez-vous',
            rdvDate: 'Date',
            rdvTime: 'Heure',
            rdvReason: 'Motif du rendez-vous',
            rdvReasonPlaceholder: 'Ex. Contrôle bilan, suivi traitement…',
            rdvNotes: 'Notes / Consignes patient',
            rdvNotesPlaceholder: 'Ex. À jeun, apporter analyse HbA1c…',
            rdvSave: 'Enregistrer le rendez-vous',
            rdvPrefix: 'Contrôle — ',
            quickDays: [
              { label: '+7j', days: 7 },
              { label: '+14j', days: 14 },
              { label: '+1 mois', days: 30 },
              { label: '+3 mois', days: 90 },
            ],
          };

  const columns: {
    status: WaitingStatus;
    title: string;
    eyebrow: string;
  }[] = [
    {
      status: 'waiting',
      title: t.waiting.colWaiting,
      eyebrow: ui.step1,
    },
    {
      status: 'in_consultation',
      title: t.waiting.colConsultation,
      eyebrow: ui.step2,
    },
    {
      status: 'done',
      title: t.waiting.colDone,
      eyebrow: ui.step3,
    },
  ];

  const waitingCount = db.appointments.filter((a) => a.status === 'waiting').length;
  const consultCount = db.appointments.filter((a) => a.status === 'in_consultation').length;
  const doneCount = db.appointments.filter((a) => a.status === 'done').length;
  const activeConsultationApt = db.appointments.find((a) => a.status === 'in_consultation') || null;
  const activeConsultPatientName = activeConsultationApt
    ? patientMap.get(activeConsultationApt.patientId)?.fullName ?? 'Patient'
    : '';

  const openRdvModal = (apt: AppointmentEntry) => {
    setRdvApt(apt);
    setRdvDate(apt.followUpDate || addDaysIso(todayIsoDate(), 14));
    setRdvTime(apt.followUpTime || '09:30');
    setRdvReason(apt.followUpReason || `${ui.rdvPrefix}${apt.reason}`);
    setRdvNotes(apt.followUpNotes || '');
  };

  const handleSaveRdv = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rdvApt || !rdvDate || !rdvReason.trim()) return;
    onScheduleFollowUp(rdvApt.id, {
      date: rdvDate,
      time: rdvTime.trim() || undefined,
      reason: rdvReason.trim(),
      notes: rdvNotes.trim() || undefined,
    });
    setRdvApt(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const patientId = selectedPatientId || activePatients[0]?.id;
    if (!patientId || !reason.trim()) return;
    const nowIso = new Date().toISOString();
    onAddAppointment({
      id: createId('apt'),
      patientId,
      reason: reason.trim(),
      status: 'waiting',
      priority,
      arrivedAt: nowIso,
      stageEnteredAt: nowIso,
      fee: Number(fee) || db.clinic.defaultFee,
      paymentMethod,
      paymentStatus,
    });
    setReason('');
    setPriority('normal');
    setModalOpen(false);
  };

  // Drag-and-drop handlers
  const handleDragStart = (e: React.DragEvent, aptId: string) => {
    setDraggedAptId(aptId);
    e.dataTransfer.setData('text/plain', aptId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedAptId(null);
    setDragOverStatus(null);
  };

  const handleDragOver = (e: React.DragEvent, status: WaitingStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleDragLeave = (e: React.DragEvent, status: WaitingStatus) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dragOverStatus === status) {
      setDragOverStatus(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStatus: WaitingStatus) => {
    e.preventDefault();
    const aptId = e.dataTransfer.getData('text/plain') || draggedAptId;
    setDraggedAptId(null);
    setDragOverStatus(null);
    if (!aptId) return;
    const current = db.appointments.find((a) => a.id === aptId);
    if (!current || current.status === targetStatus) return;
    onUpdateStatus(aptId, targetStatus);
  };

  const draggedApt = draggedAptId ? db.appointments.find((a) => a.id === draggedAptId) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-h1 text-ink">{t.waiting.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{ui.hint}</p>
        </div>
        <button
          type="button"
          id="btn-add-queue"
          onClick={() => {
            setSelectedPatientId(activePatients[0]?.id || '');
            setFee(String(db.clinic.defaultFee));
            setModalOpen(true);
          }}
          className="btn-primary shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{t.waiting.addToQueue}</span>
        </button>
      </div>

      {/* Unified Glass-Rail Stage Summary */}
      <div className="glass-rail grid grid-cols-3 divide-x divide-line rtl:divide-x-reverse">
        <div className="glass-rail-cell py-4">
          <span className="type-eyebrow text-ink-muted">{ui.step1}</span>
          <p className="font-mono text-2xl font-semibold leading-none text-ink tabular-nums">
            {waitingCount}
          </p>
        </div>
        <div className="glass-rail-cell py-4">
          <span className="type-eyebrow text-ink-muted">{ui.step2}</span>
          <p className="flex items-center gap-2 font-mono text-2xl font-semibold leading-none text-ink tabular-nums">
            <span>
              {consultCount}
              <span className="text-sm font-normal text-ink-subtle"> / 1</span>
            </span>
            {consultCount > 0 && (
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            )}
          </p>
        </div>
        <div className="glass-rail-cell py-4">
          <span className="type-eyebrow text-ink-muted">{ui.step3}</span>
          <p className="font-mono text-2xl font-semibold leading-none text-ink tabular-nums">
            {doneCount}
          </p>
        </div>
      </div>

      {/* Live 3-Column Drag-and-Drop Board */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {columns.map((col) => {
          const items = db.appointments
            .filter((a) => a.status === col.status)
            .sort((a, b) => {
              if (a.priority !== b.priority) return a.priority === 'urgent' ? -1 : 1;
              return a.arrivedAt.localeCompare(b.arrivedAt);
            });
          const isDropTarget = dragOverStatus === col.status && draggedApt?.status !== col.status;
          const isConsultBlockedDrop =
            isDropTarget &&
            col.status === 'in_consultation' &&
            Boolean(activeConsultationApt && activeConsultationApt.id !== draggedAptId);

          return (
            <section
              key={col.status}
              id={`queue-col-${col.status}`}
              data-status={col.status}
              onDragOver={(e) => handleDragOver(e, col.status)}
              onDragLeave={(e) => handleDragLeave(e, col.status)}
              onDrop={(e) => handleDrop(e, col.status)}
              className="flex min-h-[380px] flex-col rounded-2xl border p-4 backdrop-blur-md transition-all duration-150"
              style={{
                borderColor: isConsultBlockedDrop
                  ? 'var(--alert-amber-border)'
                  : isDropTarget
                    ? 'var(--accent)'
                    : 'var(--border-hairline)',
                borderStyle: isDropTarget ? 'dashed' : 'solid',
                backgroundColor: isConsultBlockedDrop
                  ? 'var(--alert-amber-bg)'
                  : isDropTarget
                    ? 'var(--accent-soft)'
                    : 'var(--bg-sunken)',
                boxShadow: isConsultBlockedDrop
                  ? '0 0 0 3px var(--alert-amber-bg)'
                  : isDropTarget
                    ? '0 0 0 3px var(--accent-soft)'
                    : undefined,
              }}
            >
              {/* Column Header */}
              <header className="mb-4 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        col.status === 'in_consultation'
                          ? 'var(--accent)'
                          : col.status === 'waiting'
                            ? 'var(--ink-secondary)'
                            : 'var(--ink-subtle)',
                    }}
                  />
                  <h2 className="text-[14px] font-semibold text-ink">{col.title}</h2>
                </div>
                <span
                  className={`badge font-mono tabular-nums ${
                    col.status === 'in_consultation' && items.length >= 1
                      ? 'chip-accent'
                      : 'chip-neutral'
                  }`}
                >
                  {col.status === 'in_consultation' ? `${items.length} / 1` : items.length}
                </span>
              </header>

              {/* Drop Target Banner */}
              {isDropTarget && (
                <div
                  className="mb-3 rounded-xl border border-dashed px-3 py-2.5 text-center text-xs font-semibold"
                  style={{
                    borderColor: isConsultBlockedDrop ? 'var(--alert-amber-border)' : 'var(--accent)',
                    color: isConsultBlockedDrop ? 'var(--alert-amber-ink)' : 'var(--accent)',
                    backgroundColor: 'var(--glass-layer-2)',
                  }}
                >
                  {isConsultBlockedDrop
                    ? ui.roomBusyDrop(activeConsultPatientName)
                    : ui.dropHere}
                </div>
              )}

              {/* Column Cards */}
              <div className="flex flex-1 flex-col gap-3">
                {items.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line py-12 text-xs text-ink-subtle">
                    {isDropTarget ? ui.dropHere : t.waiting.emptyCol}
                  </div>
                ) : (
                  items.map((apt) => {
                    const pt = patientMap.get(apt.patientId);
                    const isDragging = draggedAptId === apt.id;
                    const isUrgent = apt.priority === 'urgent' && col.status !== 'done';
                    const isConsulting = col.status === 'in_consultation';
                    const isDone = col.status === 'done';

                    // Per-section timer anchor: resets to 00:00 on every stage move
                    const sectionStartIso = isConsulting
                      ? apt.stageEnteredAt || apt.startedAt || apt.arrivedAt
                      : isDone
                        ? apt.completedAt || apt.stageEnteredAt || apt.arrivedAt
                        : apt.stageEnteredAt || apt.arrivedAt;

                    const timerLabel = isConsulting
                      ? ui.consultTimer
                      : isDone
                        ? ui.doneTimer
                        : ui.waitTimer;

                    const timerValue = isDone
                      ? apt.startedAt && apt.completedAt
                        ? formatDurationBetween(apt.startedAt, apt.completedAt)
                        : '—'
                      : formatElapsed(sectionStartIso, nowTick);

                    const paymentDotColor =
                      apt.paymentStatus === 'paid'
                        ? 'var(--accent)'
                        : apt.paymentStatus === 'cnam_pending'
                          ? 'var(--ink-muted)'
                          : '#d97706';

                    const paymentTextColor =
                      apt.paymentStatus === 'paid'
                        ? 'var(--accent)'
                        : apt.paymentStatus === 'cnam_pending'
                          ? 'var(--ink-secondary)'
                          : 'var(--alert-amber-ink)';

                    const paymentLabel =
                      apt.paymentStatus === 'paid'
                        ? ui.paid
                        : apt.paymentStatus === 'cnam_pending'
                          ? 'CNAM'
                          : ui.unpaid;

                    return (
                      <article
                        key={apt.id}
                        id={`apt-card-${apt.id}`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, apt.id)}
                        onDragEnd={handleDragEnd}
                        className={`group relative flex cursor-grab flex-col gap-3 rounded-2xl border bg-[var(--bg-elevated)] p-4 backdrop-blur-xl transition-all duration-150 active:cursor-grabbing ${
                          isDragging
                            ? 'scale-[0.98] opacity-40'
                            : 'hover:shadow-elevated'
                        }`}
                        style={{
                          borderColor: isUrgent
                            ? 'var(--alert-red-border)'
                            : isConsulting
                              ? 'var(--accent-border)'
                              : 'var(--border-hairline)',
                          boxShadow: isConsulting
                            ? '0 14px 28px -18px rgba(15, 118, 110, 0.32), var(--shadow-card)'
                            : 'var(--shadow-card)',
                        }}
                      >
                        {/* Zone 1: Drag Grip + Initials Orb + Name/Reason + Delete */}
                        <div className="flex items-start gap-2.5">
                          <span
                            className="mt-2.5 -ms-1 shrink-0 text-ink-subtle/70 transition-colors group-hover:text-ink-secondary"
                            title={ui.dragTitle}
                            aria-hidden="true"
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </span>

                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[11.5px] font-semibold tracking-wide"
                            style={{
                              backgroundColor: isUrgent
                                ? 'var(--alert-red-bg)'
                                : isConsulting
                                  ? 'var(--accent-soft)'
                                  : 'var(--bg-sunken)',
                              borderColor: isUrgent
                                ? 'var(--alert-red-border)'
                                : isConsulting
                                  ? 'var(--accent-border)'
                                  : 'var(--border-hairline)',
                              color: isUrgent
                                ? 'var(--alert-red-ink)'
                                : isConsulting
                                  ? 'var(--accent)'
                                  : 'var(--ink-secondary)',
                            }}
                          >
                            {getInitials(pt?.fullName ?? 'P')}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() => pt && onSelectPatient(pt)}
                                className="truncate text-start text-[14px] font-semibold leading-tight tracking-[-0.012em] text-ink hover:underline"
                              >
                                {pt?.fullName ?? 'Patient'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveAppointment(apt.id)}
                                className="-me-1 shrink-0 rounded-lg p-1 text-ink-subtle opacity-60 transition-all hover:bg-red-50 hover:text-red-600 hover:opacity-100"
                                title="Retirer de la file"
                                aria-label="Retirer de la file"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-ink-muted">{apt.reason}</p>
                            {(isUrgent || isDone) && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                {isUrgent && (
                                  <span className="badge chip-allergy py-0 text-[10px]">
                                    <AlertTriangle className="h-2.5 w-2.5" />
                                    {t.common.urgent}
                                  </span>
                                )}
                                {isDone && (
                                  <span className="badge chip-accent py-0 text-[10px]">
                                    <Archive className="h-2.5 w-2.5" />
                                    {ui.archivedAuto}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Zone 2: Clean Allergy Alert Strip */}
                        {pt && pt.allergies.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {pt.allergies.map((alg) => (
                              <span
                                key={alg}
                                className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium"
                                style={{
                                  backgroundColor: 'var(--alert-red-bg)',
                                  borderColor: 'var(--alert-red-border)',
                                  color: 'var(--alert-red-ink)',
                                }}
                              >
                                <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                                <span>{alg}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Zone 3: Unified Hairline Telemetry Strip (Single-Section Timer + Fees) */}
                        <div className="grid grid-cols-[1.15fr_0.85fr] divide-x divide-line overflow-hidden rounded-xl border border-line bg-surface-muted/80 rtl:divide-x-reverse">
                          {/* Cell 1: Active Section Timer ONLY */}
                          <div className="flex flex-col gap-0.5 px-2.5 py-2">
                            <span className="flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-ink-subtle">
                              {isConsulting ? (
                                <span
                                  className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full"
                                  style={{ backgroundColor: 'var(--accent)' }}
                                />
                              ) : (
                                <Clock className="h-2.5 w-2.5 shrink-0" />
                              )}
                              <span className="truncate">{timerLabel}</span>
                              <span className="ms-auto shrink-0 font-mono font-normal tracking-normal text-ink-subtle/90 tabular-nums">
                                {formatTime(sectionStartIso)}
                              </span>
                            </span>
                            <span
                              id={`apt-timer-${apt.id}`}
                              dir="ltr"
                              className="inline-block self-start font-mono text-[13.5px] font-semibold leading-tight tabular-nums"
                              style={{ color: isConsulting ? 'var(--accent)' : 'var(--ink-primary)' }}
                            >
                              {timerValue}
                            </span>
                          </div>

                          {/* Cell 2: Clickable Fee & Payment Status */}
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBilling(apt.id, {
                                paymentStatus: apt.paymentStatus === 'paid' ? 'pending' : 'paid',
                              })
                            }
                            className="flex flex-col gap-0.5 px-2.5 py-2 text-start transition-colors hover:bg-white/40 dark:hover:bg-white/[0.04]"
                            title="Basculer Payé / À payer"
                          >
                            <span className="flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.06em]">
                              <span
                                className="h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: paymentDotColor }}
                              />
                              <span className="truncate" style={{ color: paymentTextColor }}>
                                {paymentLabel}
                              </span>
                            </span>
                            <span
                              dir="ltr"
                              className="inline-block self-start whitespace-nowrap font-mono text-[13.5px] font-semibold leading-tight text-ink tabular-nums"
                            >
                              {apt.fee}{' '}
                              <span className="text-[10.5px] font-medium text-ink-muted">
                                {db.clinic.currency}
                              </span>
                            </span>
                          </button>
                        </div>

                        {/* Zone 4: Balanced Stage-Specific Action Dock */}
                        <div className="flex flex-col gap-1.5">
                          {/* EN ATTENTE */}
                          {col.status === 'waiting' && (
                            <div className="flex items-center gap-1.5">
                              {pt && (
                                <button
                                  type="button"
                                  id={`apt-history-${apt.id}`}
                                  onClick={() => onSelectPatient(pt)}
                                  className="btn-secondary h-9 shrink-0 px-3 text-xs"
                                >
                                  <History className="h-3.5 w-3.5 text-ink-muted" />
                                  <span>{ui.history}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                id={`apt-to-consult-${apt.id}`}
                                disabled={Boolean(activeConsultationApt)}
                                title={
                                  activeConsultationApt
                                    ? ui.roomBusyTip(activeConsultPatientName)
                                    : undefined
                                }
                                onClick={() => onUpdateStatus(apt.id, 'in_consultation')}
                                className="btn-primary h-9 flex-1 px-3 text-xs"
                              >
                                <span className="truncate">{ui.toConsult}</span>
                                {lang === 'ar' ? (
                                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                                ) : (
                                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                                )}
                              </button>
                            </div>
                          )}

                          {/* EN CONSULTATION */}
                          {col.status === 'in_consultation' && (
                            <>
                              <div className="grid grid-cols-[0.9fr_1.1fr] gap-1.5">
                                {pt && (
                                  <button
                                    type="button"
                                    id={`apt-history-${apt.id}`}
                                    onClick={() => onSelectPatient(pt)}
                                    className="btn-secondary h-8 gap-1 px-2 text-[11.5px]"
                                  >
                                    <History className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                                    <span className="whitespace-nowrap">{ui.history}</span>
                                  </button>
                                )}
                                {pt && (
                                  <button
                                    type="button"
                                    id={`apt-rx-${apt.id}`}
                                    onClick={() => onNewPrescription(pt.id)}
                                    className="btn-secondary h-8 gap-1 px-2 text-[11.5px]"
                                    style={{
                                      borderColor: 'var(--accent-border)',
                                      color: 'var(--accent)',
                                    }}
                                  >
                                    <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
                                    <span className="whitespace-nowrap">{ui.prescription}</span>
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                id={`apt-rdv-${apt.id}`}
                                onClick={() => openRdvModal(apt)}
                                className="btn-secondary h-8 w-full justify-center gap-1.5 px-2.5 text-xs"
                                style={
                                  apt.followUpDate
                                    ? {
                                        borderColor: 'var(--accent-border)',
                                        backgroundColor: 'var(--accent-soft)',
                                        color: 'var(--accent)',
                                      }
                                    : undefined
                                }
                              >
                                <CalendarPlus className="h-3.5 w-3.5 shrink-0" />
                                <span className="whitespace-nowrap">
                                  {apt.followUpDate
                                    ? `${lang === 'ar' ? 'موعد' : lang === 'en' ? 'Appt' : 'RDV'} · ${formatDisplayDate(apt.followUpDate, lang)}${
                                        apt.followUpTime ? ` · ${apt.followUpTime}` : ''
                                      }`
                                    : ui.rdv}
                                </span>
                              </button>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onUpdateStatus(apt.id, 'waiting')}
                                  className="btn-secondary h-9 w-9 shrink-0 px-0"
                                  title={ui.toWaiting}
                                  aria-label={ui.toWaiting}
                                >
                                  {lang === 'ar' ? (
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  ) : (
                                    <ArrowLeft className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  id={`apt-terminate-${apt.id}`}
                                  onClick={() => onUpdateStatus(apt.id, 'done')}
                                  className="btn-primary h-9 flex-1 px-3 text-xs"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                  <span>{ui.terminate}</span>
                                </button>
                              </div>
                            </>
                          )}

                          {/* TERMINÉ */}
                          {col.status === 'done' && (
                            <>
                              <div
                                className={`grid gap-1.5 ${
                                  apt.archivedDocumentId ? 'grid-cols-2' : 'grid-cols-1'
                                }`}
                              >
                                {pt && (
                                  <button
                                    type="button"
                                    id={`apt-history-${apt.id}`}
                                    onClick={() => onSelectPatient(pt)}
                                    className="btn-secondary h-8 px-2 text-xs"
                                  >
                                    <History className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                                    <span className="truncate">{ui.history}</span>
                                  </button>
                                )}
                                {apt.archivedDocumentId && (
                                  <button
                                    type="button"
                                    id={`apt-view-archive-${apt.id}`}
                                    onClick={() => onOpenArchivedDoc(apt.archivedDocumentId!)}
                                    className="btn-secondary h-8 px-2 text-xs"
                                    style={{
                                      borderColor: 'var(--accent-border)',
                                      color: 'var(--accent)',
                                    }}
                                  >
                                    <Archive className="h-3.5 w-3.5 shrink-0" />
                                    <span className="truncate">{ui.viewArchive}</span>
                                  </button>
                                )}
                              </div>
                              <button
                                type="button"
                                id={`apt-reopen-${apt.id}`}
                                disabled={Boolean(activeConsultationApt)}
                                onClick={() => onUpdateStatus(apt.id, 'in_consultation')}
                                className="btn-ghost h-8 w-full justify-center text-xs disabled:cursor-not-allowed disabled:opacity-40"
                                title={
                                  activeConsultationApt
                                    ? ui.roomBusyTip(activeConsultPatientName)
                                    : ui.reopen
                                }
                              >
                                {lang === 'ar' ? (
                                  <ArrowRight className="h-3.5 w-3.5" />
                                ) : (
                                  <ArrowLeft className="h-3.5 w-3.5" />
                                )}
                                <span>{ui.reopen}</span>
                              </button>
                            </>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add to Waiting Room Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleAdd}
            onClick={(e) => e.stopPropagation()}
            className="glass-modal w-full max-w-md space-y-4 p-6 animate-slide-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="type-h2 text-ink">{t.waiting.addToQueue}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="label-text" htmlFor="queue-patient">
                Patient
              </label>
              <select
                id="queue-patient"
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="input-field"
                required
              >
                {activePatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} — {p.cin}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text" htmlFor="queue-reason">
                Motif de consultation
              </label>
              <input
                id="queue-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ex. Contrôle tension, fièvre, lecture bilan…"
                className="input-field"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text" htmlFor="queue-priority">
                  Priorité
                </label>
                <select
                  id="queue-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'normal' | 'urgent')}
                  className="input-field"
                >
                  <option value="normal">{t.common.normal}</option>
                  <option value="urgent">{t.common.urgent}</option>
                </select>
              </div>
              <div>
                <label className="label-text" htmlFor="queue-fee">
                  Tarif ({db.clinic.currency})
                </label>
                <input
                  id="queue-fee"
                  type="number"
                  min="0"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text" htmlFor="queue-method">
                  Paiement
                </label>
                <select
                  id="queue-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="input-field"
                >
                  <option value="cash">Espèces</option>
                  <option value="card">Carte bancaire</option>
                  <option value="cnam">CNAM</option>
                </select>
              </div>
              <div>
                <label className="label-text" htmlFor="queue-status">
                  Statut
                </label>
                <select
                  id="queue-status"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="input-field"
                >
                  <option value="pending">À encaisser</option>
                  <option value="paid">Payé</option>
                  <option value="cnam_pending">Tiers payant CNAM</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                {t.common.cancel}
              </button>
              <button type="submit" id="btn-submit-queue" className="btn-primary">
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Follow-Up Rendez-vous Modal */}
      {rdvApt && (() => {
        const rdvPatient = patientMap.get(rdvApt.patientId);
        return (
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in"
            onClick={() => setRdvApt(null)}
          >
            <form
              id="modal-rdv-form"
              onSubmit={handleSaveRdv}
              onClick={(e) => e.stopPropagation()}
              className="glass-modal w-full max-w-md space-y-4 p-6 animate-slide-up"
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-border)',
                      color: 'var(--accent)',
                    }}
                  >
                    <CalendarPlus className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="type-h2 text-ink">{ui.rdvTitle}</h2>
                    {rdvPatient && (
                      <p className="text-xs text-ink-muted">
                        {rdvPatient.fullName}
                        {rdvPatient.phone ? ` · ${rdvPatient.phone}` : ''}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRdvApt(null)}
                  className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick-pick date chips */}
              <div className="flex flex-wrap gap-1.5">
                {ui.quickDays.map((q) => {
                  const targetDate = addDaysIso(todayIsoDate(), q.days);
                  const active = rdvDate === targetDate;
                  return (
                    <button
                      key={q.days}
                      type="button"
                      id={`rdv-quick-${q.days}`}
                      onClick={() => setRdvDate(targetDate)}
                      className={`badge cursor-pointer border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        active ? 'chip-accent' : 'border-line bg-surface-muted text-ink-secondary hover:border-line-strong'
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text" htmlFor="rdv-date">
                    {ui.rdvDate}
                  </label>
                  <input
                    id="rdv-date"
                    type="date"
                    min={todayIsoDate()}
                    value={rdvDate}
                    onChange={(e) => setRdvDate(e.target.value)}
                    className="input-field font-mono tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="label-text" htmlFor="rdv-time">
                    {ui.rdvTime}
                  </label>
                  <input
                    id="rdv-time"
                    type="time"
                    value={rdvTime}
                    onChange={(e) => setRdvTime(e.target.value)}
                    className="input-field font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="label-text" htmlFor="rdv-reason">
                  {ui.rdvReason}
                </label>
                <input
                  id="rdv-reason"
                  type="text"
                  value={rdvReason}
                  onChange={(e) => setRdvReason(e.target.value)}
                  placeholder={ui.rdvReasonPlaceholder}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="label-text" htmlFor="rdv-notes">
                  {ui.rdvNotes}
                </label>
                <textarea
                  id="rdv-notes"
                  rows={2}
                  value={rdvNotes}
                  onChange={(e) => setRdvNotes(e.target.value)}
                  placeholder={ui.rdvNotesPlaceholder}
                  className="input-field resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRdvApt(null)}
                  className="btn-secondary"
                >
                  {t.common.cancel}
                </button>
                <button type="submit" id="btn-submit-rdv" className="btn-primary">
                  <CalendarPlus className="h-4 w-4" />
                  <span>{ui.rdvSave}</span>
                </button>
              </div>
            </form>
          </div>
        );
      })()}
    </div>
  );
}
