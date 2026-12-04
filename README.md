<div align="center">

# STS Doc Studio

**Generator Dokumen Resmi & Ekstraksi AI untuk CV. Surya Terang Sejahtera**

Ubah foto coretan tangan, Purchase Order (PO) klien, atau draft pekerjaan menjadi dokumen **Penawaran Harga**, **Invoice**, **Berita Acara**, dan **PO** berformat Word resmi siap cetak (A4 PDF + stempel / ruang materai).

[![Live Demo](https://img.shields.io/badge/Live_Demo-sts--ai--doc--generator.vercel.app-1f4e79?style=for-the-badge&logo=vercel&logoColor=white)](https://sts-ai-doc-generator.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Groq AI](https://img.shields.io/badge/Groq_AI-Vision_%26_Structured_JSON-F55036?style=for-the-badge)](https://groq.com/)

</div>

---

## Fitur Utama

| Modul | Kemampuan |
| :--- | :--- |
| **AI Vision & OCR Extraction** | Unggah foto coretan tangan, PO klien, atau surat penawaran (*drag & drop*) untuk diekstrak otomatis menjadi data terstruktur menggunakan Groq Vision & JSON Schema. |
| **Penawaran Harga (Quotation)** | Format resmi CV. STS dengan tabel spesifikasi bertingkat (*sub-komponen & parameter*), opsional alamat klien & CC, checklist *Waktu Pengadaan* & *Catatan*, opsi rekening BRI, serta stempel bulat biru resmi STS. |
| **Invoice 3-Mode Pembayaran** | Mendukung **Normal / Full (100%)** (dengan opsional potongan **PPh 23**), **Invoice DP** (judul otomatis `INVOICE DP` & kalkulasi persentase DP), dan **Pelunasan / Sisa Total** (`Sub Total` - `DP` = `Sisa Total`). |
| **Siap Materai 10.000 Fisik** | Template Invoice tanpa stempel digital dan menyediakan ruang `95px` (~25 mm) antara *Hormat kami* dan *Agus Jumadi* untuk penempelan Materai 10.000 & tanda tangan basah. |
| **Berita Acara (BA)** | Mendukung 2 jenis BA resmi: **Berita Acara Penyelesaian Pekerjaan (100%)** dan **Berita Acara Pembayaran DP**, lengkap dengan ejaan hari/tanggal otomatis Bahasa Indonesia & stempel STS. |
| **Editor Item & Spesifikasi** | Input *Textarea* multi-baris (`Enter` untuk ganti baris), konversi cepat teks `"Label : Nilai"` ke baris tabel, serta tombol geser urutan atas/bawah (*reorder*) per item & parameter. |
| **Konversi & Preset Cepat** | Konversi 1-klik dari Penawaran ke Invoice, serta **13+ preset dokumen siap pakai** yang terorganisir dalam tab *Penawaran*, *Invoice*, dan *Berita Acara*. |

---

## Alur Kerja Sistem

```mermaid
flowchart LR
  A["Upload Foto Coretan / PO"] --> B["Groq Vision & AI Extract (/api/extract)"]
  B --> C["Editor Interaktif (STS Doc Studio)"]
  D["Pilih Preset Cepat"] --> C
  C --> E["Compile Template Handlebars"]
  E --> F["Puppeteer + Chromium (/api/generate-pdf)"]
  F --> G["Download PDF A4 Resmi"]
```

---

## Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Framework** | Next.js `16.5.0` (App Router + Turbopack + `cacheComponents`) |
| **Bahasa & UI** | React `19.3`, TypeScript `5`, Tailwind CSS `v4`, Base UI / shadcn, Lucide Icons |
| **Form & Validasi** | React Hook Form + Zod (`ExtractedDocumentSchema`) |
| **AI Extraction** | Vercel AI SDK (`ai`) + `@ai-sdk/groq` (`qwen/qwen3.8-27b`, `openai/gpt-oss-120b`) + `sharp` |
| **PDF Engine** | Handlebars + `puppeteer-core` + `@sparticuz/chromium` (untuk Vercel Serverless) |

---

## Struktur Proyek

```text
sts-ai-doc-generator/
├── public/
│   └── sts-stamp.png                 # Stempel resmi CV. Surya Terang Sejahtera
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── extract/route.ts      # Endpoint OCR / Vision AI & ekstraksi JSON
│   │   │   └── generate-pdf/route.ts # Endpoint render HTML -> PDF A4
│   │   ├── dashboard/page.tsx        # Redirect otomatis ke /
│   │   ├── icon.svg / favicon.ico    # Favicon logo STS
│   │   ├── layout.tsx                # Root layout & metadata Bahasa Indonesia
│   │   └── page.tsx                  # Halaman utama (STS Doc Studio)
│   ├── components/
│   │   ├── document-workspace.tsx    # Workspace editor, upload AI, ringkasan & preset
│   │   └── ui/                       # Komponen UI (Button, Card, Input, Select, dll.)
│   ├── lib/
│   │   ├── sample-presets.ts         # Daftar preset dokumen siap pakai
│   │   └── schema/index.ts           # Zod schema & tipe TypeScript dokumen
│   └── templates/
│       ├── penawaran.html            # Template Penawaran Harga (Word layout)
│       ├── invoice.html              # Template Invoice (Normal, DP, Pelunasan)
│       ├── berita-acara.html         # Template Berita Acara (DP & Penyelesaian)
│       └── po.html                   # Template Purchase Order
├── next.config.ts                    # Konfigurasi Turbopack & Chromium tracing
└── package.json
```

---

## Menjalankan di Lokal

### 1. Prasyarat
- **Node.js** v20 atau lebih baru
- **Google Chrome** atau **Microsoft Edge** terpasang di sistem (digunakan oleh `puppeteer-core` saat mode lokal)
- API Key **Groq** untuk fitur ekstraksi dokumen

### 2. Instalasi & Konfigurasi

```bash
# Clone repository
git clone https://github.com/arainsyawala/sts-ai-doc-generator.git
cd sts-ai-doc-generator

# Install dependencies
npm install
```

Buat file `.env.local` di root proyek:

```env
GROQ_API_KEY=gsk_your_groq_api_key_here
```

*(Opsional)* Jika Chrome/Edge berada di lokasi khusus, Anda dapat menambahkan:
```env
CHROME_EXECUTABLE_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
```

### 3. Jalankan Development Server

```bash
npm run dev
```

Buka **`http://localhost:3001`** di browser Anda.

### 4. Build Produksi

```bash
npx tsc --noEmit
npm run build
npm run start
```

---

## Deploy di Vercel

Aplikasi ini telah dikonfigurasi agar berjalan mulus di **Vercel Serverless Functions**:
- Menggunakan `@sparticuz/chromium` sebagai fallback otomatis ketika browser lokal tidak tersedia di environment Linux serverless.
- `next.config.ts` sudah menyertakan `serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"]` dan `outputFileTracingIncludes` untuk folder `src/templates/**/*`, `public/sts-stamp.png`, serta binary `@sparticuz/chromium/bin/**/*`.
- Pastikan environment variable `GROQ_API_KEY` sudah diisi di **Project Settings → Environment Variables** pada dashboard Vercel.

---

<div align="center">
  <sub>Dikembangkan untuk operasional <strong>CV. Surya Terang Sejahtera</strong></sub>
</div>
