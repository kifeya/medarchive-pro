import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Plus,
  Printer,
  X,
} from 'lucide-react';
import type {
  ClinicalDocument,
  Language,
  MedArchiveDatabase,
  PaymentMethod,
  PaymentStatus,
  UserAccount,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { createId, downloadCsv, formatDisplayDate, todayIsoDate } from '../utils/helpers';

interface BillingViewProps {
  db: MedArchiveDatabase;
  currentUser: UserAccount;
  lang: Language;
  t: TranslationStrings;
  onAddReceipt: (doc: ClinicalDocument) => void;
  onOpenReceipt: (doc: ClinicalDocument) => void;
  onNotify: (tone: 'success' | 'info', text: string) => void;
}

interface BillingRow {
  id: string;
  date: string;
  patientName: string;
  label: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  receiptNumber: string;
  docRef?: ClinicalDocument;
}

export function BillingView({
  db,
  currentUser,
  lang,
  t,
  onAddReceipt,
  onOpenReceipt,
  onNotify,
}: BillingViewProps) {
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const activePatients = db.patients.filter((p) => !p.deletedAt);
  const patientMap = useMemo(() => new Map(activePatients.map((p) => [p.id, p])), [activePatients]);

  const [newPatientId, setNewPatientId] = useState('');
  const [newLabel, setNewLabel] = useState('Consultation médicale');
  const [newAmount, setNewAmount] = useState(String(db.clinic.defaultFee));
  const [newMethod, setNewMethod] = useState<PaymentMethod>('cash');
  const [newStatus, setNewStatus] = useState<PaymentStatus>('paid');

  const rows = useMemo<BillingRow[]>(() => {
    const docRows: BillingRow[] = db.documents
      .filter((d) => !d.deletedAt && d.billing)
      .map((d) => ({
        id: d.id,
        date: d.date,
        patientName: patientMap.get(d.patientId)?.fullName ?? 'Patient',
        label: d.title,
        amount: d.billing!.amount,
        method: d.billing!.method,
        status: d.billing!.status,
        receiptNumber: d.billing!.receiptNumber || d.id.toUpperCase(),
        docRef: d,
      }));

    const aptRows: BillingRow[] = db.appointments
      .filter(
        (a) =>
          !a.archivedDocumentId &&
          (a.paymentStatus === 'paid' || a.paymentStatus === 'cnam_pending')
      )
      .map((a) => ({
        id: a.id,
        date: a.arrivedAt.slice(0, 10),
        patientName: patientMap.get(a.patientId)?.fullName ?? 'Patient',
        label: `Consultation — ${a.reason}`,
        amount: a.fee,
        method: a.paymentMethod,
        status: a.paymentStatus,
        receiptNumber: `FILE-${a.id.slice(-4).toUpperCase()}`,
      }));

    return [...docRows, ...aptRows]
      .filter((r) => (methodFilter === 'all' ? true : r.method === methodFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.documents, db.appointments, patientMap, methodFilter]);

  const totals = useMemo(() => {
    const today = todayIsoDate();
    const month = today.slice(0, 7);
    let todaySum = 0;
    let monthSum = 0;
    let cashSum = 0;
    let cardSum = 0;
    let cnamSum = 0;
    for (const r of rows) {
      if (r.date === today) todaySum += r.amount;
      if (r.date.startsWith(month)) monthSum += r.amount;
      if (r.method === 'cash') cashSum += r.amount;
      if (r.method === 'card') cardSum += r.amount;
      if (r.method === 'cnam') cnamSum += r.amount;
    }
    return { todaySum, monthSum, cashSum, cardSum, cnamSum, total: cashSum + cardSum + cnamSum };
  }, [rows]);

  // Mini SVG chart grouped by recent dates
  const dailySeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) {
      map.set(r.date, (map.get(r.date) ?? 0) + r.amount);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7);
  }, [rows]);

  const maxBar = Math.max(100, ...dailySeries.map(([, val]) => val));

  const handleExportCsv = () => {
    downloadCsv(
      `MedArchive-Finances-${todayIsoDate()}.csv`,
      ['Date', 'Réf. Reçu', 'Patient', 'Libellé', `Montant (${db.clinic.currency})`, 'Mode', 'Statut'],
      rows.map((r) => [
        r.date,
        r.receiptNumber,
        r.patientName,
        r.label,
        r.amount.toFixed(2),
        r.method.toUpperCase(),
        r.status,
      ])
    );
    onNotify('success', 'Export CSV comptable téléchargé.');
  };

  const handleCreateReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    const patientId = newPatientId || activePatients[0]?.id;
    if (!patientId) return;
    const now = new Date().toISOString();
    const doc: ClinicalDocument = {
      id: createId('rec'),
      patientId,
      type: 'recu',
      inputMode: 'manual',
      title: newLabel.trim() || 'Consultation médicale',
      date: todayIsoDate(),
      city: db.clinic.city,
      paperSize: 'A5',
      lang,
      tags: ['reçu', 'honoraires', newMethod],
      billing: {
        amount: Number(newAmount) || db.clinic.defaultFee,
        method: newMethod,
        status: newStatus,
        receiptNumber: `REC-${new Date().getFullYear()}-${String(db.documents.length + 105).padStart(3, '0')}`,
        paidAt: newStatus === 'paid' ? now : undefined,
      },
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    onAddReceipt(doc);
    setModalOpen(false);
  };

  const methodBadge = (m: PaymentMethod) =>
    m === 'cash'
      ? { label: 'Espèces', cls: 'bg-clinical-50 text-clinical-800' }
      : m === 'card'
        ? { label: 'Carte', cls: 'bg-sky-50 text-sky-800' }
        : { label: 'CNAM', cls: 'bg-slate-100 text-slate-800' };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-h1 text-ink">{t.nav.billing}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Suivi des honoraires, reçus imprimables et export CSV comptable.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary">
            <Download className="h-4 w-4" /> {t.common.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => {
              setNewPatientId(activePatients[0]?.id || '');
              setNewAmount(String(db.clinic.defaultFee));
              setModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" /> Nouveau reçu
          </button>
        </div>
      </div>

      {/* Unified Hairline-Divided Glass Metric Rail (matches luxury reference format) */}
      <div className="glass-rail grid grid-cols-2 divide-y divide-line sm:grid-cols-4 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
        <div className="glass-rail-cell">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="type-eyebrow text-ink-muted">{t.dashboard.todayRevenue}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
          </div>
          <div>
            <p className="font-mono text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
              {totals.todaySum.toFixed(0)} {db.clinic.currency}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
              <span>Journalier</span>
            </p>
          </div>
        </div>

        <div className="glass-rail-cell">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="type-eyebrow text-ink-muted">{t.dashboard.monthlyRevenue}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
          </div>
          <div>
            <p className="font-mono text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
              {totals.monthSum.toFixed(0)} {db.clinic.currency}
            </p>
            <p className="mt-2 text-xs text-ink-muted">Mois en cours</p>
          </div>
        </div>

        <div className="glass-rail-cell">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="type-eyebrow text-ink-muted">Espèces / Carte</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
          </div>
          <div>
            <p className="font-mono text-[22px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums">
              {totals.cashSum} / {totals.cardSum} {db.clinic.currency}
            </p>
            <p className="mt-2 text-xs text-ink-muted">Encaissement direct</p>
          </div>
        </div>

        <div className="glass-rail-cell">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="type-eyebrow text-ink-muted">Part CNAM</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
          </div>
          <div>
            <p className="font-mono text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
              {totals.cnamSum.toFixed(0)} {db.clinic.currency}
            </p>
            <p className="mt-2 text-xs text-ink-muted">Tiers payant</p>
          </div>
        </div>
      </div>

      {/* Inline SVG Revenue Chart + Method Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="card p-6 lg:col-span-8">
          <h2 className="type-h2 mb-4 text-ink">Évolution récente des recettes</h2>
          {dailySeries.length === 0 ? (
            <p className="py-12 text-center text-xs text-ink-subtle">Aucune donnée financière</p>
          ) : (
            <div className="flex h-48 items-end justify-around gap-4 border-b border-line px-2 pb-2 pt-6">
              {dailySeries.map(([day, val]) => {
                const heightPct = Math.max(8, Math.round((val / maxBar) * 100));
                return (
                  <div key={day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="font-mono text-[11px] font-semibold text-ink-secondary tabular-nums">
                      {val}
                    </span>
                    <div
                      className="w-full max-w-[44px] rounded-t-md transition-all opacity-90 hover:opacity-100"
                      style={{ height: `${heightPct}%`, backgroundColor: 'var(--accent)' }}
                      title={`${day} : ${val} ${db.clinic.currency}`}
                    />
                    <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                      {formatDisplayDate(day, lang).slice(0, 5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card flex flex-col justify-between p-6 lg:col-span-4">
          <h2 className="type-h2 mb-4 text-ink">Répartition par mode</h2>
          <div className="space-y-4">
            {[
              { label: 'Espèces', value: totals.cashSum, color: 'var(--accent)' },
              { label: 'Carte bancaire', value: totals.cardSum, color: '#64748b' },
              { label: 'Tiers payant CNAM', value: totals.cnamSum, color: '#94a3b8' },
            ].map((item) => {
              const pct = totals.total > 0 ? Math.round((item.value / totals.total) * 100) : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1.5 flex justify-between text-xs text-ink-secondary">
                    <span>{item.label}</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {item.value} {db.clinic.currency} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 font-mono text-xs text-ink-muted tabular-nums">
            Total cumulé : {totals.total.toFixed(2)} {db.clinic.currency}
          </p>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-slate-900">Journal des encaissements</h2>
          <div className="flex gap-1.5">
            {(['all', 'cash', 'card', 'cnam'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethodFilter(m)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  methodFilter === m
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {m === 'all' ? 'Tout' : m === 'cash' ? 'Espèces' : m === 'card' ? 'Carte' : 'CNAM'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2.5 text-start">Date</th>
                <th className="px-4 py-2.5 text-start">Réf.</th>
                <th className="px-4 py-2.5 text-start">Patient</th>
                <th className="px-4 py-2.5 text-start">Acte</th>
                <th className="px-4 py-2.5 text-start">Mode</th>
                <th className="px-4 py-2.5 text-end">Montant</th>
                <th className="px-5 py-2.5 text-end">Reçu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const badge = methodBadge(r.method);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                      {formatDisplayDate(r.date, lang)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                      {r.receiptNumber}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{r.patientName}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{r.label}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`badge ${badge.cls}`}>{badge.label}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-end font-bold text-slate-900 tabular-nums">
                      {r.amount.toFixed(2)} {db.clinic.currency}
                    </td>
                    <td className="px-5 py-3 text-end">
                      {r.docRef ? (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt({ ...r.docRef!, type: 'recu' })}
                          className="btn-ghost px-2 py-1 text-xs text-clinical-700"
                        >
                          <Printer className="h-3.5 w-3.5" /> Reçu
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Receipt Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleCreateReceipt}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-modal animate-slide-up"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Émettre un reçu d&apos;honoraires</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="label-text">Patient</label>
              <select
                value={newPatientId}
                onChange={(e) => setNewPatientId(e.target.value)}
                className="input-field"
              >
                {activePatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Acte / Libellé</label>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="label-text">Montant</label>
                <input
                  type="number"
                  min="0"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Mode</label>
                <select
                  value={newMethod}
                  onChange={(e) => setNewMethod(e.target.value as PaymentMethod)}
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
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as PaymentStatus)}
                  className="input-field"
                >
                  <option value="paid">Payé</option>
                  <option value="pending">En attente</option>
                  <option value="cnam_pending">CNAM</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Annuler
              </button>
              <button type="submit" className="btn-primary">
                Enregistrer &amp; Émettre
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
