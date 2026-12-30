import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeImgProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
  darkColor?: string;
}

export function QrCodeImg({
  value,
  size = 96,
  className = '',
  alt = 'QR Code',
  darkColor = '#0F172A',
}: QrCodeImgProps) {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'MEDARCHIVE-PRO', {
      width: size * 2,
      margin: 1,
      color: { dark: darkColor, light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
    };
  }, [value, size, darkColor]);

  if (!src) {
    return (
      <div
        className={`flex items-center justify-center rounded border border-slate-200 bg-slate-50 text-[10px] text-slate-400 ${className}`}
        style={{ width: size, height: size }}
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={`rounded border border-slate-200 bg-white ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
