import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  RotateCcw,
  RotateCw,
  ScanLine,
  ScanText,
  Smartphone,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  ClinicalDocument,
  DocumentType,
  MedArchiveDatabase,
  UserAccount,
} from '../types';
import { buildSampleScanDataUrl } from '../utils/defaults';
import { createId, formatBytes, processScanImage, todayIsoDate } from '../utils/helpers';
import { QrCodeImg } from './QrCodeImg';

interface ScanImportModalProps {
  open: boolean;
  initialMode: 'scan' | 'camera' | 'qr';
  initialPatientId?: string;
  db: MedArchiveDatabase;
  currentUser: UserAccount;
  onClose: () => void;
  onSaveDocument: (doc: ClinicalDocument, openOcrAfter: boolean) => void;
  onNotify: (tone: 'success' | 'error' | 'warning' | 'info', text: string) => void;
}

const LARGE_FILE_THRESHOLD = 500 * 1024; // 500 KB warning threshold

export function ScanImportModal({
  open,
  initialMode,
  initialPatientId,
  db,
  currentUser,
  onClose,
  onSaveDocument,
  onNotify,
}: ScanImportModalProps) {
  const activePatients = db.patients.filter((p) => !p.deletedAt);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'scan' | 'camera' | 'qr'>(initialMode);
  const [patientId, setPatientId] = useState('');
  const [docType, setDocType] = useState<DocumentType>('ordonnance');
  const [title, setTitle] = useState('Ordonnance numérisée');
  const [date, setDate] = useState(todayIsoDate());
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('scan');

  const [rawDataUrl, setRawDataUrl] = useState<string>('');
  const [fileName, setFileName] = useState('');
  const [fileMimeType, setFileMimeType] = useState('');
  const [rawSizeBytes, setRawSizeBytes] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  // Image cleanup filters
  const [rotateDeg, setRotateDeg] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [grayscale, setGrayscale] = useState(false);

  // QR phone handoff simulator state
  const [qrSessionCode, setQrSessionCode] = useState('');
  const [qrStatus, setQrStatus] = useState<'waiting' | 'received'>('waiting');
  const [openOcrAfter, setOpenOcrAfter] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setPatientId(initialPatientId || activePatients[0]?.id || '');
    setDocType('ordonnance');
    setTitle(initialMode === 'camera' ? 'Photo ordonnance (mobile)' : 'Ordonnance numérisée');
    setDate(todayIsoDate());
    setNotes('');
    setTagsText(initialMode === 'camera' ? 'photo, mobile' : 'scan');
    setRawDataUrl('');
    setFileName('');
    setFileMimeType('');
    setRawSizeBytes(0);
    setRotateDeg(0);
    setBrightness(100);
    setContrast(100);
    setGrayscale(false);
    setQrSessionCode(`MED-${Math.random().toString(36).slice(2, 7).toUpperCase()}`);
    setQrStatus('waiting');
    setOpenOcrAfter(true);
  }, [open, initialMode, initialPatientId]);

  if (!open) return null;

  const isPdf = fileMimeType === 'application/pdf';
  const isLargeFile = rawSizeBytes > LARGE_FILE_THRESHOLD;

  const loadFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setRawDataUrl(result);
      setFileName(file.name);
      setFileMimeType(file.type || 'image/jpeg');
      setRawSizeBytes(file.size);
      setRotateDeg(0);
      setBrightness(100);
      setContrast(100);
      setGrayscale(false);
      if (!title || title === 'Ordonnance numérisée' || title === 'Photo ordonnance (mobile)') {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '));
      }
      if (mode === 'qr') setQrStatus('received');
      if (file.size > LARGE_FILE_THRESHOLD) {
        onNotify(
          'warning',
          `Fichier volumineux (${formatBytes(file.size)}). L’image sera automatiquement compressée lors de l’archivage.`
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const simulatePhoneCapture = () => {
    const demoUrl = buildSampleScanDataUrl('rx');
    setRawDataUrl(demoUrl);
    setFileName(`photo-mobile-${qrSessionCode}.svg`);
    setFileMimeType('image/svg+xml');
    setRawSizeBytes(3900);
    setTitle(`Photo ordonnance (${qrSessionCode})`);
    setQrStatus('received');
    onNotify('success', 'Photo reçue depuis le téléphone (simulation).');
  };

  const enhancePreset = () => {
    setBrightness(114);
    setContrast(145);
    setGrayscale(true);
  };

  const resetFilters = () => {
    setRotateDeg(0);
    setBrightness(100);
    setContrast(100);
    setGrayscale(false);
  };

  const handleSave = async () => {
    if (!patientId) {
      onNotify('error', 'Veuillez sélectionner un patient.');
      return;
    }
    if (!rawDataUrl) {
      onNotify('error', 'Veuillez importer un scan ou prendre une photo.');
      return;
    }
    setSaving(true);
    try {
      let finalDataUrl = rawDataUrl;
      let finalSize = rawSizeBytes;

      if (!isPdf && (rawDataUrl.startsWith('data:image/jpeg') || rawDataUrl.startsWith('data:image/png') || rawDataUrl.startsWith('data:image/webp') || rotateDeg !== 0 || brightness !== 100 || contrast !== 100 || grayscale)) {
        const processed = await processScanImage(rawDataUrl, {
          rotateDeg,
          brightness,
          contrast,
          grayscale,
          maxWidth: 1400,
          quality: 0.8,
        });
        finalDataUrl = processed.dataUrl;
        finalSize = processed.sizeBytes;
      }

      const now = new Date().toISOString();
      const doc: ClinicalDocument = {
        id: createId('scan'),
        patientId,
        type: docType,
        inputMode: mode === 'scan' ? 'scan' : 'camera',
        title: title.trim() || 'Document numérisé',
        date,
        city: db.clinic.city,
        paperSize: 'A4',
        notes: notes.trim() || undefined,
        tags: tagsText
          .split(',')
          .map((x) => x.trim().toLowerCase())
          .filter(Boolean),
        fileDataUrl: finalDataUrl,
        fileName: fileName || `scan-${date}.jpg`,
        fileMimeType: finalDataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : fileMimeType,
        fileSizeBytes: finalSize,
        createdByUserId: currentUser.id,
        createdByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      onSaveDocument(doc, openOcrAfter && !isPdf);
      onClose();
    } catch {
      onNotify('error', 'Erreur lors du traitement de l’image.');
    } finally {
      setSaving(false);
    }
  };

  const selectedPatient = activePatients.find((p) => p.id === patientId);
  const qrPayload = JSON.stringify({
    app: 'MedArchivePro',
    session: qrSessionCode,
    patient: selectedPatient?.fullName || '',
    clinic: db.clinic.name,
  });

  return (
    <div
      className="no-print fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-modal animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Numériser ou photographier un document
          </h2>
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode('scan')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-all ${
                mode === 'scan' ? 'bg-white text-clinical-800 shadow-sm' : 'text-slate-500'
              }`}
            >
              <ScanLine className="h-3.5 w-3.5" /> Scanner / Fichier
            </button>
            <button
              type="button"
              onClick={() => setMode('camera')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-all ${
                mode === 'camera' ? 'bg-white text-clinical-800 shadow-sm' : 'text-slate-500'
              }`}
            >
              <Camera className="h-3.5 w-3.5" /> Caméra mobile
            </button>
            <button
              type="button"
              onClick={() => setMode('qr')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-all ${
                mode === 'qr' ? 'bg-white text-clinical-800 shadow-sm' : 'text-slate-500'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> QR Téléphone
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Left Preview / Dropzone / QR Panel */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) loadFile(file);
                e.target.value = '';
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) loadFile(file);
                e.target.value = '';
              }}
            />

            {mode === 'qr' && !rawDataUrl ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-clinical-300 bg-clinical-50/40 p-6 text-center">
                <p className="mb-1 text-sm font-bold text-slate-900">
                  Scanner avec mon téléphone
                </p>
                <p className="mb-4 max-w-sm text-xs text-slate-600">
                  Scannez ce code QR avec votre smartphone pour envoyer directement une photo dans le
                  dossier de <strong>{selectedPatient?.fullName ?? 'ce patient'}</strong>.
                </p>
                <QrCodeImg value={qrPayload} size={172} darkColor="#0F766E" />
                <p className="mt-3 rounded-full bg-white px-3 py-1 font-mono text-xs font-bold text-clinical-800 shadow-sm">
                  Session : {qrSessionCode}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  {qrStatus === 'waiting'
                    ? 'En attente de capture mobile (mode hors-ligne simulé)…'
                    : 'Photo reçue !'}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="btn-secondary text-xs"
                  >
                    <Camera className="h-3.5 w-3.5" /> Ouvrir caméra / fichier
                  </button>
                  <button
                    type="button"
                    id="btn-simulate-qr-photo"
                    onClick={simulatePhoneCapture}
                    className="btn-primary text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Simuler réception mobile
                  </button>
                </div>
              </div>
            ) : !rawDataUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) loadFile(file);
                }}
                className={`flex min-h-[300px] flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                  dragActive
                    ? 'border-clinical-600 bg-clinical-50'
                    : 'border-slate-300 bg-slate-50/70 hover:border-clinical-400'
                }`}
              >
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-clinical-700 shadow-sm">
                  {mode === 'camera' ? (
                    <Camera className="h-7 w-7" />
                  ) : (
                    <UploadCloud className="h-7 w-7" />
                  )}
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {mode === 'camera'
                    ? 'Prendre une photo de l’ordonnance'
                    : 'Glissez-déposez un scan PDF, JPG ou PNG'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Stocké localement en Base64 avec compression automatique pour préserver le stockage.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  {mode === 'camera' ? (
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="btn-primary"
                    >
                      <Camera className="h-4 w-4" /> Ouvrir la caméra
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-primary"
                    >
                      <UploadCloud className="h-4 w-4" /> Choisir un fichier
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={simulatePhoneCapture}
                    className="btn-secondary text-xs"
                  >
                    Charger un scan de démo
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {qrStatus === 'received' && mode === 'qr' && (
                  <div className="flex items-center gap-2 rounded-lg border border-clinical-200 bg-clinical-50 px-3 py-2 text-xs font-semibold text-clinical-800">
                    <CheckCircle2 className="h-4 w-4" /> Photo reçue via session {qrSessionCode}
                  </div>
                )}

                {isLargeFile && (
                  <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                    Fichier volumineux ({formatBytes(rawSizeBytes)}). Compression JPEG appliquée à la sauvegarde.
                  </div>
                )}

                {/* Preview Canvas */}
                <div className="flex max-h-[340px] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-900/5 p-3">
                  {isPdf ? (
                    <div className="py-12 text-center text-sm text-slate-700">
                      <p className="font-bold">{fileName}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Document PDF prêt à archiver ({formatBytes(rawSizeBytes)})
                      </p>
                    </div>
                  ) : (
                    <img
                      src={rawDataUrl}
                      alt="Scan preview"
                      className="max-h-[310px] max-w-full rounded object-contain shadow-sm transition-all"
                      style={{
                        transform: `rotate(${rotateDeg}deg)`,
                        filter: `brightness(${brightness}%) contrast(${contrast}%) ${grayscale ? 'grayscale(100%)' : ''}`,
                      }}
                    />
                  )}
                </div>

                {/* Image Cleanup Controls */}
                {!isPdf && (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRotateDeg((d) => d - 90)}
                          className="btn-secondary px-2 py-1 text-xs"
                          title="Pivoter à gauche"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> -90°
                        </button>
                        <button
                          type="button"
                          onClick={() => setRotateDeg((d) => d + 90)}
                          className="btn-secondary px-2 py-1 text-xs"
                          title="Pivoter à droite"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> +90°
                        </button>
                        <button
                          type="button"
                          onClick={enhancePreset}
                          className="inline-flex items-center gap-1 rounded-lg border border-clinical-200 bg-clinical-50 px-2.5 py-1 text-xs font-semibold text-clinical-800 hover:bg-clinical-100"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Nettoyer scan
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                          Réinitialiser
                        </button>
                        <button
                          type="button"
                          onClick={() => setRawDataUrl('')}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Changer
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="text-xs font-medium text-slate-600">
                        Luminosité ({brightness}%)
                        <input
                          type="range"
                          min="60"
                          max="160"
                          value={brightness}
                          onChange={(e) => setBrightness(Number(e.target.value))}
                          className="mt-1 w-full accent-clinical-700"
                        />
                      </label>
                      <label className="text-xs font-medium text-slate-600">
                        Contraste ({contrast}%)
                        <input
                          type="range"
                          min="70"
                          max="210"
                          value={contrast}
                          onChange={(e) => setContrast(Number(e.target.value))}
                          className="mt-1 w-full accent-clinical-700"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Metadata Form */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <div>
              <label className="label-text" htmlFor="scan-patient">
                Patient *
              </label>
              <select
                id="scan-patient"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="input-field"
              >
                {activePatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} — {p.cin || p.phone}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text" htmlFor="scan-type">
                  Type
                </label>
                <select
                  id="scan-type"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocumentType)}
                  className="input-field"
                >
                  <option value="ordonnance">Ordonnance</option>
                  <option value="bilan">Bilan / Analyse</option>
                  <option value="radiologie">Radiologie</option>
                  <option value="certificat">Certificat médical</option>
                  <option value="orientation">Lettre d&apos;orientation</option>
                </select>
              </div>
              <div>
                <label className="label-text" htmlFor="scan-date">
                  Date
                </label>
                <input
                  id="scan-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="label-text" htmlFor="scan-title">
                Titre du document
              </label>
              <input
                id="scan-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Bilan thyroïdien Labo Pasteur"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="scan-tags">
                Tags
              </label>
              <input
                id="scan-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="bilan, radio, ordonnance…"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="scan-notes">
                Notes / Observations
              </label>
              <textarea
                id="scan-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Résumé court du document…"
                className="input-field"
              />
            </div>

            {!isPdf && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-clinical-200 bg-clinical-50/50 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={openOcrAfter}
                  onChange={(e) => setOpenOcrAfter(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-clinical-700"
                />
                <span>
                  <strong className="flex items-center gap-1 text-clinical-900">
                    <ScanText className="h-3.5 w-3.5" /> Lancer l&apos;extraction OCR après enregistrement
                  </strong>
                  Permet d&apos;indexer automatiquement le texte pour la recherche globale Ctrl+K.
                </span>
              </label>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button type="button" onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button
            type="button"
            id="btn-save-scan"
            onClick={handleSave}
            disabled={!rawDataUrl || saving}
            className="btn-primary"
          >
            {saving ? 'Traitement…' : 'Archiver le document'}
          </button>
        </div>
      </div>
    </div>
  );
}
