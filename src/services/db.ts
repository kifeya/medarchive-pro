import seedDatabase from '../data/database.json';
import type {
  AppointmentEntry,
  AuditAction,
  AuditLog,
  ClinicalDocument,
  ClinicProfile,
  MedArchiveDatabase,
  Patient,
  PrescriptionTemplate,
  UserAccount,
  UserRole,
  WaitingStatus,
} from '../types';
import { buildSampleScanDataUrl } from '../utils/defaults';
import { createId, normalizeText } from '../utils/helpers';

const STORAGE_KEY = 'medarchive_pro_db_v1';
const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Hydrates seeded sample scan images on initial load (keeps database.json readable and tiny).
 */
function hydrateSeedDatabase(): MedArchiveDatabase {
  const cloned: MedArchiveDatabase = JSON.parse(JSON.stringify(seedDatabase));
  cloned.documents = cloned.documents.map((doc) => {
    if (doc.fileDataUrl) return doc;
    if (doc.id === 'doc-2') return { ...doc, fileDataUrl: buildSampleScanDataUrl('lab') };
    if (doc.id === 'doc-3') return { ...doc, fileDataUrl: buildSampleScanDataUrl('rx') };
    if (doc.id === 'doc-4') return { ...doc, fileDataUrl: buildSampleScanDataUrl('radio') };
    return doc;
  });
  return cloned;
}

/**
 * Auto-purges items that stayed in the Trash bin for more than 30 days.
 */
function purgeExpiredTrash(db: MedArchiveDatabase): MedArchiveDatabase {
  const now = Date.now();
  return {
    ...db,
    patients: db.patients.filter((p) => !p.deletedAt || now - new Date(p.deletedAt).getTime() < TRASH_RETENTION_MS),
    documents: db.documents.filter((d) => !d.deletedAt || now - new Date(d.deletedAt).getTime() < TRASH_RETENTION_MS),
  };
}

/**
 * Clean service layer isolating all persistence logic.
 * Designed so swapping localStorage -> Supabase requires editing ONLY this module.
 */
