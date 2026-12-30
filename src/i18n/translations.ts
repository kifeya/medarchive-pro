import type { DocumentType, Language } from '../types';

export interface TranslationStrings {
  appName: string;
  tagline: string;
  nav: {
    dashboard: string;
    waitingRoom: string;
    patients: string;
    archive: string;
    templates: string;
    billing: string;
    settings: string;
  };
  topbar: {
    searchPlaceholder: string;
    newPatient: string;
    newPrescription: string;
    switchUser: string;
    doctorRole: string;
    secretaryRole: string;
  };
  common: {
    save: string;
    cancel: string;
    close: string;
    delete: string;
    restore: string;
    edit: string;
    view: string;
    print: string;
    downloadPdf: string;
    exportCsv: string;
    exportJson: string;
    importJson: string;
    search: string;
    filterAll: string;
    actions: string;
    today: string;
    all: string;
    none: string;
    urgent: string;
    normal: string;
    draft: string;
    signed: string;
    restricted: string;
    restrictedTooltip: string;
    backToPatients: string;
    noResults: string;
    loading: string;
  };
  docTypes: Record<DocumentType, string>;
  paper: {
    prescriptionTitle: string;
    certificateTitle: string;
    referralTitle: string;
    labRequestTitle: string;
    receiptTitle: string;
    orderLabel: string;
    patientLabel: string;
    ageLabel: string;
    cinLabel: string;
    cnamLabel: string;
    phoneLabel: string;
    adviceLabel: string;
    followUpLabel: string;
    signatureLabel: string;
    unsignedWatermark: string;
    verifyQrLabel: string;
    cityDate: (city: string, date: string) => string;
    durationLabel: string;
  };
  dashboard: {
    greeting: string;
    subtitle: string;
    totalPatients: string;
    waitingNow: string;
    docsThisMonth: string;
    todayRevenue: string;
    monthlyRevenue: string;
    quickActions: string;
    upcomingFollowUps: string;
    recentDocuments: string;
    activeQueue: string;
    sendWhatsApp: string;
  };
  patient: {
    title: string;
    allergies: string;
    chronicConditions: string;
    longTermMeds: string;
    surgicalHistory: string;
    noAllergies: string;
    writePrescription: string;
    importScan: string;
    phoneCapture: string;
    medicalDocs: string;
    timelineTitle: string;
    renew: string;
    ocrExtract: string;
    addPatientTitle: string;
    editPatientTitle: string;
  };
  waiting: {
    title: string;
    subtitle: string;
    addToQueue: string;
    colWaiting: string;
    colConsultation: string;
    colDone: string;
    startConsult: string;
    finishConsult: string;
    openFile: string;
    waitTime: string;
    emptyCol: string;
  };
  settings: {
    title: string;
    tabBranding: string;
    tabBackup: string;
    tabAudit: string;
    tabTrash: string;
    localStorageUsage: string;
    resetDemo: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  fr: {
    appName: 'MedArchive Pro',
    tagline: 'Archive & Ordonnances',
    nav: {
      dashboard: 'Tableau de bord',
      waitingRoom: "Salle d'attente",
      patients: 'Patients',
      archive: 'Archive globale',
      templates: "Modèles d'ordonnances",
      billing: 'Finances',
      settings: 'Paramètres',
    },
    topbar: {
      searchPlaceholder: 'Rechercher (patient, CIN, OCR)…',
      newPatient: '+ Patient',
      newPrescription: '+ Ordonnance',
      switchUser: 'Changer de profil',
      doctorRole: 'Médecin / Admin',
      secretaryRole: 'Secrétaire',
    },
    common: {
      save: 'Enregistrer',
      cancel: 'Annuler',
      close: 'Fermer',
      delete: 'Supprimer',
      restore: 'Restaurer',
      edit: 'Modifier',
      view: 'Ouvrir',
      print: 'Imprimer',
      downloadPdf: 'Télécharger PDF',
      exportCsv: 'Exporter CSV',
      exportJson: 'Exporter sauvegarde (.json)',
      importJson: 'Importer / Restaurer (.json)',
      search: 'Rechercher…',
      filterAll: 'Tout',
      actions: 'Actions',
      today: "Aujourd'hui",
      all: 'Tous',
      none: 'Aucun',
      urgent: 'Urgent',
      normal: 'Normal',
      draft: 'Brouillon',
      signed: 'Signée',
      restricted: 'Accès médecin',
      restrictedTooltip: 'Réservé au profil Médecin / Admin',
      backToPatients: 'Retour aux patients',
      noResults: 'Aucun résultat trouvé.',
      loading: 'Chargement…',
    },
    docTypes: {
      ordonnance: 'Ordonnance',
      bilan: 'Bilan / Analyse',
      radiologie: 'Radiologie',
      certificat: 'Certificat médical',
      orientation: "Lettre d'orientation",
      recu: 'Reçu de paiement',
      note: 'Note clinique',
    },
    paper: {
      prescriptionTitle: 'ORDONNANCE MÉDICALE',
      certificateTitle: 'CERTIFICAT MÉDICAL',
      referralTitle: "LETTRE D'ORIENTATION MÉDICALE",
      labRequestTitle: 'DEMANDE DE BILAN & EXAMENS',
      receiptTitle: "REÇU D'HONORAIRES",
      orderLabel: "N° d'Ordre",
      patientLabel: 'Patient(e)',
      ageLabel: 'Âge',
      cinLabel: 'CIN',
      cnamLabel: 'CNAM / Mutuelle',
      phoneLabel: 'Tél',
      adviceLabel: 'Conseils & recommandations',
      followUpLabel: 'Prochain contrôle le',
      signatureLabel: 'Signature & Cachet',
      unsignedWatermark: 'PROJET NON SIGNÉ — VALIDATION MÉDECIN REQUISE',
      verifyQrLabel: 'Réf. vérifiable',
      cityDate: (city, date) => `${city}, le ${date}`,
      durationLabel: 'Durée',
    },
    dashboard: {
      greeting: 'Bonjour',
      subtitle: 'Vue clinique instantanée du cabinet',
      totalPatients: 'Patients enregistrés',
      waitingNow: 'En salle d’attente',
      docsThisMonth: 'Documents archivés',
      todayRevenue: 'Recettes du jour',
      monthlyRevenue: 'Recettes du mois',
      quickActions: 'Actions rapides',
      upcomingFollowUps: 'Rappels de contrôle à venir',
      recentDocuments: 'Derniers documents archivés',
      activeQueue: 'File d’attente en direct',
      sendWhatsApp: 'Rappel WhatsApp',
    },
    patient: {
      title: 'Dossier Patient',
      allergies: 'Allergies connues',
      chronicConditions: 'Antécédents chroniques',
      longTermMeds: 'Traitements de fond',
      surgicalHistory: 'Antécédents chirurgicaux',
      noAllergies: 'Aucune allergie signalée',
      writePrescription: 'Écrire',
      importScan: 'Importer scan',
      phoneCapture: 'Photo téléphone',
      medicalDocs: 'Documents médicaux',
      timelineTitle: 'Archive chronologique du dossier',
      renew: 'Renouveler',
      ocrExtract: 'OCR / Texte',
      addPatientTitle: 'Nouveau dossier patient',
      editPatientTitle: 'Modifier le dossier patient',
    },
    waiting: {
      title: "Salle d'attente & Consultations",
      subtitle: 'Flux patient en temps réel du cabinet',
      addToQueue: 'Inscrire un patient',
      colWaiting: 'En attente',
      colConsultation: 'En consultation',
      colDone: 'Terminé',
      startConsult: 'Appeler en consultation',
      finishConsult: 'Terminer',
      openFile: 'Ouvrir dossier',
      waitTime: 'Attente',
      emptyCol: 'Aucun patient dans cette colonne',
    },
    settings: {
      title: 'Paramètres du cabinet & Sécurité',
      tabBranding: 'Identité du cabinet',
      tabBackup: 'Sauvegarde JSON',
      tabAudit: "Journal d'audit",
      tabTrash: 'Corbeille (30j)',
      localStorageUsage: 'Stockage local utilisé',
      resetDemo: 'Réinitialiser données démo',
    },
  },
  en: {
    appName: 'MedArchive Pro',
    tagline: 'Smart Medical Archive & Rx',
    nav: {
      dashboard: 'Dashboard',
      waitingRoom: 'Waiting Room',
      patients: 'Patients',
      archive: 'Global Archive',
      templates: 'Rx Templates',
      billing: 'Billing',
      settings: 'Settings',
    },
    topbar: {
      searchPlaceholder: 'Search patient, ID, phone, or OCR text…',
      newPatient: '+ New patient',
      newPrescription: '+ New prescription',
      switchUser: 'Switch profile',
      doctorRole: 'Doctor / Admin',
      secretaryRole: 'Secretary',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      close: 'Close',
      delete: 'Delete',
      restore: 'Restore',
      edit: 'Edit',
      view: 'Open',
      print: 'Print',
      downloadPdf: 'Download PDF',
      exportCsv: 'Export CSV',
      exportJson: 'Export backup (.json)',
      importJson: 'Import / Restore (.json)',
      search: 'Search…',
      filterAll: 'All',
      actions: 'Actions',
      today: 'Today',
      all: 'All',
      none: 'None',
      urgent: 'Urgent',
      normal: 'Normal',
      draft: 'Draft',
      signed: 'Signed',
      restricted: 'Doctor only',
      restrictedTooltip: 'Restricted to Doctor / Admin role',
      backToPatients: 'Back to patients',
      noResults: 'No matching results found.',
      loading: 'Loading…',
    },
    docTypes: {
      ordonnance: 'Prescription',
      bilan: 'Lab Report',
      radiologie: 'Radiology',
      certificat: 'Medical Certificate',
      orientation: 'Referral Letter',
      recu: 'Payment Receipt',
      note: 'Clinical Note',
    },
    paper: {
      prescriptionTitle: 'MEDICAL PRESCRIPTION',
      certificateTitle: 'MEDICAL CERTIFICATE',
      referralTitle: 'MEDICAL REFERRAL LETTER',
      labRequestTitle: 'LAB & IMAGING REQUEST',
      receiptTitle: 'PAYMENT RECEIPT',
      orderLabel: 'License No.',
      patientLabel: 'Patient',
      ageLabel: 'Age',
      cinLabel: 'ID No.',
      cnamLabel: 'Insurance / CNAM',
      phoneLabel: 'Phone',
      adviceLabel: 'Advice & instructions',
      followUpLabel: 'Next follow-up on',
      signatureLabel: 'Signature & Stamp',
      unsignedWatermark: 'UNSIGNED DRAFT — DOCTOR APPROVAL REQUIRED',
      verifyQrLabel: 'Verification ref',
      cityDate: (city, date) => `${city}, ${date}`,
      durationLabel: 'Duration',
    },
    dashboard: {
      greeting: 'Welcome',
      subtitle: 'Live clinical overview of the practice',
      totalPatients: 'Registered patients',
      waitingNow: 'In waiting room',
      docsThisMonth: 'Archived documents',
      todayRevenue: "Today's revenue",
      monthlyRevenue: 'Monthly revenue',
      quickActions: 'Quick actions',
      upcomingFollowUps: 'Upcoming follow-ups',
      recentDocuments: 'Recent archived documents',
      activeQueue: 'Live waiting queue',
      sendWhatsApp: 'WhatsApp reminder',
    },
    patient: {
      title: 'Patient Record',
      allergies: 'Known Allergies',
      chronicConditions: 'Chronic Conditions',
      longTermMeds: 'Long-term Medications',
      surgicalHistory: 'Surgical History',
      noAllergies: 'No known allergies',
      writePrescription: 'Write Rx',
      importScan: 'Import scan',
      phoneCapture: 'Phone photo',
      medicalDocs: 'Medical docs',
      timelineTitle: 'Chronological record timeline',
      renew: 'Renew',
      ocrExtract: 'OCR / Text',
      addPatientTitle: 'New patient record',
      editPatientTitle: 'Edit patient record',
    },
    waiting: {
      title: 'Waiting Room & Queue',
      subtitle: 'Real-time clinic consultation flow',
      addToQueue: 'Add patient',
      colWaiting: 'Waiting',
      colConsultation: 'In Consultation',
      colDone: 'Completed',
      startConsult: 'Call in',
      finishConsult: 'Complete',
      openFile: 'Open chart',
      waitTime: 'Wait',
      emptyCol: 'No patients in this stage',
    },
    settings: {
      title: 'Clinic Settings & Security',
      tabBranding: 'Clinic Branding',
      tabBackup: 'JSON Backup',
      tabAudit: 'Audit Log',
      tabTrash: 'Trash Bin (30d)',
      localStorageUsage: 'Local storage used',
      resetDemo: 'Reset demo data',
    },
  },
  ar: {
    appName: 'MedArchive Pro',
    tagline: 'الأرشيف الطبي الرقمي والوصفات',
    nav: {
      dashboard: 'لوحة القيادة',
      waitingRoom: 'قاعة الانتظار',
      patients: 'المرضى',
      archive: 'الأرشيف الشامل',
      templates: 'نماذج الوصفات',
      billing: 'المالية والفوترة',
      settings: 'الإعدادات',
    },
    topbar: {
      searchPlaceholder: 'ابحث عن مريض أو رقم ب.ت.و أو هاتف أو نص OCR…',
      newPatient: '+ مريض جديد',
      newPrescription: '+ وصفة جديدة',
      switchUser: 'تغيير الحساب',
      doctorRole: 'طبيب / مدير',
      secretaryRole: 'سكرتيرة طبية',
    },
    common: {
      save: 'حفظ',
      cancel: 'إلغاء',
      close: 'إغلاق',
      delete: 'حذف',
      restore: 'استعادة',
      edit: 'تعديل',
      view: 'فتح',
      print: 'طباعة',
      downloadPdf: 'تحميل PDF',
      exportCsv: 'تصدير CSV',
      exportJson: 'تصدير نسخة احتياطية (.json)',
      importJson: 'استيراد / استعادة (.json)',
      search: 'بحث…',
      filterAll: 'الكل',
      actions: 'إجراءات',
      today: 'اليوم',
      all: 'الكل',
      none: 'لا يوجد',
      urgent: 'عاجل',
      normal: 'عادي',
      draft: 'مسودة',
      signed: 'موقّعة',
      restricted: 'للطبيب فقط',
      restrictedTooltip: 'مخصص لحساب الطبيب / المدير',
      backToPatients: 'العودة لقائمة المرضى',
      noResults: 'لا توجد نتائج مطابقة.',
      loading: 'جاري التحميل…',
    },
    docTypes: {
      ordonnance: 'وصفة طبية',
      bilan: 'تحليل مخبري',
      radiologie: 'أشعة وتصوير',
      certificat: 'شهادة طبية',
      orientation: 'رسالة توجيه',
      recu: 'وصل خلاص',
      note: 'ملاحظة سريرية',
    },
    paper: {
      prescriptionTitle: 'وصفة طبية',
      certificateTitle: 'شهادة طبية',
      referralTitle: 'رسالة توجيه طبية',
      labRequestTitle: 'طلب تحاليل وأشعة',
      receiptTitle: 'وصل استخلاص أتعاب',
      orderLabel: 'رقم التسجيل بالعمادة',
      patientLabel: 'المريض(ة)',
      ageLabel: 'العمر',
      cinLabel: 'ب.ت.و',
      cnamLabel: 'التأمين / CNAM',
      phoneLabel: 'الهاتف',
      adviceLabel: 'نصائح وتوصيات',
      followUpLabel: 'موعد المراقبة القادم',
      signatureLabel: 'الختم والإمضاء',
      unsignedWatermark: 'مسودة غير موقعة — تتطلب موافقة الطبيب',
      verifyQrLabel: 'رمز التحقق',
      cityDate: (city, date) => `${city}، في ${date}`,
      durationLabel: 'المدة',
    },
    dashboard: {
      greeting: 'مرحباً',
      subtitle: 'نظرة سريرية فورية على العيادة',
      totalPatients: 'المرضى المسجلون',
      waitingNow: 'في قاعة الانتظار',
      docsThisMonth: 'الوثائق المؤرشفة',
      todayRevenue: 'مداخيل اليوم',
      monthlyRevenue: 'مداخيل الشهر',
      quickActions: 'إجراءات سريعة',
      upcomingFollowUps: 'مواعيد المراقبة القادمة',
      recentDocuments: 'أحدث الوثائق المؤرشفة',
      activeQueue: 'قائمة الانتظار المباشرة',
      sendWhatsApp: 'تذكير واتساب',
    },
    patient: {
      title: 'ملف المريض',
      allergies: 'الحساسية المعروفة',
      chronicConditions: 'الأمراض المزمنة',
      longTermMeds: 'العلاجات الدائمة',
      surgicalHistory: 'السوابق الجراحية',
      noAllergies: 'لا توجد حساسية مسجلة',
      writePrescription: 'تحرير وصفة',
      importScan: 'استيراد مسح ضوئي',
      phoneCapture: 'تصوير بالهاتف',
      medicalDocs: 'وثائق طبية',
      timelineTitle: 'الأرشيف الزمني للملف',
      renew: 'تجديد',
      ocrExtract: 'استخراج نص OCR',
      addPatientTitle: 'ملف مريض جديد',
      editPatientTitle: 'تعديل ملف المريض',
    },
    waiting: {
      title: 'قاعة الانتظار والعيادات',
      subtitle: 'متابعة حركة المرضى بالوقت الفعلي',
      addToQueue: 'إضافة مريض',
      colWaiting: 'في الانتظار',
      colConsultation: 'في الفحص',
      colDone: 'تم الفحص',
      startConsult: 'استدعاء للفحص',
      finishConsult: 'إنهاء',
      openFile: 'فتح الملف',
      waitTime: 'الانتظار',
      emptyCol: 'لا يوجد مرضى في هذه الخانة',
    },
    settings: {
      title: 'إعدادات العيادة والأمان',
      tabBranding: 'هوية العيادة',
      tabBackup: 'نسخ احتياطي JSON',
      tabAudit: 'سجل النشاط',
      tabTrash: 'سلة المهملات (30 يوم)',
      localStorageUsage: 'المساحة المحلية المستخدمة',
      resetDemo: 'إعادة البيانات التجريبية',
    },
  },
};
