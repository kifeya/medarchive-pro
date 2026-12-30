import { useCallback, useRef, useState } from 'react';
import { createWorker } from 'tesseract.js';

export type OcrLang = 'fra' | 'eng' | 'ara';

interface OcrState {
  isRunning: boolean;
  progress: number;
  statusLabel: string;
  error: string | null;
}

/**
 * Rasterizes SVG or arbitrary image data URLs to a clean high-res PNG data URL
 * so Tesseract.js can read them reliably without failing on vector data URLs.
 */
async function rasterizeToPng(imageDataUrl: string): Promise<string> {
  if (!imageDataUrl.startsWith('data:image/svg+xml')) {
    return imageDataUrl;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = Math.max(img.width || 1200, 1200);
      const h = Math.round(((img.height || 1520) / (img.width || 1200)) * w);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Impossible de convertir l’image SVG pour OCR.'));
    img.src = imageDataUrl;
  });
}

export function useOcr() {
  const [state, setState] = useState<OcrState>({
    isRunning: false,
    progress: 0,
    statusLabel: '',
    error: null,
  });
  const cancelledRef = useRef(false);

  const runOcr = useCallback(async (imageDataUrl: string, lang: OcrLang = 'fra'): Promise<string | null> => {
    cancelledRef.current = false;
    setState({
      isRunning: true,
      progress: 5,
      statusLabel: 'Préparation de l’image…',
      error: null,
    });

    let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
    try {
      const source = await rasterizeToPng(imageDataUrl);
      if (cancelledRef.current) return null;

      setState((prev) => ({
        ...prev,
        progress: 12,
        statusLabel: `Chargement du moteur OCR (${lang.toUpperCase()})…`,
      }));

      worker = await createWorker(lang, 1, {
        logger: (m) => {
          if (cancelledRef.current) return;
          if (typeof m.progress === 'number') {
            const pct = Math.min(98, Math.max(12, Math.round(m.progress * 100)));
            let label = 'Analyse du document…';
            if (m.status.includes('loading')) label = `Téléchargement du modèle ${lang.toUpperCase()}…`;
            if (m.status.includes('initializing')) label = 'Initialisation de Tesseract…';
            if (m.status.includes('recognizing')) label = 'Reconnaissance des caractères…';
            setState((prev) => ({ ...prev, progress: pct, statusLabel: label }));
          }
        },
      });

      if (cancelledRef.current) {
        await worker.terminate();
        return null;
      }

      const result = await worker.recognize(source);
      await worker.terminate();
      worker = null;

      setState({
        isRunning: false,
        progress: 100,
        statusLabel: 'Extraction terminée',
        error: null,
      });

      return result.data.text.trim();
    } catch (err) {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          // ignore cleanup failure
        }
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Erreur OCR. Vérifiez votre connexion (requis au 1er téléchargement du modèle) ou saisissez le texte manuellement.';
      setState({
        isRunning: false,
        progress: 0,
        statusLabel: '',
        error: `Extraction OCR indisponible (${message}). Vous pouvez corriger ou saisir le texte manuellement à droite.`,
      });
      return null;
    }
  }, []);

  const cancelOcr = useCallback(() => {
    cancelledRef.current = true;
    setState({ isRunning: false, progress: 0, statusLabel: '', error: null });
  }, []);

  const resetError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return { ...state, runOcr, cancelOcr, resetError };
}
