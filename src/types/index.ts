export type Language = 'fr' | 'en' | 'ar';

export type UserRole = 'doctor' | 'secretary';

export type NavSection =
  | 'dashboard'
  | 'waiting-room'
  | 'patients'
  | 'patient-detail'
  | 'archive'
  | 'templates'
  | 'billing'
  | 'settings';

export type DocumentType =
  | 'ordonnance'
  | 'bilan'
  | 'radiologie'
  | 'certificat'
  | 'orientation'
  | 'recu'
  | 'note';

export type DocumentInputMode = 'manual' | 'scan' | 'camera' | 'template';

export type PaperSize = 'A4' | 'A5';

export type WaitingStatus = 'waiting' | 'in_consultation' | 'done';

export type PaymentMethod = 'cash' | 'card' | 'cnam';

export type PaymentStatus = 'paid' | 'pending' | 'cnam_pending';

export type CertificateSubtype = 'arret_travail' | 'aptitude' | 'bonne_sante';

export interface ClinicProfile {
  id: string;
  name: string;
  doctorName: string;
  specialty: string;
  orderNumber: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  workingHours: string;
  motto: string;
  emergencyNote: string;
  defaultFee: number;
  currency: string;
  logoUrl: string;
  stampUrl: string;
  updatedAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  avatarInitials: string;
  color: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

export interface Patient {
  id: string;
  fullName: string;
  cin: string;
  dateOfBirth: string;
  gender: 'M' | 'F';
  phone: string;
  email: string;
  address: string;
  bloodGroup: string;
  insuranceNumber: string;
  emergencyContact: EmergencyContact;
  allergies: string[];
  chronicConditions: string[];
  longTermMedications: string[];
  surgicalHistory: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface MedicationItem {
  id: string;
  name: string;
  dosage: string;
  form: string;
  posology: string;
  duration: string;
  notes?: string;
}

export interface CertificateMeta {
  subtype: CertificateSubtype;
  daysOff?: number;
  startDate?: string;
  endDate?: string;
  activity?: string;
}

export interface ReferralMeta {
  recipientSpecialty: string;
  recipientDoctor?: string;
  reason: string;
  clinicalSummary: string;
  requestedAction?: string;
}

export interface LabRequestMeta {
  selectedTests: string[];
  radiologyExams: string[];
  clinicalContext: string;
  urgent?: boolean;
}

export interface BillingInfo {
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  receiptNumber?: string;
  paidAt?: string;
}

export interface ClinicalDocument {
  id: string;
  patientId: string;
  type: DocumentType;
  inputMode: DocumentInputMode;
  title: string;
  date: string;
  city: string;
  paperSize: PaperSize;
  lang?: Language;
  medications?: MedicationItem[];
  bodyText?: string;
  notes?: string;
  clinicalNote?: string;
  followUpDate?: string;
  tags: string[];
  fileDataUrl?: string;
  fileName?: string;
  fileMimeType?: string;
  fileSizeBytes?: number;
  ocrText?: string;
  ocrLang?: string;
  signedBy?: string;
  signedAt?: string;
  isDraft?: boolean;
  certificateMeta?: CertificateMeta;
  referralMeta?: ReferralMeta;
  labRequestMeta?: LabRequestMeta;
  billing?: BillingInfo;
  createdByUserId: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface PrescriptionTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  medications: MedicationItem[];
  defaultNotes: string;
  defaultFollowUpDays?: number;
  tags: string[];
  createdAt: string;
}

export interface AppointmentEntry {
  id: string;
  patientId: string;
  reason: string;
  status: WaitingStatus;
  priority: 'normal' | 'urgent';
  arrivedAt: string;
  startedAt?: string;
  completedAt?: string;
  stageEnteredAt?: string;
  fee: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  archivedDocumentId?: string;
  followUpDate?: string;
  followUpTime?: string;
  followUpReason?: string;
  followUpNotes?: string;
  followUpDocumentId?: string;
  notes?: string;
}

export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'restore'
  | 'permanent_delete'
  | 'sign'
  | 'print'
  | 'export'
  | 'import'
  | 'ocr'
  | 'switch_role'
  | 'reset';

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: AuditAction;
  entityType: 'patient' | 'document' | 'template' | 'clinic' | 'appointment' | 'database' | 'session';
  entityId: string;
  summary: string;
  timestamp: string;
}

export interface MedArchiveDatabase {
  version: string;
  clinic: ClinicProfile;
  users: UserAccount[];
  patients: Patient[];
  documents: ClinicalDocument[];
  prescriptionTemplates: PrescriptionTemplate[];
  appointments: AppointmentEntry[];
  auditLogs: AuditLog[];
}

export interface DrugCatalogItem {
  name: string;
  dosage: string;
  form: string;
  defaultPosology: string;
  defaultDuration: string;
  classKeywords: string[];
}
