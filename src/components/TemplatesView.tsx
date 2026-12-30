import { useState } from 'react';
import {
  ArrowUpRight,
  Edit3,
  FilePlus2,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  MedArchiveDatabase,
  MedicationItem,
  PrescriptionTemplate,
  UserRole,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { DRUG_FORMS } from '../data/medications';
import { dbService } from '../services/db';
import { createId } from '../utils/helpers';

interface TemplatesViewProps {
  db: MedArchiveDatabase;
  role: UserRole;
  t: TranslationStrings;
  onUseTemplate: (tpl: PrescriptionTemplate) => void;
  onSaveTemplate: (tpl: PrescriptionTemplate, isNew: boolean) => void;
  onDeleteTemplate: (templateId: string) => void;
}

export function TemplatesView({
  db,
  role,
  t,
  onUseTemplate,
  onSaveTemplate,
  onDeleteTemplate,
}: TemplatesViewProps) {
  const perms = dbService.permissions(role);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PrescriptionTemplate | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Médecine Générale');
  const [description, setDescription] = useState('');
  const [defaultNotes, setDefaultNotes] = useState('');
  const [defaultFollowUpDays, setDefaultFollowUpDays] = useState('7');
  const [tagsText, setTagsText] = useState('');
  const [meds, setMeds] = useState<MedicationItem[]>([]);

  const openNew = () => {
    setEditing(null);
    setName('');
    setCategory('Médecine Générale');
    setDescription('');
    setDefaultNotes('');
    setDefaultFollowUpDays('7');
    setTagsText('');
    setMeds([
      {
        id: createId('tm'),
        name: '',
        dosage: '',
        form: 'Comprimé',
        posology: '',
        duration: '7 jours',
      },
    ]);
    setModalOpen(true);
  };

  const openEdit = (tpl: PrescriptionTemplate) => {
    setEditing(tpl);
    setName(tpl.name);
    setCategory(tpl.category);
    setDescription(tpl.description);
    setDefaultNotes(tpl.defaultNotes);
    setDefaultFollowUpDays(String(tpl.defaultFollowUpDays ?? ''));
    setTagsText(tpl.tags.join(', '));
    setMeds(tpl.medications.map((m) => ({ ...m })));
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMeds = meds.filter((m) => m.name.trim());
    if (!name.trim() || cleanMeds.length === 0) return;
    onSaveTemplate(
      {
        id: editing?.id ?? createId('tpl'),
        name: name.trim(),
        category: category.trim() || 'Général',
        description: description.trim(),
        medications: cleanMeds,
        defaultNotes: defaultNotes.trim(),
        defaultFollowUpDays: defaultFollowUpDays ? Number(defaultFollowUpDays) : undefined,
        tags: tagsText
          .split(',')
          .map((x) => x.trim().toLowerCase())
          .filter(Boolean),
        createdAt: editing?.createdAt ?? new Date().toISOString(),
      },
      !editing
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="type-h1 text-ink">{t.nav.templates}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Protocoles thérapeutiques prêts à insérer en 1 clic dans vos ordonnances.
          </p>
        </div>

        {perms.canEditTemplates ? (
          <button type="button" onClick={openNew} className="btn-primary">
            <Plus className="h-4 w-4" /> Nouveau modèle
          </button>
        ) : (
          <span className="badge bg-slate-100 px-3 py-1.5 text-slate-600">
            <Lock className="h-3.5 w-3.5" /> {t.common.restrictedTooltip}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {db.prescriptionTemplates.map((tpl) => (
          <article key={tpl.id} className="card flex flex-col p-5 transition-shadow hover:shadow-elevated">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="type-eyebrow text-ink-muted">{tpl.category}</p>
                <h2 className="mt-2 text-base font-semibold tracking-[-0.01em] text-ink">{tpl.name}</h2>
                {tpl.description && (
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{tpl.description}</p>
                )}
              </div>
              <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />
            </div>

            <ul className="mt-4 flex-1 space-y-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              {tpl.medications.map((m, idx) => (
                <li key={m.id}>
                  <strong className="text-slate-900">
                    {idx + 1}. {m.name} {m.dosage}
                  </strong>{' '}
                  <span className="text-slate-500">({m.form})</span>
                  <p className="ps-3 text-slate-600">
                    {m.posology} — {m.duration}
                  </p>
                </li>
              ))}
            </ul>

            {tpl.defaultNotes && (
              <p className="mt-3 text-xs italic text-slate-500">{tpl.defaultNotes}</p>
            )}

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-1">
                {perms.canEditTemplates && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEdit(tpl)}
                      className="btn-ghost p-1.5 text-slate-500"
                      title="Modifier"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Supprimer le modèle « ${tpl.name} » ?`)) {
                          onDeleteTemplate(tpl.id);
                        }
                      }}
                      className="btn-ghost p-1.5 text-slate-400 hover:text-red-600"
                      title="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => onUseTemplate(tpl)}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <FilePlus2 className="h-3.5 w-3.5" /> Utiliser ce modèle
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Create / Edit Template Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-modal animate-slide-up"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? 'Modifier le modèle' : 'Nouveau modèle d’ordonnance'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label-text">Nom du protocole *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex. Gastro-entérite aiguë"
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="label-text">Catégorie</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text">Description</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="label-text mb-0">Médicaments</label>
                  <button
                    type="button"
                    onClick={() =>
                      setMeds((prev) => [
                        ...prev,
                        {
                          id: createId('tm'),
                          name: '',
                          dosage: '',
                          form: 'Comprimé',
                          posology: '',
                          duration: '7 jours',
                        },
                      ])
                    }
                    className="text-xs font-bold text-clinical-700 hover:underline"
                  >
                    + Ajouter ligne
                  </button>
                </div>
                {meds.map((m, idx) => (
                  <div key={m.id} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="grid grid-cols-12 gap-2">
                      <input
                        className="input-field col-span-5"
                        placeholder="Nom médicament"
                        value={m.name}
                        onChange={(e) =>
                          setMeds((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                          )
                        }
                        required
                      />
                      <input
                        className="input-field col-span-3"
                        placeholder="Dosage"
                        value={m.dosage}
                        onChange={(e) =>
                          setMeds((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, dosage: e.target.value } : x))
                          )
                        }
                      />
                      <select
                        className="input-field col-span-3"
                        value={m.form}
                        onChange={(e) =>
                          setMeds((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, form: e.target.value } : x))
                          )
                        }
                      >
                        {DRUG_FORMS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setMeds((prev) =>
                            prev.length === 1 ? prev : prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="col-span-1 flex items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-12 gap-2">
                      <input
                        className="input-field col-span-8"
                        placeholder="Posologie"
                        value={m.posology}
                        onChange={(e) =>
                          setMeds((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, posology: e.target.value } : x))
                          )
                        }
                      />
                      <input
                        className="input-field col-span-4"
                        placeholder="Durée"
                        value={m.duration}
                        onChange={(e) =>
                          setMeds((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, duration: e.target.value } : x))
                          )
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="label-text">Conseils par défaut</label>
                  <input
                    type="text"
                    value={defaultNotes}
                    onChange={(e) => setDefaultNotes(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Contrôle (jours)</label>
                  <input
                    type="number"
                    min="0"
                    value={defaultFollowUpDays}
                    onChange={(e) => setDefaultFollowUpDays(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="label-text">Tags</label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="angine, adulte, infectio"
                    className="input-field"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Annuler
              </button>
              <button type="submit" className="btn-primary">
                Enregistrer le modèle
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
