import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  FolderOpen,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppointmentEntry,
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
}

export function WaitingRoomView({
  db,
  t,
  onAddAppointment,
  onUpdateStatus,
  onUpdateBilling,
  onRemoveAppointment,
  onSelectPatient,
  onNewPrescription,
}: WaitingRoomViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');
  const [fee, setFee] = useState(String(db.clinic.defaultFee));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending');

  const activePatients = db.patients.filter((p) => !p.deletedAt);
  const patientMap = new Map(activePatients.map((p) => [p.id, p]));

  const columns: { status: WaitingStatus; title: string; accent: string }[] = [
    { status: 'waiting', title: t.waiting.colWaiting, accent: 'bg-slate-600' },
    { status: 'in_consultation', title: t.waiting.colConsultation, accent: 'bg-clinical-600' },
    { status: 'done', title: t.waiting.colDone, accent: 'bg-slate-400' },
  ];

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-h1 text-ink">{t.waiting.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t.waiting.subtitle}</p>
        </div>
        <button
          type="button"
          id="btn-add-queue"
          onClick={() => {
            setSelectedPatientId(activePatients[0]?.id || '');
            setFee(String(db.clinic.defaultFee));
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          <span>{t.waiting.addToQueue}</span>
        </button>
      </div>

      {/* Live 3-Column Consultation Queue Board */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {columns.map((col) => {
          const items = db.appointments
            .filter((a) => a.status === col.status)
            .sort((a, b) => {
              if (a.priority !== b.priority) return a.priority === 'urgent' ? -1 : 1;
              return a.arrivedAt.localeCompare(b.arrivedAt);
            });

          return (
            <section
              key={col.status}
              className="flex flex-col rounded-2xl border border-line bg-surface-muted p-4 backdrop-blur-md"
            >
              <header className="mb-4 flex items-center justify-between px-1">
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
                  <h2 className="text-[13px] font-semibold text-ink">{col.title}</h2>
                </div>
                <span className="badge chip-neutral font-mono tabular-nums">
                  {items.length}
                </span>
              </header>

              <div className="flex flex-1 flex-col gap-3">
                {items.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300 py-10 text-xs text-slate-400">
                    {t.waiting.emptyCol}
                  </div>
                ) : (
                  items.map((apt) => {
                    const pt = patientMap.get(apt.patientId);
                    const waitMins = minutesSince(apt.arrivedAt);
                    return (
                      <article
                        key={apt.id}
                        className={`rounded-xl border bg-white p-4 shadow-card transition-all hover:shadow-elevated ${
                          apt.priority === 'urgent' && col.status !== 'done'
                            ? 'border-red-200'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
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
                            </div>
                            <p className="mt-1 text-xs font-medium text-slate-600">{apt.reason}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveAppointment(apt.id)}
                            className="rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-600"
                            title="Retirer de la file"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {pt && pt.allergies.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {pt.allergies.map((alg) => (
                              <span
                                key={alg}
                                className="inline-flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-red-700"
                              >
                                <AlertTriangle className="h-2.5 w-2.5" />
                                {alg}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {formatTime(apt.arrivedAt)}
                            {col.status !== 'done' && (
                              <span className="font-semibold text-slate-700">
                                ({waitMins} min)
                              </span>
                            )}
                          </span>

                          {/* Quick payment toggle */}
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBilling(apt.id, {
                                paymentStatus:
                                  apt.paymentStatus === 'paid' ? 'pending' : 'paid',
                              })
                            }
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                              apt.paymentStatus === 'paid'
                                ? 'bg-clinical-50 text-clinical-800'
                                : apt.paymentStatus === 'cnam_pending'
                                  ? 'bg-slate-100 text-slate-700'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {apt.fee} {db.clinic.currency} •{' '}
                            {apt.paymentStatus === 'paid'
                              ? 'Payé'
                              : apt.paymentStatus === 'cnam_pending'
                                ? 'CNAM'
                                : 'En attente'}
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          {pt && (
                            <>
                              <button
                                type="button"
                                onClick={() => onSelectPatient(pt)}
                                className="btn-ghost px-2 py-1 text-xs"
                              >
                                <FolderOpen className="h-3.5 w-3.5" />
                                <span>{t.waiting.openFile}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onNewPrescription(pt.id)}
                                className="btn-ghost px-2 py-1 text-xs text-clinical-700 hover:bg-clinical-50"
                              >
                                <FilePlus2 className="h-3.5 w-3.5" />
                                <span>Ordonnance</span>
                              </button>
                            </>
                          )}

                          {col.status === 'waiting' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(apt.id, 'in_consultation')}
                              className="btn-primary ms-auto px-2.5 py-1 text-xs"
                            >
                              <span>{t.waiting.startConsult}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {col.status === 'in_consultation' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(apt.id, 'done')}
                              className="btn-primary ms-auto px-2.5 py-1 text-xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{t.waiting.finishConsult}</span>
                            </button>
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
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleAdd}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-modal animate-slide-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{t.waiting.addToQueue}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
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
              <button type="submit" className="btn-primary">
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
