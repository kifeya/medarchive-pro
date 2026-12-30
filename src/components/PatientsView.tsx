import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FilePlus2,
  FolderOpen,
  Phone,
  Search,
  UserPlus,
} from 'lucide-react';
import type { Language, MedArchiveDatabase, Patient } from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { calculateAge, formatDisplayDate, getInitials, normalizeText } from '../utils/helpers';

interface PatientsViewProps {
  db: MedArchiveDatabase;
  lang: Language;
  t: TranslationStrings;
  onSelectPatient: (patient: Patient) => void;
  onNewPatient: () => void;
  onNewPrescription: (patientId: string) => void;
}

export function PatientsView({
  db,
  lang,
  t,
  onSelectPatient,
  onNewPatient,
  onNewPrescription,
}: PatientsViewProps) {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'allergies' | 'chronic'>('all');

  const activePatients = useMemo(() => db.patients.filter((p) => !p.deletedAt), [db.patients]);
  const docCounts = useMemo(() => {
    const map = new Map<string, { count: number; lastDate: string }>();
    for (const d of db.documents) {
      if (d.deletedAt) continue;
      const cur = map.get(d.patientId);
      if (!cur) {
        map.set(d.patientId, { count: 1, lastDate: d.date });
      } else {
        map.set(d.patientId, {
          count: cur.count + 1,
          lastDate: d.date > cur.lastDate ? d.date : cur.lastDate,
        });
      }
    }
    return map;
  }, [db.documents]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return activePatients.filter((p) => {
      if (filterMode === 'allergies' && p.allergies.length === 0) return false;
      if (filterMode === 'chronic' && p.chronicConditions.length === 0) return false;
      if (!q) return true;
      return normalizeText(
        `${p.fullName} ${p.cin} ${p.phone} ${p.insuranceNumber} ${p.email} ${p.allergies.join(' ')} ${p.chronicConditions.join(' ')}`
      ).includes(q);
    });
  }, [activePatients, query, filterMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-h1 text-ink">{t.nav.patients}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            <span className="font-mono tabular-nums">{activePatients.length}</span>{' '}
            {t.dashboard.totalPatients.toLowerCase()}
          </p>
        </div>
        <button type="button" onClick={onNewPatient} className="btn-primary">
          <UserPlus className="h-4 w-4" />
          <span>{t.topbar.newPatient.replace('+ ', '')}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nom, CIN, téléphone, CNAM ou allergie…"
            className="input-field ps-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: t.common.filterAll },
            { id: 'allergies', label: t.patient.allergies },
            { id: 'chronic', label: t.patient.chronicConditions },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as typeof filterMode)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                filterMode === tab.id
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]'
                  : 'border border-line bg-surface-muted text-ink-secondary hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Patient Directory Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 text-start">Patient</th>
                <th className="px-4 py-3 text-start">CIN / CNAM</th>
                <th className="px-4 py-3 text-start">Contact</th>
                <th className="px-4 py-3 text-start">Alertes médicales</th>
                <th className="px-4 py-3 text-start">Archive</th>
                <th className="px-5 py-3 text-end">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-400">
                    {t.common.noResults}
                  </td>
                </tr>
              ) : (
                filtered.map((pt) => {
                  const info = docCounts.get(pt.id);
                  return (
                    <tr
                      key={pt.id}
                      onClick={() => onSelectPatient(pt)}
                      className="cursor-pointer transition-colors hover:bg-clinical-50/35"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clinical-100 text-xs font-bold text-clinical-800">
                            {getInitials(pt.fullName)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{pt.fullName}</p>
                            <p className="text-xs text-slate-500">
                              {calculateAge(pt.dateOfBirth, lang)} •{' '}
                              {pt.gender === 'F' ? 'F' : 'M'} •{' '}
                              <span className="font-semibold text-slate-700">{pt.bloodGroup}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <p className="font-mono font-semibold text-slate-800">{pt.cin || '—'}</p>
                        <p className="mt-0.5 text-slate-500">{pt.insuranceNumber || 'Sans CNAM'}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <p className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-slate-800">
                          <Phone className="h-3 w-3 text-slate-400" />
                          <span dir="ltr" className="inline-block tabular-nums">{pt.phone}</span>
                        </p>
                        {pt.email && <p className="mt-0.5 truncate text-slate-400">{pt.email}</p>}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {pt.allergies.map((a) => (
                            <span key={a} className="badge bg-red-50 text-red-700">
                              <AlertTriangle className="h-3 w-3" />
                              {a}
                            </span>
                          ))}
                          {pt.chronicConditions.slice(0, 2).map((c) => (
                            <span key={c} className="badge bg-amber-50 text-amber-800">
                              {c}
                            </span>
                          ))}
                          {pt.allergies.length === 0 && pt.chronicConditions.length === 0 && (
                            <span className="text-xs text-slate-400">RAS</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <p className="font-semibold text-slate-800">{info?.count ?? 0} doc(s)</p>
                        <p className="text-slate-400">
                          {info?.lastDate ? formatDisplayDate(info.lastDate, lang) : '—'}
                        </p>
                      </td>
                      <td
                        className="px-5 py-3.5 text-end"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onNewPrescription(pt.id)}
                            className="btn-ghost px-2 py-1 text-xs text-clinical-700 hover:bg-clinical-50"
                            title="Nouvelle ordonnance"
                          >
                            <FilePlus2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectPatient(pt)}
                            className="btn-secondary px-2.5 py-1 text-xs"
                          >
                            <FolderOpen className="h-3.5 w-3.5" />
                            <span>{t.common.view}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
