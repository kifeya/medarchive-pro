import type { ClinicProfile } from '../types';

/**
 * Generates a crisp vector monogram logo for the clinic when no custom logo is uploaded.
 * Returned as an inline SVG data URL so it prints at full vector sharpness and works 100% offline.
 */
export function buildDefaultLogoDataUrl(clinicName = 'Cabinet Médical'): string {
  const safeName = clinicName.replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="${safeName}">
    <rect x="6" y="6" width="108" height="108" rx="24" fill="#0F766E"/>
    <rect x="14" y="14" width="92" height="92" rx="18" fill="none" stroke="#99F6E4" stroke-width="2" stroke-opacity="0.45"/>
    <path d="M51 30h18v21h21v18H69v21H51V69H30V51h21V30z" fill="#FFFFFF"/>
    <path d="M35 60h14l5-9 8 18 6-13 4 4h13" fill="none" stroke="#0F766E" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Generates an authentic medical cachet & handwritten-style signature SVG data URL
 * derived from the clinic's doctor name, specialty, and council registration number.
 */
export function buildDefaultStampDataUrl(clinic: Pick<ClinicProfile, 'doctorName' | 'specialty' | 'orderNumber' | 'city' | 'phone'>): string {
  const esc = (s: string) => s.replace(/[<>&"]/g, '');
  const doctor = esc(clinic.doctorName || 'Dr. Ahmed Ben Ali');
  const specialty = esc(clinic.specialty || 'Médecin Généraliste');
  const order = esc(clinic.orderNumber || 'N° 12458');
  const city = esc(clinic.city || 'Tunis');
  const phone = esc(clinic.phone || '+216 71 000 000');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 150">
    <g transform="rotate(-4 160 75)">
      <rect x="10" y="12" width="300" height="106" rx="10" fill="none" stroke="#0F4C81" stroke-width="2.6" stroke-opacity="0.82"/>
      <rect x="16" y="18" width="288" height="94" rx="7" fill="none" stroke="#0F4C81" stroke-width="1" stroke-opacity="0.55"/>
      <text x="160" y="42" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#0F4C81" opacity="0.88">${doctor}</text>
      <text x="160" y="61" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="600" letter-spacing="0.8" fill="#0F4C81" opacity="0.82">${specialty.toUpperCase()}</text>
      <line x1="48" y1="70" x2="272" y2="70" stroke="#0F4C81" stroke-width="1" stroke-opacity="0.45"/>
      <text x="160" y="87" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="#0F4C81" opacity="0.82">Conseil de l'Ordre : ${order}</text>
      <text x="160" y="103" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#0F4C81" opacity="0.72">${city} • Tél : ${phone}</text>
    </g>
    <path d="M52 128 C72 104, 86 142, 108 118 C124 100, 118 136, 138 122 C152 112, 160 129, 180 116 C198 105, 206 126, 228 119 C244 114, 258 112, 276 114" fill="none" stroke="#1E3A8A" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" opacity="0.86"/>
    <path d="M98 134 C145 129, 198 127, 248 125" fill="none" stroke="#1E3A8A" stroke-width="1.6" stroke-linecap="round" opacity="0.72"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Generates a realistic sample scanned lab report SVG data URL so demos & OCR preview work out of the box.
 */
export function buildSampleScanDataUrl(kind: 'lab' | 'radio' | 'rx'): string {
  if (kind === 'radio') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420">
      <rect width="600" height="420" fill="#0B1320"/>
      <radialGradient id="g" cx="50%" cy="46%" r="52%">
        <stop offset="0%" stop-color="#64748B" stop-opacity="0.55"/>
        <stop offset="55%" stop-color="#334155" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#020617" stop-opacity="0.95"/>
      </radialGradient>
      <rect width="600" height="420" fill="url(#g)"/>
      <path d="M298 62 v268" stroke="#CBD5E1" stroke-width="14" stroke-opacity="0.28" stroke-linecap="round"/>
      <ellipse cx="222" cy="196" rx="68" ry="110" fill="#020617" fill-opacity="0.58" stroke="#94A3B8" stroke-width="2" stroke-opacity="0.35"/>
      <ellipse cx="378" cy="196" rx="68" ry="110" fill="#020617" fill-opacity="0.58" stroke="#94A3B8" stroke-width="2" stroke-opacity="0.35"/>
      <path d="M168 122 C230 100, 370 100, 432 122" fill="none" stroke="#E2E8F0" stroke-width="5" stroke-opacity="0.28"/>
      <path d="M158 158 C225 138, 375 138, 442 158" fill="none" stroke="#E2E8F0" stroke-width="5" stroke-opacity="0.25"/>
      <path d="M154 196 C225 178, 375 178, 446 196" fill="none" stroke="#E2E8F0" stroke-width="4.5" stroke-opacity="0.23"/>
      <path d="M160 234 C225 218, 375 218, 440 234" fill="none" stroke="#E2E8F0" stroke-width="4.5" stroke-opacity="0.2"/>
      <path d="M174 272 C235 256, 365 256, 426 272" fill="none" stroke="#E2E8F0" stroke-width="4" stroke-opacity="0.18"/>
      <path d="M128 320 Q218 286 298 308 Q382 286 472 320" fill="none" stroke="#CBD5E1" stroke-width="5" stroke-opacity="0.32"/>
      <text x="24" y="34" font-family="monospace" font-size="14" fill="#E2E8F0" opacity="0.85">RADIOGRAPHIE THORACIQUE PA — FACE</text>
      <text x="24" y="54" font-family="monospace" font-size="11" fill="#94A3B8">CENTRE D'IMAGERIE EL MANAR • TUNIS</text>
      <text x="548" y="88" font-family="monospace" font-size="22" font-weight="700" fill="#F8FAFC" opacity="0.8">G</text>
      <text x="24" y="394" font-family="monospace" font-size="11" fill="#94A3B8">KVP: 118  mAs: 4.2  •  DATE: 22/11/2026</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  if (kind === 'rx') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760">
      <rect width="600" height="760" fill="#FDFCF8"/>
      <rect x="26" y="24" width="548" height="712" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <rect x="26" y="24" width="548" height="10" fill="#0F766E"/>
      <text x="54" y="76" font-family="Georgia, serif" font-size="24" font-weight="700" fill="#0F172A">Dr. Karim Mansouri</text>
      <text x="54" y="98" font-family="Arial, sans-serif" font-size="13" fill="#0F766E" font-weight="700">MÉDECIN CARDIOLOGUE — N° 9842</text>
      <text x="54" y="116" font-family="Arial, sans-serif" font-size="11" fill="#64748B">45 Rue de Marseille, Tunis • Tél : +216 71 245 890</text>
      <line x1="54" y1="138" x2="546" y2="138" stroke="#E2E8F0" stroke-width="2"/>
      <text x="54" y="176" font-family="Arial, sans-serif" font-size="13" fill="#334155">Tunis, le 14/12/2026</text>
      <text x="54" y="200" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#0F172A">Patient : Mohamed Gharbi (61 ans)</text>
      <text x="300" y="256" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#0F172A">ORDONNANCE MÉDICALE</text>
      <line x1="210" y1="266" x2="390" y2="266" stroke="#0F766E" stroke-width="2"/>
      <text x="64" y="324" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#0F172A">1. Amlodipine 5 mg — Comprimé</text>
      <text x="86" y="348" font-family="Arial, sans-serif" font-size="14" fill="#475569">1 comprimé le matin au petit-déjeuner (Renouvelable 3 mois)</text>
      <text x="64" y="408" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#0F172A">2. Atorvastatine 20 mg — Comprimé</text>
      <text x="86" y="432" font-family="Arial, sans-serif" font-size="14" fill="#475569">1 comprimé le soir au coucher (Traitement de fond)</text>
      <text x="64" y="492" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#0F172A">3. Kardégic 75 mg — Sachet</text>
      <text x="86" y="516" font-family="Arial, sans-serif" font-size="14" fill="#475569">1 sachet par jour à midi après le repas</text>
      <text x="64" y="588" font-family="Arial, sans-serif" font-size="13" font-style="italic" fill="#334155">Surveillance tensionnelle à domicile et régime peu salé.</text>
      <text x="64" y="612" font-family="Arial, sans-serif" font-size="13" font-style="italic" fill="#334155">Contrôle cardiologique dans 3 mois.</text>
      <rect x="342" y="642" width="194" height="68" rx="6" fill="none" stroke="#1E3A8A" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="439" y="672" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#1E3A8A">Dr. Karim Mansouri</text>
      <text x="439" y="692" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#1E3A8A">Cachet &amp; Signature</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760">
    <rect width="600" height="760" fill="#F8FAFC"/>
    <rect x="24" y="24" width="552" height="712" rx="4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <text x="48" y="68" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#0F766E">LABORATOIRE D'ANALYSES MÉDICALES PASTEUR</text>
    <text x="48" y="88" font-family="Arial, sans-serif" font-size="11" fill="#64748B">Biologie Clinique • Biochimie • Hématologie • Immunologie — Tunis</text>
    <line x1="48" y1="104" x2="552" y2="104" stroke="#0F766E" stroke-width="2"/>
    <text x="48" y="132" font-family="monospace" font-size="12" fill="#0F172A">DOSSIER N° : LAB-2026-8841    DATE : 18/12/2026</text>
    <text x="48" y="152" font-family="monospace" font-size="12" font-weight="700" fill="#0F172A">PATIENT    : FATMA KHELIFI</text>
    <text x="48" y="172" font-family="monospace" font-size="12" fill="#334155">PRESCRIPTEUR : DR. AHMED BEN ALI</text>
    <rect x="48" y="200" width="504" height="28" fill="#F1F5F9"/>
    <text x="60" y="218" font-family="monospace" font-size="11" font-weight="700" fill="#334155">EXAMEN                     RÉSULTAT      UNITÉ     VAL. RÉFÉRENCE</text>
    <text x="60" y="256" font-family="monospace" font-size="12" fill="#0F172A">Glycémie à jeun            1.38 *        g/L       0.70 - 1.10</text>
    <text x="60" y="286" font-family="monospace" font-size="12" fill="#0F172A">Hémoglobine glyquée HbA1c  7.2  *        %         4.0  - 6.0</text>
    <text x="60" y="316" font-family="monospace" font-size="12" fill="#0F172A">Cholestérol total          2.12          g/L       &lt; 2.00</text>
    <text x="60" y="346" font-family="monospace" font-size="12" fill="#0F172A">HDL-Cholestérol            0.52          g/L       &gt; 0.45</text>
    <text x="60" y="376" font-family="monospace" font-size="12" fill="#0F172A">LDL-Cholestérol            1.31          g/L       &lt; 1.30</text>
    <text x="60" y="406" font-family="monospace" font-size="12" fill="#0F172A">Triglycérides              1.45          g/L       &lt; 1.50</text>
    <text x="60" y="436" font-family="monospace" font-size="12" fill="#0F172A">Créatininémie              8.6           mg/L      6.0  - 12.0</text>
    <text x="60" y="466" font-family="monospace" font-size="12" fill="#0F172A">TSH ultra-sensible         2.14          mUI/L     0.40 - 4.00</text>
    <text x="60" y="496" font-family="monospace" font-size="12" fill="#0F172A">NFS - Hémoglobine          13.2          g/dL      12.0 - 16.0</text>
    <text x="60" y="526" font-family="monospace" font-size="12" fill="#0F172A">CRP                        2.8           mg/L      &lt; 5.0</text>
    <line x1="48" y1="564" x2="552" y2="564" stroke="#E2E8F0" stroke-width="1"/>
    <text x="48" y="592" font-family="Arial, sans-serif" font-size="11" fill="#475569">Conclusion : Équilibre glycémique modérément perturbé (HbA1c 7.2%).</text>
    <text x="48" y="610" font-family="Arial, sans-serif" font-size="11" fill="#475569">Fonction rénale et bilan thyroïdien normaux. À réévaluer selon clinique.</text>
    <text x="48" y="698" font-family="Arial, sans-serif" font-size="10" fill="#94A3B8">Document numérisé et indexé automatiquement — MedArchive Pro</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
