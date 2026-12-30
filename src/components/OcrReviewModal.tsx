import { useEffect, useState } from 'react';
import {
  AlertCircle,
  FilePlus2,
  Loader2,
  RotateCw,
  Save,
  ScanText,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ClinicalDocument } from '../types';
import { useOcr, type OcrLang } from '../hooks/useOcr';

interface OcrReviewModalProps {
  open: boolean;
  document: ClinicalDocument | null;
  onClose: () => void;
  onSaveOcrText: (docId: string, ocrText: string, ocrLang: string) => void;
  onConvertToDraftRx?: (doc: ClinicalDocument, extractedText: string) => void;
}

export function OcrReviewModal({
  open,
  document: doc,
  onClose,
  onSaveOcrText,
  onConvertToDraftRx,
}: OcrReviewModalProps) {
  const ocr = useOcr();
  const [ocrLang, setOcrLang] = useState<OcrLang>('fra');
  const [text, setText] = useState('');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!open || !doc) return;
    setText(doc.ocrText || '');
    setOcrLang((doc.ocrLang as OcrLang) || 'fra');
    setZoom(1);
    setRotation(0);
    ocr.resetError();
  }, [open, doc]);

  if (!open || !doc) return null;

  const handleExtract = async () => {
    if (!doc.fileDataUrl) return;
    const result = await ocr.runOcr(doc.fileDataUrl, ocrLang);
    if (result) {
      setText(result);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-modal animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ScanText className="h-5 w-5 text-clinical-700" />
              Vérification OCR — {doc.title}
            </h2>
            <p className="text-xs text-slate-500">
              Extrayez, vérifiez et corrigez le texte pour rendre le scan recherchable (Ctrl+K).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              ocr.cancelOcr();
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-2">
          {/* Left: Scan Preview */}
          <div className="flex flex-col border-e border-slate-200 bg-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2 text-xs">
              <span className="font-semibold text-slate-600">Document original</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
                  className="rounded p-1 hover:bg-slate-100"
                  title="Zoom arrière"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-mono text-[11px]">{Math.round(zoom * 100)}%</span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.4, z + 0.2))}
                  className="rounded p-1 hover:bg-slate-100"
                  title="Zoom avant"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="rounded p-1 hover:bg-slate-100"
                  title="Pivoter"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto p-4">
              {doc.fileDataUrl ? (
                <img
                  src={doc.fileDataUrl}
                  alt={doc.title}
                  className="rounded bg-white shadow-paper transition-transform"
                  style={{
                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                    maxHeight: '100%',
                    maxWidth: '100%',
                  }}
                />
              ) : (
                <p className="text-sm text-slate-400">Aucune image attachée à ce document.</p>
              )}
            </div>
          </div>

          {/* Right: OCR Engine & Editable Text */}
          <div className="flex flex-col bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <select
                value={ocrLang}
                onChange={(e) => setOcrLang(e.target.value as OcrLang)}
                className="input-field w-auto py-1.5 text-xs font-semibold"
              >
                <option value="fra">Français (fra)</option>
                <option value="eng">English (eng)</option>
                <option value="ara">العربية (ara)</option>
              </select>

              {ocr.isRunning ? (
                <button
                  type="button"
                  onClick={ocr.cancelOcr}
                  className="btn-danger py-1.5 text-xs"
                >
                  Annuler OCR
                </button>
              ) : (
                <button
                  type="button"
                  id="btn-run-tesseract"
                  onClick={handleExtract}
                  disabled={!doc.fileDataUrl}
                  className="btn-primary py-1.5 text-xs"
                >
                  <ScanText className="h-4 w-4" />
                  <span>Lancer Tesseract OCR</span>
                </button>
              )}
            </div>

            {/* Progress bar */}
            {ocr.isRunning && (
              <div className="mb-3 rounded-lg border border-clinical-200 bg-clinical-50 p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-clinical-900">
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {ocr.statusLabel}
                  </span>
                  <span>{ocr.progress}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-clinical-200">
                  <div
                    className="h-full rounded-full bg-clinical-700 transition-all duration-200"
                    style={{ width: `${ocr.progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Offline / Error Banner */}
            {ocr.error && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{ocr.error}</span>
              </div>
            )}

            <label className="label-text" htmlFor="ocr-editable-text">
              Texte extrait (modifiable avant indexation)
            </label>
            <textarea
              id="ocr-editable-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Cliquez sur « Lancer Tesseract OCR » ou saisissez le texte du document ici…"
              className="input-field flex-1 resize-none font-mono text-xs leading-relaxed"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              {onConvertToDraftRx && doc.type === 'ordonnance' && text.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    onSaveOcrText(doc.id, text, ocrLang);
                    onConvertToDraftRx(doc, text);
                  }}
                  className="btn-secondary text-xs"
                >
                  <FilePlus2 className="h-3.5 w-3.5 text-clinical-700" />
                  <span>Convertir en ordonnance</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="btn-secondary text-xs">
                  Fermer
                </button>
                <button
                  type="button"
                  id="btn-save-ocr"
                  onClick={() => {
                    onSaveOcrText(doc.id, text, ocrLang);
                    onClose();
                  }}
                  className="btn-primary text-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Enregistrer &amp; Indexer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
