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

  handlebars.registerHelper('formatQty', function (qty) {
    if (!qty) return '';
    const match = String(qty).match(/^([\d.,]+)\s*(.*)$/);
    if (match) {
      const num = parseFloat(match[1].replace(',', '.'));
      if (!isNaN(num)) {
        return `${num.toFixed(2)}  ${match[2]}`.trim();
      }
    }
    return qty;
  });

  handlebars.registerHelper('nl2br', function (text) {
    if (!text) return '';
    return new handlebars.SafeString(
      handlebars.escapeExpression(String(text)).replace(/\r?\n/g, '<br/>')
    );
  });

  handlebars.registerHelper('inc', function (value) {
    return (parseInt(value, 10) || 0) + 1;
  });

  handlebars.registerHelper('terbilangHelper', function () {
    return 'tujuh puluh empat juta rupiah';
  });
}

async function renderEespInvoiceDp() {
  registerHelpers();

  const templatePath = path.join(process.cwd(), 'src', 'templates', 'invoice.html');
  const templateSource = fs.readFileSync(templatePath, 'utf8');
  const template = handlebars.compile(templateSource);

  const data = {
    docType: 'INVOICE',
    docNumber: '038/STS/INV/XII/2026',
    date: '03 Desember 2026',
    clientName: 'PT. Eco Energy Solusindo Prima',
    clientAddress: 'Ruko River View No. 1, Jl. Basudewo, Bulustalan\nSemarang Selatan, Kota Semarang, Jawa Tengah 50245',
    poNumber: 'PO.005/EESP-SMG/XII/26',
    terbilang: 'tujuh puluh empat juta rupiah',
    isDpInvoice: true,
    dpLabel: 'DP 40%',
    subTotalAmount: 185000000,
    dpAmount: 74000000,
    payableAmount: 74000000,
    totalAmount: 185000000,
    includeBriAccount: false,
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
            specs: [{ label: 'Dimension', value: 'Φ 1600 x H. 6000 mm' }],
          },
          {
            name: 'Material & Construction',
            qty: '',
            specs: [
              { label: 'Casing / Shell', value: 'Mild Steel 6 mm' },
              { label: 'Frame Kaki Scrubber', value: 'UNP 140' },
              { label: 'Deck / Catwalk', value: 'UNP 100, Plat Bordes 3 mm' },
              { label: 'Handrail', value: 'Pipa Handrail 1" & 3/4"' },
            ],
          },
          {
            name: 'Media Scrubber',
            qty: '',
            specs: [
              { label: 'Packing Media', value: 'Tellerette Packing' },
              { label: 'Mist Eliminator', value: 'Demister Pad' },
            ],
          },
        ],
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
              { label: 'Material', value: 'Mild Steel' },
            ],
          },
        ],
      },
    ],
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
  const outPng = path.join(artifactDir, 'preview_invoice_dp_40_pt_eesp.png');
  const outPdf = path.join(artifactDir, 'invoice_dp_40_pt_eesp.pdf');

  await page.screenshot({ path: outPng, fullPage: true });
  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '10mm', right: '12mm', bottom: '10mm', left: '12mm' }
  });
  fs.writeFileSync(outPdf, pdfBuffer);

  await browser.close();
  console.log('Successfully generated EESP Invoice DP PDF:', outPdf);
  console.log('Successfully generated EESP Invoice DP PNG:', outPng);
}

renderEespInvoiceDp().catch(console.error);
