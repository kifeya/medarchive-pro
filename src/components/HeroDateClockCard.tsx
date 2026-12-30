import { useEffect, useState } from 'react';
import type { Language } from '../types';

interface HeroDateClockCardProps {
  city: string;
  orderNumber: string;
  lang: Language;
  theme: 'dark' | 'light';
}

const FR_MONTHS = ['JAN', 'FÉV', 'MAR', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOÛT', 'SEP', 'OCT', 'NOV', 'DÉC'];
const EN_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function HeroDateClockCard({ city, orderNumber, lang, theme }: HeroDateClockCardProps) {
  const [now, setNow] = useState(() => new Date());
  const isDark = theme === 'dark';

  useEffect(() => {
    const tick = () => setNow(new Date());
    const interval = window.setInterval(tick, 15000);
    return () => window.clearInterval(interval);
  }, []);

  const day = String(now.getDate()).padStart(2, '0');
  const year = now.getFullYear();

  const month =
    lang === 'fr'
      ? FR_MONTHS[now.getMonth()]
      : lang === 'en'
        ? EN_MONTHS[now.getMonth()]
        : new Intl.DateTimeFormat('ar-u-nu-latn', { month: 'short' }).format(now);

  const hours24 = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const use12h = lang === 'en';
  const displayHour = use12h ? hours24 % 12 || 12 : hours24;
  const hourStr = String(displayHour).padStart(2, '0');
  const period = use12h ? (hours24 >= 12 ? 'pm' : 'am') : '';

  return (
    <div
      id="hero-date-clock"
      className="relative inline-flex min-h-[96px] shrink-0 self-start items-stretch overflow-hidden rounded-[22px] backdrop-blur-2xl lg:self-stretch"
      style={{
        border: isDark
          ? '1px solid rgba(255, 255, 255, 0.11)'
          : '1px solid rgba(15, 20, 25, 0.08)',
        boxShadow: isDark
          ? '0 18px 42px -18px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.07)'
          : '0 18px 42px -20px rgba(15, 20, 25, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
      }}
    >
      {/* Left Panel — Bold Day + Month + Year */}
      <div
        className="flex w-[120px] shrink-0 flex-col items-center justify-center px-5"
        style={{
          background: isDark
            ? 'linear-gradient(155deg, #0f766e 0%, #0d5d57 58%, #0a423e 100%)'
            : 'linear-gradient(160deg, #2b353e 0%, #222a32 60%, #1b2228 100%)',
        }}
      >
        <span className="font-sans text-[36px] font-bold leading-none tracking-[-0.04em] text-white tabular-nums">
          {day}
        </span>
        <span
          className="mt-2 whitespace-nowrap text-[11px] font-medium uppercase leading-none tracking-[0.11em] tabular-nums"
          style={{ color: isDark ? '#ccfbf1' : 'rgba(255, 255, 255, 0.72)' }}
        >
          {month} {year}
        </span>
      </div>

      {/* Right Panel — Dual-Weight Live Time + Clinic Identity */}
      <div
        className="flex min-w-[200px] flex-col items-start justify-center px-7 text-start"
        style={{
          backgroundColor: isDark ? 'rgba(17, 23, 30, 0.88)' : 'rgba(251, 251, 250, 0.94)',
        }}
      >
        <div
          dir="ltr"
          className="flex items-baseline leading-none tabular-nums"
        >
          <span
            className="text-[38px] font-bold tracking-[-0.035em]"
            style={{ color: isDark ? '#f2f4f7' : '#232c34' }}
          >
            {hourStr}
          </span>
          <span
            className="mx-0.5 text-[32px] font-light"
            style={{ color: isDark ? '#64748b' : '#94a3b8' }}
          >
            :
          </span>
          <span
            className="text-[38px] font-extralight tracking-[-0.035em]"
            style={{ color: isDark ? '#cbd5e1' : '#3a444f' }}
          >
            {minutes}
          </span>
          {period && (
            <span
              className="ms-1.5 text-[16px] font-semibold lowercase tracking-[-0.01em]"
              style={{ color: isDark ? '#99f6e4' : '#232c34' }}
            >
              {period}
            </span>
          )}
        </div>

        <p
          className="mt-2 whitespace-nowrap font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em]"
          style={{ color: isDark ? '#7b8794' : '#76808c' }}
        >
          {city.toUpperCase()} · {orderNumber}
        </p>
      </div>
    </div>
  );
}
