import { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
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
import { createId, formatTime, minutesSince } from '../utils/helpers';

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

  // Drag-and-drop state
  const [draggedAptId, setDraggedAptId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<WaitingStatus | null>(null);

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
          viewArchive: 'عرض الأرشيف',
          dropHere: 'أفلت المريض هنا',
          roomBusyDrop: (name: string) => `قاعة الفحص مشغولة — ${name} قيد الفحص (الحد الأقصى 1)`,
          roomBusyTip: (name: string) => `${name} قيد الفحص حالياً. أنهِ الفحص أو أعده للانتظار أولاً.`,
          step1: '01 · انتظار',
          step2: '02 · فحص',
          step3: '03 · منتهي ومؤرشف',
          canHistory: 'عرض السجل فقط',
          canHistoryRx: 'مريض واحد كحد أقصى · السجل + وصفة',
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
            canHistory: 'History access only',
            canHistoryRx: 'Max 1 active · History + Rx',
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
            canHistory: 'Consultation de l’historique uniquement',
            canHistoryRx: '1 patient max · Historique + ordonnance',
          };

  const columns: {
    status: WaitingStatus;
    title: string;
    eyebrow: string;
    helper: string;
  }[] = [
    {
      status: 'waiting',
      title: t.waiting.colWaiting,
      eyebrow: ui.step1,
      helper: ui.canHistory,
    },
    {
      status: 'in_consultation',
      title: t.waiting.colConsultation,
      eyebrow: ui.step2,
      helper: ui.canHistoryRx,
    },
    {
      status: 'done',
      title: t.waiting.colDone,
      eyebrow: ui.step3,
      helper: ui.archivedAuto,
    },
  ];

  const waitingCount = db.appointments.filter((a) => a.status === 'waiting').length;
  const consultCount = db.appointments.filter((a) => a.status === 'in_consultation').length;
  const doneCount = db.appointments.filter((a) => a.status === 'done').length;
  const activeConsultationApt = db.appointments.find((a) => a.status === 'in_consultation') || null;
  const activeConsultPatientName = activeConsultationApt
    ? patientMap.get(activeConsultationApt.patientId)?.fullName ?? 'Patient'
    : '';

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const patientId = selectedPatientId || activePatients[0]?.id;
    if (!patientId || !reason.trim()) return;
    onAddAppointment({
      id: createId('apt'),
      patientId,
      reason: reason.trim(),
      status: 'waiting',
      priority,
      arrivedAt: new Date().toISOString(),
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
              <header className="mb-4 flex items-start justify-between gap-2 px-1">
                <div>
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
                  <p className="mt-1 text-[11px] text-ink-muted">{col.helper}</p>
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
                    const waitMins = minutesSince(apt.arrivedAt);
                    const isDragging = draggedAptId === apt.id;

                    return (
                      <article
                        key={apt.id}
                        id={`apt-card-${apt.id}`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, apt.id)}
                        onDragEnd={handleDragEnd}
                        className={`card group cursor-grab p-4 transition-all duration-150 active:cursor-grabbing ${
                          isDragging ? 'scale-[0.98] opacity-40' : 'hover:shadow-elevated'
                        }`}
                        style={
                          apt.priority === 'urgent' && col.status !== 'done'
                            ? { borderColor: 'var(--alert-red-border)' }
                            : undefined
                        }
                      >
                        {/* Top row: Drag handle + Patient name + Remove */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-start gap-2">
                            <span
                              className="mt-0.5 shrink-0 text-ink-subtle transition-colors group-hover:text-ink-secondary"
                              title="Glisser-déposer"
                              aria-hidden="true"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => pt && onSelectPatient(pt)}
                                  className="truncate text-sm font-semibold text-ink hover:underline"
                                >
                                  {pt?.fullName ?? 'Patient'}
                                </button>
                                {apt.priority === 'urgent' && col.status !== 'done' && (
                                  <span className="badge chip-allergy">
                                    <AlertTriangle className="h-3 w-3" />
                                    {t.common.urgent}
                                  </span>
                                )}
                                {col.status === 'done' && (
                                  <span className="badge chip-accent">
                                    <Archive className="h-3 w-3" />
                                    {ui.archivedAuto}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs leading-snug text-ink-muted">
                                {apt.reason}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveAppointment(apt.id)}
                            className="shrink-0 rounded-lg p-1 text-ink-subtle transition-colors hover:bg-red-50 hover:text-red-600"
                            title="Retirer de la file"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Allergy Badges */}
                        {pt && pt.allergies.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1 ps-6">
                            {pt.allergies.map((alg) => (
                              <span key={alg} className="badge chip-allergy py-0 text-[10.5px]">
                                <AlertTriangle className="h-2.5 w-2.5" />
                                {alg}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Time & Payment Row */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-ink-subtle" />
                            {formatTime(apt.arrivedAt)}
                            {col.status !== 'done' && (
                              <span className="font-semibold text-ink-secondary">
                                ({waitMins} min)
                              </span>
                            )}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBilling(apt.id, {
                                paymentStatus: apt.paymentStatus === 'paid' ? 'pending' : 'paid',
                              })
                            }
                            className={`badge cursor-pointer font-mono tabular-nums transition-opacity hover:opacity-80 ${
                              apt.paymentStatus === 'paid'
                                ? 'chip-accent'
                                : apt.paymentStatus === 'cnam_pending'
                                  ? 'chip-neutral'
                                  : 'chip-chronic'
                            }`}
                          >
                            {apt.fee} {db.clinic.currency} ·{' '}
                            {apt.paymentStatus === 'paid'
                              ? 'Payé'
                              : apt.paymentStatus === 'cnam_pending'
                                ? 'CNAM'
                                : 'À payer'}
                          </button>
                        </div>

                        {/* Stage-Specific Action Controls (Historique only in En attente; Historique + Ordonnance + Terminer in Consultation; Archive + Reopen in Terminé) */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          {/* Always allow viewing Historique */}
                          {pt && (
                            <button
                              type="button"
                              id={`apt-history-${apt.id}`}
                              onClick={() => onSelectPatient(pt)}
                              className="btn-secondary h-8 px-2.5 text-xs"
                            >
                              <History className="h-3.5 w-3.5 text-ink-muted" />
                              <span>{ui.history}</span>
                            </button>
                          )}

                          {/* EN ATTENTE: Can ONLY view Historique + Move to Consultation */}
                          {col.status === 'waiting' && (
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
                              className="btn-primary ms-auto h-8 px-3 text-xs"
                            >
                              <span>{ui.toConsult}</span>
                              {lang === 'ar' ? (
                                <ArrowLeft className="h-3.5 w-3.5" />
                              ) : (
                                <ArrowRight className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}

                          {/* EN CONSULTATION: Can view Historique + Write Ordonnance + Move Back + Terminer (auto-archives) */}
                          {col.status === 'in_consultation' && (
                            <>
                              {pt && (
                                <button
                                  type="button"
                                  id={`apt-rx-${apt.id}`}
                                  onClick={() => onNewPrescription(pt.id)}
                                  className="btn-secondary h-8 px-2.5 text-xs"
                                  style={{
                                    borderColor: 'var(--accent-border)',
                                    color: 'var(--accent)',
                                  }}
                                >
                                  <FilePlus2 className="h-3.5 w-3.5" />
                                  <span>{ui.prescription}</span>
                                </button>
                              )}

                              <div className="ms-auto flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onUpdateStatus(apt.id, 'waiting')}
                                  className="btn-ghost h-8 px-2 text-xs"
                                  title={ui.toWaiting}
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
                                  className="btn-primary h-8 px-3 text-xs"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>{ui.terminate}</span>
                                </button>
                              </div>
                            </>
                          )}

                          {/* TERMINÉ: Auto-archived badge + View Archive doc + Reopen button */}
                          {col.status === 'done' && (
                            <>
                              {apt.archivedDocumentId && (
                                <button
                                  type="button"
                                  id={`apt-view-archive-${apt.id}`}
                                  onClick={() => onOpenArchivedDoc(apt.archivedDocumentId!)}
                                  className="btn-secondary h-8 px-2.5 text-xs"
                                  style={{
                                    borderColor: 'var(--accent-border)',
                                    color: 'var(--accent)',
                                  }}
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                  <span>{ui.viewArchive}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                id={`apt-reopen-${apt.id}`}
                                disabled={Boolean(activeConsultationApt)}
                                onClick={() => onUpdateStatus(apt.id, 'in_consultation')}
                                className="btn-ghost ms-auto h-8 px-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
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
    </div>
  );
}
