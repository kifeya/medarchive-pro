# MedArchive Pro

Smart digital archive and prescription SaaS web application for private doctors and medical clinics. Built offline-first with **React (Vite)**, **TypeScript**, **Tailwind CSS**, **Tesseract.js OCR**, **jsPDF / html2canvas**, and **offline QR code generation**.

## Key Features
- **Local-First JSON Database:** Seeded in `src/data/database.json` and persisted in `localStorage` via `src/services/db.ts` (abstracted for easy Supabase migration). Includes JSON backup export/import and a 30-day Trash bin.
- **Role Switcher:** Quick demo toggle between **Doctor / Admin** (full access) and **Medical Secretary** (restricted from clinical notes, signing prescriptions, and permanent deletes).
- **Multilingual UI (FR / EN / AR RTL):** French primary interface with English and Arabic (`dir="rtl"`) support.
- **Patient Records & Pinned Alert Banner:** Full identity, CNAM/insurance, emergency contact, allergies, chronic conditions, long-term medications, surgical history, and filterable chronological timeline.
- **Triple-Mode Ordonnance Input:**
  1. Split-screen official **A4/A5 prescription builder** with live preview, clinic logo/stamp/signature, verification QR code, drug autocomplete, favorite protocols, real-time allergy conflict alerts, 1-click renewal, print (`@media print`), and PDF download.
  2. **Physical scanner import** with canvas rotate/brightness/contrast/grayscale cleanup and compression warning.
  3. **Mobile camera capture** (`capture="environment"`) and **QR phone handoff simulator**.
- **Tesseract.js OCR Indexing:** Side-by-side verification (`fra` / `eng` / `ara`) making scanned prescriptions instantly searchable via `Cmd/Ctrl + K`.
- **Medical Documents & Clinic Ops:** Branded *Certificat Médical*, *Lettre d'orientation*, *Demande de bilan/radiologie*, live 3-column Waiting Room board, WhatsApp follow-up reminders (`wa.me`), Billing dashboard with CSV export and printable receipts, and Audit Log.

## Run Locally

```bash
npm install
npm run dev
```

## Production Build & Serve

```bash
npm run build
npm start
```