export const dbService = {
  load(): MedArchiveDatabase {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = hydrateSeedDatabase();
        this.save(initial);
        return initial;
      }
      const parsed = JSON.parse(raw) as MedArchiveDatabase;
      if (!parsed || !parsed.clinic || !Array.isArray(parsed.patients)) {
        const initial = hydrateSeedDatabase();
        this.save(initial);
        return initial;
      }
      return purgeExpiredTrash(parsed);
    } catch {
      const initial = hydrateSeedDatabase();
      return initial;
    }
  },

  save(db: MedArchiveDatabase): { ok: boolean; error?: string } {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'QuotaExceededError'
          ? 'Espace de stockage local saturé. Compressez ou exportez vos documents puis supprimez les anciens scans.'
          : 'Impossible d’enregistrer les données localement.';
      return { ok: false, error: message };
    }
  },

  resetToSeed(): MedArchiveDatabase {
    const fresh = hydrateSeedDatabase();
    this.save(fresh);
    return fresh;
  },

  getStorageUsageBytes(): number {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || '';
      return new Blob([raw]).size;
    } catch {
      return 0;
    }
  },

  validateBackup(rawJson: string): { valid: boolean; data?: MedArchiveDatabase; error?: string } {
    try {
      const parsed = JSON.parse(rawJson) as Partial<MedArchiveDatabase>;
      if (!parsed || typeof parsed !== 'object') {
        return { valid: false, error: 'Fichier JSON invalide.' };
      }
      if (!parsed.clinic || !Array.isArray(parsed.patients) || !Array.isArray(parsed.documents)) {
        return {
          valid: false,
          error: 'Structure MedArchive incompatible (clés clinic, patients ou documents manquantes).',
        };
      }
      return {
        valid: true,
        data: {
          version: parsed.version || '1.0.0',
          clinic: parsed.clinic,
          users: Array.isArray(parsed.users) && parsed.users.length ? parsed.users : hydrateSeedDatabase().users,
          patients: parsed.patients,
          documents: parsed.documents,
          prescriptionTemplates: Array.isArray(parsed.prescriptionTemplates)
            ? parsed.prescriptionTemplates
            : [],
          appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        },
      };
    } catch {
      return { valid: false, error: 'Impossible de lire le fichier JSON.' };
    }
  },

  appendAudit(
    db: MedArchiveDatabase,
    actor: UserAccount,
    action: AuditAction,
    entityType: AuditLog['entityType'],
    entityId: string,
    summary: string
  ): AuditLog[] {
    const entry: AuditLog = {
      id: createId('log'),
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action,
      entityType,
      entityId,
      summary,
      timestamp: new Date().toISOString(),
    };
    return [entry, ...db.auditLogs].slice(0, 300);
  },

  // Role permissions — single source of truth
  permissions(role: UserRole) {
    return {
      canWriteClinicalNotes: role === 'doctor',
      canSignPrescriptions: role === 'doctor',
      canEditTemplates: role === 'doctor',
      canDeleteRecords: role === 'doctor',
      canPermanentDelete: role === 'doctor',
      canEditClinicBranding: role === 'doctor',
      canManagePatients: true,
      canManageWaitingRoom: true,
      canUploadScans: true,
      canManageBilling: true,
      canExportBackup: true,
    };
  },

  updateClinic(
    db: MedArchiveDatabase,
    patch: Partial<ClinicProfile>,
    actor: UserAccount
  ): MedArchiveDatabase {
    const next: MedArchiveDatabase = {
      ...db,
      clinic: { ...db.clinic, ...patch, updatedAt: new Date().toISOString() },
      auditLogs: this.appendAudit(db, actor, 'update', 'clinic', db.clinic.id, 'Paramètres du cabinet mis à jour'),
    };
    this.save(next);
    return next;
  },

  upsertPatient(db: MedArchiveDatabase, patient: Patient, actor: UserAccount, isNew: boolean): MedArchiveDatabase {
    const now = new Date().toISOString();
    const record: Patient = { ...patient, updatedAt: now, createdAt: isNew ? now : patient.createdAt };
    const patients = isNew
      ? [record, ...db.patients]
      : db.patients.map((p) => (p.id === record.id ? record : p));
    const next: MedArchiveDatabase = {
      ...db,
      patients,
      auditLogs: this.appendAudit(
        db,
        actor,
        isNew ? 'create' : 'update',
        'patient',
        record.id,
        `${isNew ? 'Nouveau patient' : 'Fiche modifiée'} : ${record.fullName}`
      ),
    };
    this.save(next);
    return next;
  },

  softDeletePatient(db: MedArchiveDatabase, patientId: string, actor: UserAccount): MedArchiveDatabase {
    const target = db.patients.find((p) => p.id === patientId);
    if (!target) return db;
    const now = new Date().toISOString();
    const next: MedArchiveDatabase = {
      ...db,
      patients: db.patients.map((p) => (p.id === patientId ? { ...p, deletedAt: now } : p)),
      auditLogs: this.appendAudit(
        db,
        actor,
        'delete',
        'patient',
        patientId,
        `Dossier déplacé dans la corbeille (30j) : ${target.fullName}`
      ),
    };
    this.save(next);
    return next;
  },

  restorePatient(db: MedArchiveDatabase, patientId: string, actor: UserAccount): MedArchiveDatabase {
    const target = db.patients.find((p) => p.id === patientId);
    if (!target) return db;
    const next: MedArchiveDatabase = {
      ...db,
      patients: db.patients.map((p) => (p.id === patientId ? { ...p, deletedAt: null } : p)),
      auditLogs: this.appendAudit(db, actor, 'restore', 'patient', patientId, `Dossier restauré : ${target.fullName}`),
    };
    this.save(next);
    return next;
  },

  permanentDeletePatient(db: MedArchiveDatabase, patientId: string, actor: UserAccount): MedArchiveDatabase {
    const target = db.patients.find((p) => p.id === patientId);
    const next: MedArchiveDatabase = {
      ...db,
      patients: db.patients.filter((p) => p.id !== patientId),
      documents: db.documents.filter((d) => d.patientId !== patientId),
      appointments: db.appointments.filter((a) => a.patientId !== patientId),
      auditLogs: this.appendAudit(
        db,
        actor,
        'permanent_delete',
        'patient',
        patientId,
        `Suppression définitive du patient : ${target?.fullName ?? patientId}`
      ),
    };
    this.save(next);
    return next;
  },

  upsertDocument(
    db: MedArchiveDatabase,
    doc: ClinicalDocument,
    actor: UserAccount,
    isNew: boolean,
    auditOverride?: { action: AuditAction; summary: string }
  ): MedArchiveDatabase {
    const now = new Date().toISOString();
    const record: ClinicalDocument = { ...doc, updatedAt: now, createdAt: isNew ? now : doc.createdAt };
    const documents = isNew
      ? [record, ...db.documents]
      : db.documents.map((d) => (d.id === record.id ? record : d));
    const patientName = db.patients.find((p) => p.id === record.patientId)?.fullName ?? 'Patient';
    const next: MedArchiveDatabase = {
      ...db,
      documents,
      auditLogs: this.appendAudit(
        db,
        actor,
        auditOverride?.action ?? (isNew ? 'create' : 'update'),
        'document',
        record.id,
        auditOverride?.summary ?? `${record.title} (${patientName})`
      ),
    };
    this.save(next);
    return next;
  },

  softDeleteDocument(db: MedArchiveDatabase, docId: string, actor: UserAccount): MedArchiveDatabase {
    const target = db.documents.find((d) => d.id === docId);
    if (!target) return db;
    const now = new Date().toISOString();
    const next: MedArchiveDatabase = {
      ...db,
      documents: db.documents.map((d) => (d.id === docId ? { ...d, deletedAt: now } : d)),
      auditLogs: this.appendAudit(
        db,
        actor,
        'delete',
        'document',
        docId,
        `Document mis à la corbeille (30j) : ${target.title}`
      ),
    };
    this.save(next);
    return next;
  },

  restoreDocument(db: MedArchiveDatabase, docId: string, actor: UserAccount): MedArchiveDatabase {
    const target = db.documents.find((d) => d.id === docId);
    if (!target) return db;
    const next: MedArchiveDatabase = {
      ...db,
      documents: db.documents.map((d) => (d.id === docId ? { ...d, deletedAt: null } : d)),
      auditLogs: this.appendAudit(db, actor, 'restore', 'document', docId, `Document restauré : ${target.title}`),
    };
    this.save(next);
    return next;
  },

  permanentDeleteDocument(db: MedArchiveDatabase, docId: string, actor: UserAccount): MedArchiveDatabase {
    const target = db.documents.find((d) => d.id === docId);
    const next: MedArchiveDatabase = {
      ...db,
      documents: db.documents.filter((d) => d.id !== docId),
      auditLogs: this.appendAudit(
        db,
        actor,
        'permanent_delete',
        'document',
        docId,
        `Document supprimé définitivement : ${target?.title ?? docId}`
      ),
    };
    this.save(next);
    return next;
  },

  upsertTemplate(
    db: MedArchiveDatabase,
    tpl: PrescriptionTemplate,
    actor: UserAccount,
    isNew: boolean
  ): MedArchiveDatabase {
    const prescriptionTemplates = isNew
      ? [tpl, ...db.prescriptionTemplates]
      : db.prescriptionTemplates.map((t) => (t.id === tpl.id ? tpl : t));
    const next: MedArchiveDatabase = {
      ...db,
      prescriptionTemplates,
      auditLogs: this.appendAudit(
        db,
        actor,
        isNew ? 'create' : 'update',
        'template',
        tpl.id,
        `Modèle d’ordonnance : ${tpl.name}`
      ),
    };
    this.save(next);
    return next;
  },

  deleteTemplate(db: MedArchiveDatabase, templateId: string, actor: UserAccount): MedArchiveDatabase {
    const target = db.prescriptionTemplates.find((t) => t.id === templateId);
    const next: MedArchiveDatabase = {
      ...db,
      prescriptionTemplates: db.prescriptionTemplates.filter((t) => t.id !== templateId),
      auditLogs: this.appendAudit(
        db,
        actor,
        'delete',
        'template',
        templateId,
        `Modèle supprimé : ${target?.name ?? templateId}`
      ),
    };
    this.save(next);
    return next;
  },

  addAppointment(db: MedArchiveDatabase, apt: AppointmentEntry, actor: UserAccount): MedArchiveDatabase {
    const patientName = db.patients.find((p) => p.id === apt.patientId)?.fullName ?? 'Patient';
    const next: MedArchiveDatabase = {
      ...db,
      appointments: [apt, ...db.appointments],
      auditLogs: this.appendAudit(
        db,
        actor,
        'create',
        'appointment',
        apt.id,
        `Ajout en salle d’attente : ${patientName} (${apt.reason})`
      ),
    };
    this.save(next);
    return next;
  },

  updateAppointmentStatus(
    db: MedArchiveDatabase,
    aptId: string,
    status: WaitingStatus,
    actor: UserAccount
  ): MedArchiveDatabase {
    const now = new Date().toISOString();
    const target = db.appointments.find((a) => a.id === aptId);
    const patientName = db.patients.find((p) => p.id === target?.patientId)?.fullName ?? 'Patient';
    const next: MedArchiveDatabase = {
      ...db,
      appointments: db.appointments.map((a) => {
        if (a.id !== aptId) return a;
        return {
          ...a,
          status,
          startedAt: status === 'in_consultation' ? a.startedAt || now : a.startedAt,
          completedAt: status === 'done' ? now : a.completedAt,
        };
      }),
      auditLogs: this.appendAudit(
        db,
        actor,
        'update',
        'appointment',
        aptId,
        `Statut salle d’attente → ${status} (${patientName})`
      ),
    };
    this.save(next);
    return next;
  },

  updateAppointmentBilling(
    db: MedArchiveDatabase,
    aptId: string,
    patch: Partial<Pick<AppointmentEntry, 'fee' | 'paymentMethod' | 'paymentStatus'>>,
    actor: UserAccount
  ): MedArchiveDatabase {
    const next: MedArchiveDatabase = {
      ...db,
      appointments: db.appointments.map((a) => (a.id === aptId ? { ...a, ...patch } : a)),
      auditLogs: this.appendAudit(db, actor, 'update', 'appointment', aptId, 'Paiement mis à jour en salle d’attente'),
    };
    this.save(next);
    return next;
  },

  removeAppointment(db: MedArchiveDatabase, aptId: string, actor: UserAccount): MedArchiveDatabase {
    const next: MedArchiveDatabase = {
      ...db,
      appointments: db.appointments.filter((a) => a.id !== aptId),
      auditLogs: this.appendAudit(db, actor, 'delete', 'appointment', aptId, 'Entrée retirée de la salle d’attente'),
    };
    this.save(next);
    return next;
  },

  globalSearch(db: MedArchiveDatabase, rawQuery: string): {
    patients: Patient[];
    documents: { doc: ClinicalDocument; patient?: Patient; snippet: string; matchInOcr: boolean }[];
  } {
    const q = normalizeText(rawQuery);
    const activePatients = db.patients.filter((p) => !p.deletedAt);
    const activeDocs = db.documents.filter((d) => !d.deletedAt);

    if (!q) {
      return {
        patients: activePatients.slice(0, 5),
        documents: activeDocs.slice(0, 5).map((doc) => ({
          doc,
          patient: activePatients.find((p) => p.id === doc.patientId),
          snippet: doc.notes || doc.tags.join(', '),
          matchInOcr: false,
        })),
      };
    }

    const patients = activePatients.filter((p) => {
      const hay = normalizeText(
        [
          p.fullName,
          p.cin,
          p.phone,
          p.insuranceNumber,
          p.email,
          ...p.allergies,
          ...p.chronicConditions,
        ].join(' ')
      );
      return hay.includes(q);
    });

    const documents = activeDocs
      .map((doc) => {
        const patient = activePatients.find((p) => p.id === doc.patientId);
        const medsText = (doc.medications ?? [])
          .map((m) => `${m.name} ${m.dosage} ${m.posology}`)
          .join(' ');
        const metaHay = normalizeText(
          `${doc.title} ${doc.type} ${doc.notes ?? ''} ${doc.bodyText ?? ''} ${doc.clinicalNote ?? ''} ${medsText} ${doc.tags.join(' ')} ${patient?.fullName ?? ''}`
        );
        const ocrRaw = doc.ocrText ?? '';
        const ocrNorm = normalizeText(ocrRaw);

        const matchMeta = metaHay.includes(q);
        const matchOcr = ocrNorm.includes(q);

        if (!matchMeta && !matchOcr) return null;

        let snippet = doc.notes || medsText || doc.bodyText || '';
        if (matchOcr && ocrRaw) {
          const idx = ocrNorm.indexOf(q);
          const start = Math.max(0, idx - 32);
          const end = Math.min(ocrRaw.length, idx + q.length + 72);
          snippet = `${start > 0 ? '…' : ''}${ocrRaw.slice(start, end).replace(/\s+/g, ' ')}${end < ocrRaw.length ? '…' : ''}`;
        }
        return { doc, patient, snippet: snippet.slice(0, 140), matchInOcr: matchOcr };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { patients, documents };
  },
};
