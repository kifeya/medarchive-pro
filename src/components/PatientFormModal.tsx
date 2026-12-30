import React, { useState } from 'react';
import { AlertTriangle, Plus, X } from 'lucide-react';
import type { Patient } from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { calculateAge, createId } from '../utils/helpers';

interface PatientFormModalProps {
  open: boolean;
  initialPatient?: Patient | null;
  t: TranslationStrings;
  onClose: () => void;
  onSave: (patient: Patient, isNew: boolean) => void;
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Inconnu'];

function TagEditor({
  label,
  values,
  placeholder,
  tone,
  onChange,
}: {
  label: string;
  values: string[];
  placeholder: string;
  tone: 'red' | 'amber' | 'teal' | 'slate';
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const val = draft.trim();
    if (!val || values.includes(val)) return;
    onChange([...values, val]);
    setDraft('');
  };

  const pillCls = {
    red: 'bg-red-50 text-red-800 border-red-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    teal: 'bg-clinical-50 text-clinical-800 border-clinical-200',
    slate: 'bg-slate-100 text-slate-800 border-slate-200',
  }[tone];

  return (
    <div>
      <label className="label-text">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="input-field"
        />
        <button type="button" onClick={add} className="btn-secondary shrink-0 px-3">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {values.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {values.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${pillCls}`}
            >
              {tone === 'red' && <AlertTriangle className="h-3 w-3" />}
              {tag}
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== tag))}
                className="rounded-full p-0.5 hover:bg-black/10"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function PatientFormModal({
  open,
  initialPatient,
  t,
  onClose,
  onSave,
}: PatientFormModalProps) {
  const isNew = !initialPatient;

  const [fullName, setFullName] = useState(initialPatient?.fullName ?? '');
  const [cin, setCin] = useState(initialPatient?.cin ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(initialPatient?.dateOfBirth ?? '1990-01-01');
  const [gender, setGender] = useState<'M' | 'F'>(initialPatient?.gender ?? 'M');
  const [phone, setPhone] = useState(initialPatient?.phone ?? '+216 ');
  const [email, setEmail] = useState(initialPatient?.email ?? '');
  const [address, setAddress] = useState(initialPatient?.address ?? '');
  const [bloodGroup, setBloodGroup] = useState(initialPatient?.bloodGroup ?? 'O+');
  const [insuranceNumber, setInsuranceNumber] = useState(initialPatient?.insuranceNumber ?? '');
  const [ecName, setEcName] = useState(initialPatient?.emergencyContact?.name ?? '');
  const [ecPhone, setEcPhone] = useState(initialPatient?.emergencyContact?.phone ?? '');
  const [ecRelation, setEcRelation] = useState(initialPatient?.emergencyContact?.relation ?? '');
  const [allergies, setAllergies] = useState<string[]>(initialPatient?.allergies ?? []);
  const [chronicConditions, setChronicConditions] = useState<string[]>(
    initialPatient?.chronicConditions ?? []
  );
  const [longTermMedications, setLongTermMedications] = useState<string[]>(
    initialPatient?.longTermMedications ?? []
  );
  const [surgicalHistory, setSurgicalHistory] = useState<string[]>(
    initialPatient?.surgicalHistory ?? []
  );

  // Sync when switching patients
  React.useEffect(() => {
    if (!open) return;
    setFullName(initialPatient?.fullName ?? '');
    setCin(initialPatient?.cin ?? '');
    setDateOfBirth(initialPatient?.dateOfBirth ?? '1990-01-01');
    setGender(initialPatient?.gender ?? 'M');
    setPhone(initialPatient?.phone ?? '+216 ');
    setEmail(initialPatient?.email ?? '');
    setAddress(initialPatient?.address ?? '');
    setBloodGroup(initialPatient?.bloodGroup ?? 'O+');
    setInsuranceNumber(initialPatient?.insuranceNumber ?? '');
    setEcName(initialPatient?.emergencyContact?.name ?? '');
    setEcPhone(initialPatient?.emergencyContact?.phone ?? '');
    setEcRelation(initialPatient?.emergencyContact?.relation ?? '');
    setAllergies(initialPatient?.allergies ?? []);
    setChronicConditions(initialPatient?.chronicConditions ?? []);
    setLongTermMedications(initialPatient?.longTermMedications ?? []);
    setSurgicalHistory(initialPatient?.surgicalHistory ?? []);
  }, [open, initialPatient]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const now = new Date().toISOString();
    onSave(
      {
        id: initialPatient?.id ?? createId('pat'),
        fullName: fullName.trim(),
        cin: cin.trim(),
        dateOfBirth,
        gender,
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        bloodGroup,
        insuranceNumber: insuranceNumber.trim(),
        emergencyContact: {
          name: ecName.trim(),
          phone: ecPhone.trim(),
          relation: ecRelation.trim(),
        },
        allergies,
        chronicConditions,
        longTermMedications,
        surgicalHistory,
        createdAt: initialPatient?.createdAt ?? now,
        updatedAt: now,
        deletedAt: initialPatient?.deletedAt ?? null,
      },
      isNew
    );
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-modal animate-slide-up"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            {isNew ? t.patient.addPatientTitle : t.patient.editPatientTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Identity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label-text" htmlFor="pt-fullname">
                Nom complet *
              </label>
              <input
                id="pt-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex. Amira Ben Salem"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text" htmlFor="pt-cin">
                CIN / ID National
              </label>
              <input
                id="pt-cin"
                type="text"
                value={cin}
                onChange={(e) => setCin(e.target.value)}
                placeholder="08XXXXXX"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="pt-dob">
                Date de naissance ({calculateAge(dateOfBirth, 'fr')})
              </label>
              <input
                id="pt-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text" htmlFor="pt-gender">
                Sexe
              </label>
              <select
                id="pt-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as 'M' | 'F')}
                className="input-field"
              >
                <option value="F">Femme</option>
                <option value="M">Homme</option>
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="pt-blood">
                Groupe sanguin
              </label>
              <select
                id="pt-blood"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="input-field"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text" htmlFor="pt-phone">
                Téléphone *
              </label>
              <input
                id="pt-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+216 XX XXX XXX"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text" htmlFor="pt-email">
                Email
              </label>
              <input
                id="pt-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@email.tn"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text" htmlFor="pt-cnam">
                CNAM / Mutuelle
              </label>
              <input
                id="pt-cnam"
                type="text"
                value={insuranceNumber}
                onChange={(e) => setInsuranceNumber(e.target.value)}
                placeholder="CNAM-XXXXXXX"
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="label-text" htmlFor="pt-address">
                Adresse
              </label>
              <input
                id="pt-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Rue, ville, code postal"
                className="input-field"
              />
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
              Contact d&apos;urgence
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={ecName}
                onChange={(e) => setEcName(e.target.value)}
                placeholder="Nom complet"
                className="input-field"
              />
              <input
                type="tel"
                value={ecPhone}
                onChange={(e) => setEcPhone(e.target.value)}
                placeholder="+216 XX XXX XXX"
                className="input-field"
              />
              <input
                type="text"
                value={ecRelation}
                onChange={(e) => setEcRelation(e.target.value)}
                placeholder="Lien (Époux, Parent…)"
                className="input-field"
              />
            </div>
          </div>

          {/* Medical Background */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TagEditor
              label={t.patient.allergies}
              values={allergies}
              placeholder="Ex. Pénicilline, Aspirine… (Entrée)"
              tone="red"
              onChange={setAllergies}
            />
            <TagEditor
              label={t.patient.chronicConditions}
              values={chronicConditions}
              placeholder="Ex. Diabète type 2, HTA…"
              tone="amber"
              onChange={setChronicConditions}
            />
            <TagEditor
              label={t.patient.longTermMeds}
              values={longTermMedications}
              placeholder="Ex. Metformine 850 mg…"
              tone="teal"
              onChange={setLongTermMedications}
            />
            <TagEditor
              label={t.patient.surgicalHistory}
              values={surgicalHistory}
              placeholder="Ex. Appendicectomie (2015)…"
              tone="slate"
              onChange={setSurgicalHistory}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button type="button" onClick={onClose} className="btn-secondary">
            {t.common.cancel}
          </button>
          <button type="submit" id="btn-save-patient" className="btn-primary">
            {t.common.save}
          </button>
        </div>
      </form>
    </div>
  );
}
