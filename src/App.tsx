import { useCallback, useEffect, useState } from 'react';
import type {
  AppointmentEntry,
  ClinicalDocument,
  ClinicProfile,
  Language,
  MedArchiveDatabase,
  NavSection,
  Patient,
  PrescriptionTemplate,
  UserAccount,
  WaitingStatus,
} from './types';
import { TRANSLATIONS } from './i18n/translations';
import { dbService } from './services/db';
import { createId, todayIsoDate } from './utils/helpers';
import { LayoutShell } from './components/LayoutShell';
import { DashboardView } from './components/DashboardView';
import { WaitingRoomView } from './components/WaitingRoomView';
import { PatientsView } from './components/PatientsView';
import { PatientDetailView } from './components/PatientDetailView';
import { GlobalArchiveView } from './components/GlobalArchiveView';
import { TemplatesView } from './components/TemplatesView';
import { BillingView } from './components/BillingView';
import { SettingsView } from './components/SettingsView';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { PatientFormModal } from './components/PatientFormModal';
import { PrescriptionBuilderModal } from './components/PrescriptionBuilderModal';
import { ScanImportModal } from './components/ScanImportModal';
import { OcrReviewModal } from './components/OcrReviewModal';
import { MedicalDocsModal } from './components/MedicalDocsModal';
import { DocumentViewerModal } from './components/DocumentViewerModal';
import { ToastContainer, type ToastMessage } from './components/Toast';

