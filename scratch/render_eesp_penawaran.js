const fs = require('fs');
const path = require('path');
const handlebars = require('handlebars');
const puppeteer = require('puppeteer-core');

function getChromeExecutablePath() {
  const paths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of paths) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function registerHelpers() {
  handlebars.registerHelper('formatRupiah', function (value) {
    if (value === undefined || value === null || value === '' || value === 0) return '';
    const num = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]+/g, '')) : value;
    if (isNaN(num) || num === 0) return '';
    return new Intl.NumberFormat('id-ID', {
      maximumFractionDigits: 0,
    }).format(num);
  });

  handlebars.registerHelper('splitLines', function (text) {
    if (!text) return [];
    return text.split(/\r?\n/).map(l => l.trim().replace(/^[-*•]\s*/, '')).filter(Boolean);
  });

  handlebars.registerHelper('nl2br', function (text) {
    if (!text) return '';
    return new handlebars.SafeString(String(text).replace(/\r?\n/g, '<br/>'));
  });
}

async function renderEespPenawaranRevisi() {
  registerHelpers();

  const templatePath = path.join(process.cwd(), 'src', 'templates', 'penawaran.html');
  const templateHtml = fs.readFileSync(templatePath, 'utf8');
  const template = handlebars.compile(templateHtml);

  // STS official round stamp
  const stampPath = path.join(process.cwd(), 'public', 'sts-stamp.png');
  let stampBase64 = '';
  if (fs.existsSync(stampPath)) {
    const stampBuffer = fs.readFileSync(stampPath);
    stampBase64 = `data:image/png;base64,${stampBuffer.toString('base64')}`;
  }

  const data = {
    docType: 'PENAWARAN',
    docNumber: 'STS/SPH/SSG/02/12/26',
    date: '02 Desember 2026',
    clientName: 'PT. Eco Energi Solusindo Persada',
    clientAddress: 'Ruko River View, Jl. Basudewo No.1, Bulustalan,\nKec. Semarang Sel., Kota Semarang, Jawa Tengah 50245',
    titleQuotation: 'Pembuatan Baru Casing Wet Scrubber',
    clientAttn: 'Bp. Hadi',
    clientPhone: '-',
    clientEmail: '-',
    clientCc: 'Pimpinan',
    leadTime: '30 Hari',
    paymentTerms: '40% DP, 60% setelah selesai pekerjaan',
    note: '- Pompa, Bak water circulated & pipa join oleh pihak PT. EESP\n- Delivery oleh pihak PT. EESP',
    nonPpn: true,
    includeBriAccount: false,
    includeLeadTime: true,
    includeNote: true,
    totalAmount: 185000000,
    terbilang: 'Seratus Delapan Puluh Lima Juta Rupiah',
    stampBase64: stampBase64,
    items: [
      {
        itemNo: '1',
        description: 'WET SCRUBBER',
        specification: '',
        qty: '1 Unit',
        unitPrice: 160000000,
        subTotal: 160000000,
        subComponents: [
          {
            name: 'Dimension',
            qty: '',
            specs: [
              { label: 'Dimension', value: 'Φ 1600 x H. 6000 mm' }
            ]
          },
          {
            name: 'Material & Construction',
            qty: '',
            specs: [
              { label: 'Casing / Shell', value: 'Mild Steel 6 mm' },
              { label: 'Frame Kaki Scrubber', value: 'UNP 140' },
              { label: 'Deck / Catwalk', value: 'UNP 100, Plat Bordes 3 mm' },
              { label: 'Handrail', value: 'Pipa Handrail 1" & 3/4"' }
            ]
          },
          {
            name: 'Media Scrubber',
            qty: '',
            specs: [
              { label: 'Packing Media', value: 'Tellerette Packing' },
              { label: 'Mist Eliminator', value: 'Demister Pad' }
            ]
          }
        ]
      },
      {
        itemNo: '2',
        description: 'DUCTING JOIN SCRUBBER TO FAN',
        specification: '',
        qty: '1 Lot',
        unitPrice: 25000000,
        subTotal: 25000000,
        subComponents: [
          {
            name: 'Spesifikasi',
            qty: '',
            specs: [
              { label: 'Dimension', value: 'Φ 400 x 6000 x 3 mm' },
              { label: 'Material', value: 'Mild Steel' }
            ]
          }
        ]
      }
    ]
  };

  const html = template(data);

  const browser = await puppeteer.launch({
    executablePath: getChromeExecutablePath(),
    args: ['--no-sandbox'],
    headless: true,
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 850, height: 1100, deviceScaleFactor: 2 });
  await page.setContent(html, { waitUntil: 'domcontentloaded' });

  const artifactDir = 'C:\\Users\\Ragil\\.gemini\\antigravity\\brain\\937be5a6-30b0-45f6-ac14-f42e80164fa1';
  const outPng = path.join(artifactDir, 'preview_penawaran_pt_eesp_revisi.png');
  const outPdf = path.join(artifactDir, 'penawaran_pt_eesp_revisi.pdf');

  await page.screenshot({ path: outPng, fullPage: true });
  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' }
  });
  fs.writeFileSync(outPdf, pdfBuffer);

  await browser.close();
  console.log('Saved PDF to:', outPdf);
  console.log('Saved PNG to:', outPng);
}

renderEespPenawaranRevisi().catch(console.error);
