import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Database,
  Download,
  HardDrive,
  History,
  Lock,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ClinicProfile, Language, MedArchiveDatabase, UserRole } from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { dbService } from '../services/db';
import { buildDefaultLogoDataUrl, buildDefaultStampDataUrl } from '../utils/defaults';
import { daysRemainingInTrash, downloadJson, formatBytes, formatDisplayDate, todayIsoDate } from '../utils/helpers';

interface SettingsViewProps {
  db: MedArchiveDatabase;
  role: UserRole;
  lang: Language;
  t: TranslationStrings;
  onUpdateClinic: (patch: Partial<ClinicProfile>) => void;
  onImportDatabase: (next: MedArchiveDatabase, mode: 'replace') => void;
  onResetDemo: () => void;
  onRestorePatient: (patientId: string) => void;
  onPermanentDeletePatient: (patientId: string) => void;
  onRestoreDocument: (docId: string) => void;
  onPermanentDeleteDocument: (docId: string) => void;
  onExportAudit: () => void;
  onNotify: (tone: 'success' | 'error' | 'warning' | 'info', text: string) => void;
}

type SettingsTab = 'branding' | 'backup' | 'audit' | 'trash';

export function SettingsView({
  db,
  role,
  lang,
  t,
  onUpdateClinic,
  onImportDatabase,
  onResetDemo,
  onRestorePatient,
  onPermanentDeletePatient,
  onRestoreDocument,
  onPermanentDeleteDocument,
  onExportAudit,
  onNotify,
}: SettingsViewProps) {
  const perms = dbService.permissions(role);
  const [tab, setTab] = useState<SettingsTab>('branding');
  const [form, setForm] = useState<ClinicProfile>(db.clinic);
  const [auditFilter, setAuditFilter] = useState('');

  useEffect(() => {
    setForm(db.clinic);
  }, [db.clinic]);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const storageBytes = dbService.getStorageUsageBytes();
  const storageLimit = 5 * 1024 * 1024;
  const storagePct = Math.min(100, Math.round((storageBytes / storageLimit) * 100));

  const trashedPatients = db.patients.filter((p) => p.deletedAt);
  const trashedDocs = db.documents.filter((d) => d.deletedAt);

  const handleImageUpload = (file: File, target: 'logoUrl' | 'stampUrl') => {
    if (file.size > 400 * 1024) {
      onNotify('warning', 'Image > 400 KB : privilégiez un PNG léger ou SVG pour économiser le stockage local.');
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setForm((prev) => ({ ...prev, [target]: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!perms.canEditClinicBranding) {
      onNotify('error', t.common.restrictedTooltip);
      return;
    }
    onUpdateClinic(form);
    onNotify('success', 'Identité et en-tête officiel du cabinet enregistrés.');
  };

  const handleExportJson = () => {
    downloadJson(`MedArchive-Backup-${todayIsoDate()}.json`, db);
    onExportAudit();
    onNotify('success', 'Sauvegarde complète (.json) téléchargée.');
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const check = dbService.validateBackup(raw);
      if (!check.valid || !check.data) {
        onNotify('error', check.error || 'Fichier invalide.');
        return;
      }
      if (
        window.confirm(
          `Restaurer cette sauvegarde ? (${check.data.patients.length} patients, ${check.data.documents.length} documents). Les données actuelles seront remplacées.`
        )
      ) {
        onImportDatabase(check.data, 'replace');
        setForm(check.data.clinic);
      }
    };
    reader.readAsText(file);
  };

  const effectiveLogo = form.logoUrl || buildDefaultLogoDataUrl(form.name);
  const effectiveStamp = form.stampUrl || buildDefaultStampDataUrl(form);

  const filteredLogs = db.auditLogs.filter((l) =>
    auditFilter.trim()
      ? `${l.userName} ${l.action} ${l.summary}`.toLowerCase().includes(auditFilter.toLowerCase())
      : true
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-h1 text-ink">{t.settings.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Personnalisation officielle des ordonnances, sauvegardes hors-ligne, audit et corbeille.
        </p>
      </div>

      {/* Tabs */}
      <div className="card inline-flex flex-wrap gap-1 p-1.5">
        {[
          { id: 'branding', label: t.settings.tabBranding, icon: Building2 },
          { id: 'backup', label: t.settings.tabBackup, icon: Database },
          { id: 'audit', label: t.settings.tabAudit, icon: History },
          {
            id: 'trash',
            label: `${t.settings.tabTrash} (${trashedPatients.length + trashedDocs.length})`,
            icon: Trash2,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              id={`settings-tab-${item.id}`}
              onClick={() => setTab(item.id as SettingsTab)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-all ${
                tab === item.id
                  ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]'
                  : 'text-ink-secondary hover:bg-white/[0.04] hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Clinic Branding */}
      {tab === 'branding' && (
        <form onSubmit={handleSaveBranding} className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="card space-y-4 p-5 xl:col-span-7">
            {!perms.canEditClinicBranding && (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                <Lock className="h-4 w-4" /> Lecture seule en mode Secrétaire. Passez en profil Médecin pour modifier.
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-text">Nom du cabinet</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Nom complet du médecin</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.doctorName}
                  onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Spécialité</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">N° Conseil de l&apos;Ordre</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.orderNumber}
                  onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Ville</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Adresse complète</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Téléphone</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Email</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Horaires d&apos;ouverture</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.workingHours}
                  onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                />
              </div>
              <div>
                <label className="label-text">Tarif consultation par défaut</label>
                <input
                  type="number"
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.defaultFee}
                  onChange={(e) => setForm({ ...form, defaultFee: Number(e.target.value) || 0 })}
                />
              </div>
              <div>
                <label className="label-text">Devise</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Devise / Pied de page ordonnance</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.motto}
                  onChange={(e) => setForm({ ...form, motto: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Mention urgence (pied de page)</label>
                <input
                  disabled={!perms.canEditClinicBranding}
                  className="input-field"
                  value={form.emergencyNote}
                  onChange={(e) => setForm({ ...form, emergencyNote: e.target.value })}
                />
              </div>
            </div>

            {perms.canEditClinicBranding && (
              <div className="flex justify-end pt-2">
                <button type="submit" className="btn-primary">
                  <Save className="h-4 w-4" /> Enregistrer les paramètres
                </button>
              </div>
            )}
          </div>

          {/* Logo, Stamp & Live Header Preview */}
          <div className="space-y-4 xl:col-span-5">
            <div className="card space-y-4 p-5">
              <h2 className="text-sm font-bold text-slate-900">Logo &amp; Cachet / Signature</h2>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload(f, 'logoUrl');
                }}
              />
              <input
                ref={stampInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload(f, 'stampUrl');
                }}
              />

              <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-muted p-3">
                <img
                  src={effectiveLogo}
                  alt="Logo"
                  className="h-14 w-14 rounded-xl object-contain p-1 shadow-sm"
                  style={{ backgroundColor: '#FFFFFF' }}
                />
                <div className="flex-1">
                  <p className="text-xs font-bold text-ink">Logo du cabinet</p>
                  <p className="text-[11px] text-ink-muted">Enregistré en Base64 hors-ligne</p>
                  {perms.canEditClinicBranding && (
                    <div className="mt-1.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        Importer logo
                      </button>
                      {form.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, logoUrl: '' })}
                          className="text-xs text-ink-muted hover:underline"
                        >
                          Défaut
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-muted p-3">
                <img
                  src={effectiveStamp}
                  alt="Stamp"
                  className="h-16 w-32 rounded-lg object-contain p-1 shadow-sm"
                  style={{ backgroundColor: '#FFFFFF' }}
                />
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-900">Cachet &amp; Signature</p>
                  <p className="text-[11px] text-slate-500">PNG transparent recommandé</p>
                  {perms.canEditClinicBranding && (
                    <div className="mt-1.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => stampInputRef.current?.click()}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        Importer cachet
                      </button>
                      {form.stampUrl && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, stampUrl: '' })}
                          className="text-xs text-slate-500 hover:underline"
                        >
                          Défaut
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Mini Live Prescription Header Preview */}
            <div className="card p-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Aperçu en-tête officiel
              </p>
              <div
                className="flex items-start justify-between gap-3 rounded-lg border border-[#CBD5E1] p-3.5 shadow-paper"
                style={{ backgroundColor: '#FFFFFF', color: '#0F172A', borderTop: '3px solid #0F766E' }}
              >
                <div className="flex items-center gap-2.5">
                  <img src={effectiveLogo} alt="" className="h-10 w-10 rounded object-contain" />
                  <div>
                    <p className="font-serif text-xs font-bold" style={{ color: '#0F172A' }}>
                      {form.doctorName}
                    </p>
                    <p className="text-[10px] font-semibold uppercase" style={{ color: '#0F766E' }}>
                      {form.specialty}
                    </p>
                    <p className="text-[9.5px]" style={{ color: '#64748B' }}>
                      {form.orderNumber}
                    </p>
                  </div>
                </div>
                <div className="text-end text-[9.5px]" style={{ color: '#64748B' }}>
                  <p className="font-medium" style={{ color: '#0F172A' }}>
                    {form.city}
                  </p>
                  <p dir="ltr" className="inline-block tabular-nums">
                    {form.phone}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: JSON Backup & Storage */}
      {tab === 'backup' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card space-y-4 p-5">
            <div className="flex items-center gap-2.5">
              <Database className="h-5 w-5 text-clinical-700" />
              <h2 className="text-base font-bold text-slate-900">Sauvegarde &amp; Restauration JSON</h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Toutes vos données fonctionnent 100% hors-ligne dans votre navigateur via une couche de
              service abstraite (<code>src/services/db.ts</code>), prête à être migrée vers Supabase
              sans modifier l&apos;interface. Exportez régulièrement un fichier <code>.json</code> pour
              archiver vos dossiers en toute sécurité.
            </p>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportFile(file);
                e.target.value = '';
              }}
            />

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                id="btn-export-json"
                onClick={handleExportJson}
                className="btn-primary"
              >
                <Download className="h-4 w-4" /> {t.common.exportJson}
              </button>
              <button
                type="button"
                id="btn-import-json"
                onClick={() => importInputRef.current?.click()}
                className="btn-secondary"
              >
                <Upload className="h-4 w-4" /> {t.common.importJson}
              </button>
            </div>
          </div>

          <div className="card space-y-4 p-5">
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-5 w-5 text-slate-600" />
              <h2 className="text-base font-bold text-slate-900">{t.settings.localStorageUsage}</h2>
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-700">
                <span>{formatBytes(storageBytes)} utilisés</span>
                <span>Quota indicatif : 5.0 MB ({storagePct}%)</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    storagePct > 80 ? 'bg-red-500' : storagePct > 55 ? 'bg-amber-500' : 'bg-clinical-600'
                  }`}
                  style={{ width: `${Math.max(2, storagePct)}%` }}
                />
              </div>
            </div>

            <div className="glass-rail grid grid-cols-3 divide-x divide-line rtl:divide-x-reverse">
              <div className="glass-rail-cell px-4 py-4">
                <div className="flex w-full items-center justify-between">
                  <span className="type-eyebrow text-ink-muted">Patients</span>
                </div>
                <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
                  {db.patients.filter((p) => !p.deletedAt).length}
                </p>
              </div>
              <div className="glass-rail-cell px-4 py-4">
                <div className="flex w-full items-center justify-between">
                  <span className="type-eyebrow text-ink-muted">Documents</span>
                </div>
                <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
                  {db.documents.filter((d) => !d.deletedAt).length}
                </p>
              </div>
              <div className="glass-rail-cell px-4 py-4">
                <div className="flex w-full items-center justify-between">
                  <span className="type-eyebrow text-ink-muted">Modèles</span>
                </div>
                <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
                  {db.prescriptionTemplates.length}
                </p>
              </div>
            </div>

            {perms.canEditClinicBranding && (
              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Réinitialiser la base locale avec les données de démonstration initiales ?'
                      )
                    ) {
                      onResetDemo();
                    }
                  }}
                  className="btn-danger text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {t.settings.resetDemo}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Audit Log */}
      {tab === 'audit' && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-bold text-slate-900">
              Traçabilité complète ({filteredLogs.length})
            </h2>
            <input
              type="text"
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              placeholder="Filtrer utilisateur ou action…"
              className="input-field max-w-xs"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 text-start">Horodatage</th>
                  <th className="px-4 py-2.5 text-start">Utilisateur</th>
                  <th className="px-4 py-2.5 text-start">Action</th>
                  <th className="px-5 py-2.5 text-start">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-500">
                      {formatDisplayDate(log.timestamp, lang)} • {log.timestamp.slice(11, 16)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-bold text-slate-900">{log.userName}</p>
                      <span className="text-[11px] text-slate-500">{log.userRole}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge bg-slate-100 uppercase text-slate-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-700">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: 30-Day Trash Bin */}
      {tab === 'trash' && (
        <div className="space-y-4">
          {trashedPatients.length === 0 && trashedDocs.length === 0 ? (
            <div className="card py-14 text-center text-sm text-slate-400">
              La corbeille (rétention 30 jours) est vide.
            </div>
          ) : (
            <>
              {trashedPatients.length > 0 && (
                <div className="card divide-y divide-slate-100">
                  <div className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Dossiers patients ({trashedPatients.length})
                  </div>
                  {trashedPatients.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{p.fullName}</p>
                        <p className="text-xs text-slate-500">
                          Suppression définitive automatique dans {daysRemainingInTrash(p.deletedAt)} jour(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onRestorePatient(p.id)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> {t.common.restore}
                        </button>
                        {perms.canPermanentDelete && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Supprimer définitivement ${p.fullName} ?`)) {
                                onPermanentDeletePatient(p.id);
                              }
                            }}
                            className="btn-danger px-3 py-1.5 text-xs"
                          >
                            Supprimer
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {trashedDocs.length > 0 && (
                <div className="card divide-y divide-slate-100">
                  <div className="px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Documents ({trashedDocs.length})
                  </div>
                  {trashedDocs.map((d) => (
                    <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{d.title}</p>
                        <p className="text-xs text-slate-500">
                          {t.docTypes[d.type]} • expire dans {daysRemainingInTrash(d.deletedAt)} jour(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onRestoreDocument(d.id)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> {t.common.restore}
                        </button>
                        {perms.canPermanentDelete && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Supprimer définitivement « ${d.title} » ?`)) {
                                onPermanentDeleteDocument(d.id);
                              }
                            }}
                            className="btn-danger px-3 py-1.5 text-xs"
                          >
                            Supprimer
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