export function App() {
  const [db, setDb] = useState<MedArchiveDatabase>(() => dbService.load());
  const [lang, setLang] = useState<Language>('fr');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('medarchive_theme_v2') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [currentUserId, setCurrentUserId] = useState<string>(
    () => db.users[0]?.id ?? 'user-doc-1'
  );
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [patientReturnNav, setPatientReturnNav] = useState<NavSection>('patients');

  // Modals state
  const [searchOpen, setSearchOpen] = useState(false);
  const [patientModal, setPatientModal] = useState<{ open: boolean; patient: Patient | null }>({
    open: false,
    patient: null,
  });
  const [rxModal, setRxModal] = useState<{
    open: boolean;
    patientId?: string;
    renewFrom?: ClinicalDocument | null;
    applyTemplate?: PrescriptionTemplate | null;
  }>({ open: false });
  const [scanModal, setScanModal] = useState<{
    open: boolean;
    mode: 'scan' | 'camera' | 'qr';
    patientId?: string;
  }>({ open: false, mode: 'scan' });
  const [ocrModalDoc, setOcrModalDoc] = useState<ClinicalDocument | null>(null);
  const [medDocsModal, setMedDocsModal] = useState<{ open: boolean; patientId?: string }>({
    open: false,
  });
  const [viewerDoc, setViewerDoc] = useState<ClinicalDocument | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const t = TRANSLATIONS[lang];
  const currentUser =
    db.users.find((u) => u.id === currentUserId) ?? db.users[0];

  const notify = useCallback((tone: ToastMessage['tone'], text: string) => {
    setToasts((prev) => [...prev, { id: createId('toast'), tone, text }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Sync HTML lang + RTL dir for Arabic support
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Sync dark/light class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('medarchive_theme_v2', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Global Cmd/Ctrl + K search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const waitingCount = db.appointments.filter((a) => a.status !== 'done').length;
  const selectedPatient = selectedPatientId
    ? db.patients.find((p) => p.id === selectedPatientId && !p.deletedAt) ?? null
    : null;

  // Navigation helpers
  const openPatient = (patient: Patient, fromNav?: NavSection) => {
    const source = fromNav ?? (activeNav !== 'patient-detail' ? activeNav : patientReturnNav);
    setPatientReturnNav(source);
    setSelectedPatientId(patient.id);
    setActiveNav('patient-detail');
  };

  const patientBackLabel =
    patientReturnNav === 'waiting-room'
      ? lang === 'ar'
        ? 'العودة إلى قاعة الانتظار والاستشارات'
        : lang === 'en'
          ? 'Back to Waiting Room & Consultations'
          : "Retour à la salle d'attente & consultations"
      : patientReturnNav === 'dashboard'
        ? lang === 'ar'
          ? 'العودة إلى لوحة القيادة'
          : lang === 'en'
            ? 'Back to Dashboard'
            : 'Retour au tableau de bord'
        : patientReturnNav === 'archive'
          ? lang === 'ar'
            ? 'العودة إلى الأرشيف الشامل'
            : lang === 'en'
              ? 'Back to Global Archive'
              : "Retour à l'archive globale"
          : t.common.backToPatients;

  // State mutation handlers routed cleanly through dbService
  const handleSwitchUser = (user: UserAccount) => {
    setCurrentUserId(user.id);
    const next: MedArchiveDatabase = {
      ...db,
      auditLogs: dbService.appendAudit(
        db,
        user,
        'switch_role',
        'session',
        user.id,
        `Session basculée sur ${user.name} (${user.role})`
      ),
    };
    dbService.save(next);
    setDb(next);
    notify('info', `Profil actif : ${user.name}`);
  };

  const handleSavePatient = (patient: Patient, isNew: boolean) => {
    const next = dbService.upsertPatient(db, patient, currentUser, isNew);
    setDb(next);
    notify('success', isNew ? `Patient « ${patient.fullName} » créé.` : 'Fiche patient mise à jour.');
    if (isNew) {
      if (activeNav !== 'patient-detail') setPatientReturnNav(activeNav);
      setSelectedPatientId(patient.id);
      setActiveNav('patient-detail');
    }
  };

  const handleDeletePatient = (patientId: string) => {
    const next = dbService.softDeletePatient(db, patientId, currentUser);
    setDb(next);
    setSelectedPatientId(null);
    setActiveNav('patients');
    notify('info', 'Dossier déplacé dans la corbeille (récupérable 30 jours).');
  };

  const handleSavePrescription = (doc: ClinicalDocument, signNow: boolean) => {
    const next = dbService.upsertDocument(db, doc, currentUser, true, {
      action: signNow ? 'sign' : 'create',
      summary: signNow
        ? `Ordonnance signée : ${doc.title}`
        : `Brouillon d’ordonnance créé par ${currentUser.name}`,
    });
    setDb(next);
    notify(
      'success',
      signNow ? 'Ordonnance signée et archivée au dossier.' : 'Brouillon enregistré (signature médecin requise).'
    );
    if (activeNav !== 'patient-detail') setPatientReturnNav(activeNav);
    setSelectedPatientId(doc.patientId);
    setActiveNav('patient-detail');
  };

  const handleSaveScanDoc = (doc: ClinicalDocument, openOcrAfter: boolean) => {
    const next = dbService.upsertDocument(db, doc, currentUser, true);
    setDb(next);
    notify('success', `Document « ${doc.title} » archivé.`);
    if (openOcrAfter) {
      setOcrModalDoc(doc);
    } else {
      if (activeNav !== 'patient-detail') setPatientReturnNav(activeNav);
      setSelectedPatientId(doc.patientId);
      setActiveNav('patient-detail');
    }
  };

  const handleSaveOcrText = (docId: string, ocrText: string, ocrLang: string) => {
    const target = db.documents.find((d) => d.id === docId);
    if (!target) return;
    const updated: ClinicalDocument = { ...target, ocrText, ocrLang };
    const next = dbService.upsertDocument(db, updated, currentUser, false, {
      action: 'ocr',
      summary: `Texte OCR indexé sur « ${target.title} »`,
    });
    setDb(next);
    notify('success', 'Texte OCR sauvegardé et indexé pour Ctrl+K.');
  };

  const handleConvertOcrToDraftRx = (doc: ClinicalDocument, extractedText: string) => {
    const lines = extractedText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 4 && /^(\d+[.)]|-|\•)/.test(l));
    const parsedMeds =
      lines.length > 0
        ? lines.slice(0, 8).map((line) => ({
            id: createId('med'),
            name: line.replace(/^(\d+[.)]|-|\•)\s*/, '').slice(0, 60),
            dosage: '',
            form: 'Comprimé',
            posology: 'À vérifier selon le scan original',
            duration: '',
          }))
        : [];
    const pseudoRenew: ClinicalDocument = {
      ...doc,
      type: 'ordonnance',
      title: `Copie OCR — ${doc.title}`,
      medications: parsedMeds,
      date: todayIsoDate(),
    };
    setOcrModalDoc(null);
    setRxModal({ open: true, patientId: doc.patientId, renewFrom: pseudoRenew });
  };

  const handleSaveMedDoc = (doc: ClinicalDocument) => {
    const next = dbService.upsertDocument(db, doc, currentUser, true);
    setDb(next);
    notify('success', `Document « ${doc.title} » enregistré.`);
    if (activeNav !== 'patient-detail') setPatientReturnNav(activeNav);
    setSelectedPatientId(doc.patientId);
    setActiveNav('patient-detail');
  };

  const handleDeleteDocument = (docId: string) => {
    const next = dbService.softDeleteDocument(db, docId, currentUser);
    setDb(next);
    notify('info', 'Document déplacé dans la corbeille (30 jours).');
  };

  const handleAddAppointment = (apt: AppointmentEntry) => {
    setDb(dbService.addAppointment(db, apt, currentUser));
    notify('success', 'Patient ajouté en salle d’attente.');
  };

  const handleUpdateAptStatus = (aptId: string, status: WaitingStatus) => {
    const target = db.appointments.find((a) => a.id === aptId);
    const patientName = db.patients.find((p) => p.id === target?.patientId)?.fullName ?? 'Patient';
    const result = dbService.updateAppointmentStatus(db, aptId, status, currentUser);
    if (result.blockedByAppointment) {
      const occupantName =
        db.patients.find((p) => p.id === result.blockedByAppointment?.patientId)?.fullName ??
        'un autre patient';
      notify(
        'warning',
        lang === 'ar'
          ? `غير ممكن: ${occupantName} قيد الفحص حالياً. أنهِ الفحص أو أعده للانتظار أولاً.`
          : lang === 'en'
            ? `Cannot start: ${occupantName} is already in consultation. Complete or return them to waiting first.`
            : `Impossible : ${occupantName} est déjà en consultation. Terminez ou remettez ce patient en attente d’abord.`
      );
      return;
    }
    setDb(result.db);
    if (status === 'done') {
      notify(
        'success',
        result.newlyArchived
          ? `Consultation de ${patientName} terminée et archivée automatiquement.`
          : `Consultation de ${patientName} déplacée dans Terminé (archive mise à jour).`
      );
    } else if (status === 'in_consultation') {
      notify('info', `${patientName} est maintenant en consultation.`);
    } else {
      notify('info', `${patientName} remis en salle d’attente.`);
    }
  };

  const handleUpdateAptBilling = (
    aptId: string,
    patch: Partial<Pick<AppointmentEntry, 'fee' | 'paymentMethod' | 'paymentStatus'>>
  ) => {
    setDb(dbService.updateAppointmentBilling(db, aptId, patch, currentUser));
  };

  const handleRemoveApt = (aptId: string) => {
    setDb(dbService.removeAppointment(db, aptId, currentUser));
  };

  const handleScheduleFollowUp = (
    aptId: string,
    payload: { date: string; time?: string; reason: string; notes?: string }
  ) => {
    const target = db.appointments.find((a) => a.id === aptId);
    const patientName = db.patients.find((p) => p.id === target?.patientId)?.fullName ?? 'Patient';
    const result = dbService.scheduleFollowUp(db, aptId, payload, currentUser);
    setDb(result.db);
    notify(
      'success',
      lang === 'ar'
        ? `تم تحديد موعد لـ ${patientName} يوم ${payload.date}${payload.time ? ` على الساعة ${payload.time}` : ''}.`
        : lang === 'en'
          ? `Follow-up scheduled for ${patientName} on ${payload.date}${payload.time ? ` at ${payload.time}` : ''}.`
          : `Rendez-vous planifié pour ${patientName} le ${payload.date}${payload.time ? ` à ${payload.time}` : ''}.`
    );
  };

  const handleSaveTemplate = (tpl: PrescriptionTemplate, isNew: boolean) => {
    setDb(dbService.upsertTemplate(db, tpl, currentUser, isNew));
    notify('success', `Modèle « ${tpl.name} » enregistré.`);
  };

  const handleDeleteTemplate = (templateId: string) => {
    setDb(dbService.deleteTemplate(db, templateId, currentUser));
    notify('info', 'Modèle supprimé.');
  };

  const handleUpdateClinic = (patch: Partial<ClinicProfile>) => {
    setDb(dbService.updateClinic(db, patch, currentUser));
  };

  const handleImportDatabase = (nextDb: MedArchiveDatabase) => {
    const audited: MedArchiveDatabase = {
      ...nextDb,
      auditLogs: dbService.appendAudit(
        nextDb,
        currentUser,
        'import',
        'database',
        'backup',
        `Restauration JSON (${nextDb.patients.length} patients, ${nextDb.documents.length} documents)`
      ),
    };
    dbService.save(audited);
    setDb(audited);
    notify('success', 'Base de données restaurée avec succès.');
  };

  const handleResetDemo = () => {
    const fresh = dbService.resetToSeed();
    setDb(fresh);
    setSelectedPatientId(null);
    setActiveNav('dashboard');
    notify('info', 'Données de démonstration réinitialisées.');
  };

  return (
    <LayoutShell
      clinic={db.clinic}
      currentUser={currentUser}
      users={db.users}
      activeNav={activeNav}
      waitingCount={waitingCount}
      lang={lang}
      theme={theme}
      t={t}
      onNavigate={(nav) => setActiveNav(nav)}
      onChangeLang={setLang}
      onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      onSwitchUser={handleSwitchUser}
    >
      {activeNav === 'dashboard' && (
        <DashboardView
          db={db}
          lang={lang}
          theme={theme}
          t={t}
          onNavigate={setActiveNav}
          onSelectPatient={openPatient}
          onOpenDoc={(doc) => setViewerDoc(doc)}
          onOpenSearch={() => setSearchOpen(true)}
          onNewPatient={() => setPatientModal({ open: true, patient: null })}
          onUpdateAptStatus={handleUpdateAptStatus}
        />
      )}

      {activeNav === 'waiting-room' && (
        <WaitingRoomView
          db={db}
          lang={lang}
          t={t}
          onAddAppointment={handleAddAppointment}
          onUpdateStatus={handleUpdateAptStatus}
          onUpdateBilling={handleUpdateAptBilling}
          onRemoveAppointment={handleRemoveApt}
          onScheduleFollowUp={handleScheduleFollowUp}
          onSelectPatient={openPatient}
          onNewPrescription={(pid) => setRxModal({ open: true, patientId: pid })}
          onOpenArchivedDoc={(docId) => {
            const doc = db.documents.find((d) => d.id === docId && !d.deletedAt);
            if (doc) {
              setViewerDoc(doc);
            } else {
              notify('warning', 'Document archivé introuvable ou dans la corbeille.');
            }
          }}
        />
      )}

      {activeNav === 'patients' && (
        <PatientsView
          db={db}
          lang={lang}
          t={t}
          onSelectPatient={openPatient}
          onNewPatient={() => setPatientModal({ open: true, patient: null })}
          onNewPrescription={(pid) => setRxModal({ open: true, patientId: pid })}
        />
      )}

      {activeNav === 'patient-detail' && selectedPatient && (
        <PatientDetailView
          patient={selectedPatient}
          db={db}
          role={currentUser.role}
          lang={lang}
          t={t}
          backLabel={patientBackLabel}
          onBack={() => setActiveNav(patientReturnNav)}
          onEditPatient={(pt) => setPatientModal({ open: true, patient: pt })}
          onDeletePatient={handleDeletePatient}
          onWritePrescription={(pid) => setRxModal({ open: true, patientId: pid })}
          onImportScan={(pid) => setScanModal({ open: true, mode: 'scan', patientId: pid })}
          onPhoneCapture={(pid) => setScanModal({ open: true, mode: 'qr', patientId: pid })}
          onMedicalDoc={(pid) => setMedDocsModal({ open: true, patientId: pid })}
          onRenewDocument={(doc) => setRxModal({ open: true, patientId: doc.patientId, renewFrom: doc })}
          onOpenDocument={(doc) => setViewerDoc(doc)}
          onOpenOcr={(doc) => setOcrModalDoc(doc)}
          onDeleteDocument={handleDeleteDocument}
        />
      )}

      {activeNav === 'archive' && (
        <GlobalArchiveView
          db={db}
          role={currentUser.role}
          lang={lang}
          t={t}
          onOpenDocument={(doc) => setViewerDoc(doc)}
          onOpenOcr={(doc) => setOcrModalDoc(doc)}
          onRenewDocument={(doc) => setRxModal({ open: true, patientId: doc.patientId, renewFrom: doc })}
          onSelectPatient={openPatient}
          onDeleteDocument={handleDeleteDocument}
          onImportScan={() => setScanModal({ open: true, mode: 'scan' })}
        />
      )}

      {activeNav === 'templates' && (
        <TemplatesView
          db={db}
          role={currentUser.role}
          t={t}
          onUseTemplate={(tpl) =>
            setRxModal({
              open: true,
              patientId: selectedPatient?.id,
              applyTemplate: tpl,
            })
          }
          onSaveTemplate={handleSaveTemplate}
          onDeleteTemplate={handleDeleteTemplate}
        />
      )}

      {activeNav === 'billing' && (
        <BillingView
          db={db}
          currentUser={currentUser}
          lang={lang}
          t={t}
          onAddReceipt={(doc) => {
            setDb(dbService.upsertDocument(db, doc, currentUser, true));
            notify('success', 'Reçu émis et archivé.');
            setViewerDoc(doc);
          }}
          onOpenReceipt={(doc) => setViewerDoc(doc)}
          onNotify={notify}
        />
      )}

      {activeNav === 'settings' && (
        <SettingsView
          db={db}
          role={currentUser.role}
          lang={lang}
          t={t}
          onUpdateClinic={handleUpdateClinic}
          onImportDatabase={handleImportDatabase}
          onResetDemo={handleResetDemo}
          onRestorePatient={(pid) => {
            setDb(dbService.restorePatient(db, pid, currentUser));
            notify('success', 'Dossier patient restauré.');
          }}
          onPermanentDeletePatient={(pid) => {
            setDb(dbService.permanentDeletePatient(db, pid, currentUser));
            notify('info', 'Dossier supprimé définitivement.');
          }}
          onRestoreDocument={(did) => {
            setDb(dbService.restoreDocument(db, did, currentUser));
            notify('success', 'Document restauré.');
          }}
          onPermanentDeleteDocument={(did) => {
            setDb(dbService.permanentDeleteDocument(db, did, currentUser));
            notify('info', 'Document supprimé définitivement.');
          }}
          onExportAudit={() => {
            const next = {
              ...db,
              auditLogs: dbService.appendAudit(
                db,
                currentUser,
                'export',
                'database',
                'backup',
                'Sauvegarde JSON exportée'
              ),
            };
            dbService.save(next);
            setDb(next);
          }}
          onNotify={notify}
        />
      )}

      {/* Modals */}
      <GlobalSearchModal
        open={searchOpen}
        db={db}
        lang={lang}
        t={t}
        onClose={() => setSearchOpen(false)}
        onSelectPatient={openPatient}
        onSelectDocument={(doc) => setViewerDoc(doc)}
      />

      <PatientFormModal
        open={patientModal.open}
        initialPatient={patientModal.patient}
        t={t}
        onClose={() => setPatientModal({ open: false, patient: null })}
        onSave={handleSavePatient}
      />

      <PrescriptionBuilderModal
        open={rxModal.open}
        db={db}
        currentUser={currentUser}
        lang={lang}
        t={t}
        initialPatientId={rxModal.patientId}
        renewFrom={rxModal.renewFrom}
        applyTemplate={rxModal.applyTemplate}
        onClose={() => setRxModal({ open: false })}
        onSave={handleSavePrescription}
        onNotify={notify}
      />

      <ScanImportModal
        open={scanModal.open}
        initialMode={scanModal.mode}
        initialPatientId={scanModal.patientId}
        db={db}
        currentUser={currentUser}
        onClose={() => setScanModal({ open: false, mode: 'scan' })}
        onSaveDocument={handleSaveScanDoc}
        onNotify={notify}
      />

      <OcrReviewModal
        open={Boolean(ocrModalDoc)}
        document={ocrModalDoc}
        onClose={() => setOcrModalDoc(null)}
        onSaveOcrText={handleSaveOcrText}
        onConvertToDraftRx={handleConvertOcrToDraftRx}
      />

      <MedicalDocsModal
        open={medDocsModal.open}
        db={db}
        currentUser={currentUser}
        lang={lang}
        initialPatientId={medDocsModal.patientId}
        onClose={() => setMedDocsModal({ open: false })}
        onSave={handleSaveMedDoc}
        onNotify={notify}
      />

      <DocumentViewerModal
        open={Boolean(viewerDoc)}
        document={viewerDoc}
        db={db}
        role={currentUser.role}
        lang={lang}
        t={t}
        onClose={() => setViewerDoc(null)}
        onRenew={(doc) => setRxModal({ open: true, patientId: doc.patientId, renewFrom: doc })}
        onOpenOcr={(doc) => setOcrModalDoc(doc)}
        onDelete={handleDeleteDocument}
        onNotify={notify}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </LayoutShell>
  );
}

export default App;
