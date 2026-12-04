import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import handlebars from 'handlebars';
import puppeteer from 'puppeteer-core';
import { ExtractedDocumentSchema } from '@/lib/schema';

export const maxDuration = 60;

// Helper to locate local Chrome / Edge executable for local dev (Windows / macOS)
function getLocalChromeExecutablePath() {
  if (process.env.CHROME_EXECUTABLE_PATH) {
    // @ts-ignore
    if (fs.existsSync(/*turbopackIgnore: true*/ process.env.CHROME_EXECUTABLE_PATH)) {
      return process.env.CHROME_EXECUTABLE_PATH;
    }
  }
  const paths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  for (const p of paths) {
    // @ts-ignore
    if (fs.existsSync(/*turbopackIgnore: true*/ p)) return p;
  }
  return undefined;
}

async function launchBrowser() {
  const localPath = getLocalChromeExecutablePath();
  if (localPath) {
    return puppeteer.launch({
      executablePath: localPath,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: true,
    });
  }

  // Serverless / Linux production fallback (Vercel) using @sparticuz/chromium
  const chromium = (await import('@sparticuz/chromium')).default;
  const executablePath = await chromium.executablePath();
  return puppeteer.launch({
    args: chromium.args,
    executablePath,
    headless: true,
  });
}

// Indonesian Terbilang helper
function angkaKeTerbilang(nilai: number): string {
  const bilangan = [
    '', 'satu', 'dua', 'tiga', 'empat', 'lima',
    'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'
  ];

  nilai = Math.floor(Math.abs(nilai));
  if (nilai < 12) {
    return bilangan[nilai];
  } else if (nilai < 20) {
    return angkaKeTerbilang(nilai - 10) + ' belas';
  } else if (nilai < 100) {
    return angkaKeTerbilang(Math.floor(nilai / 10)) + ' puluh' + (nilai % 10 !== 0 ? ' ' + bilangan[nilai % 10] : '');
  } else if (nilai < 200) {
    return 'seratus' + (nilai - 100 !== 0 ? ' ' + angkaKeTerbilang(nilai - 100) : '');
  } else if (nilai < 1000) {
    return angkaKeTerbilang(Math.floor(nilai / 100)) + ' ratus' + (nilai % 100 !== 0 ? ' ' + angkaKeTerbilang(nilai % 100) : '');
  } else if (nilai < 2000) {
    return 'seribu' + (nilai - 1000 !== 0 ? ' ' + angkaKeTerbilang(nilai - 1000) : '');
  } else if (nilai < 1000000) {
    return angkaKeTerbilang(Math.floor(nilai / 1000)) + ' ribu' + (nilai % 1000 !== 0 ? ' ' + angkaKeTerbilang(nilai % 1000) : '');
  } else if (nilai < 1000000000) {
    return angkaKeTerbilang(Math.floor(nilai / 1000000)) + ' juta' + (nilai % 1000000 !== 0 ? ' ' + angkaKeTerbilang(nilai % 1000000) : '');
  } else if (nilai < 1000000000000) {
    return angkaKeTerbilang(Math.floor(nilai / 1000000000)) + ' milyar' + (nilai % 1000000000 !== 0 ? ' ' + angkaKeTerbilang(nilai % 1000000000) : '');
  } else {
    return angkaKeTerbilang(Math.floor(nilai / 1000000000000)) + ' triliun' + (nilai % 1000000000000 !== 0 ? ' ' + angkaKeTerbilang(nilai % 1000000000000) : '');
  }
}

function toTitleCaseWords(str: string): string {
  if (!str) return '';
  return str.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function generateIndonesianDateSpellout(dateStr: string): { dayName: string; dayText: string; monthText: string; yearText: string } {
  const indonesianDays = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const indonesianMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const monthNumbers = ['Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas', 'Dua Belas'];
  
  let d = 1, m = 1, y = 2026;
  const match = String(dateStr).match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (match) {
    d = parseInt(match[1], 10);
    const mIdx = indonesianMonths.findIndex(im => im.toLowerCase() === match[2].toLowerCase());
    m = mIdx !== -1 ? mIdx + 1 : 1;
    y = parseInt(match[3], 10);
  } else {
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      d = parsed.getDate();
      m = parsed.getMonth() + 1;
      y = parsed.getFullYear();
    }
  }

  const dt = new Date(y, m - 1, d);
  const dayName = indonesianDays[dt.getDay()] || 'Senin';
  const dayText = toTitleCaseWords(angkaKeTerbilang(d));
  const monthText = monthNumbers[m - 1] || 'Satu';
  const yearText = toTitleCaseWords(angkaKeTerbilang(y));

  return { dayName, dayText, monthText, yearText };
}

// Register Handlebars helpers once
let helpersRegistered = false;
function registerHelpers() {
  if (helpersRegistered) return;

  handlebars.registerHelper('formatRupiah', function (value) {
    if (value === undefined || value === null || value === '') return '0';
    const num = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]+/g, '')) : value;
    if (isNaN(num)) return String(value);
    return new Intl.NumberFormat('id-ID', {
      maximumFractionDigits: 0,
    }).format(num);
  });

  handlebars.registerHelper('terbilangHelper', function (value) {
    const num = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]+/g, '')) : value;
    if (!num || isNaN(num)) return 'nol rupiah';
    return (angkaKeTerbilang(num) + ' rupiah').trim();
  });

  handlebars.registerHelper('terbilangRupiahTitleCase', function (value) {
    const num = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]+/g, '')) : value;
    if (!num || isNaN(num)) return 'Nol Rupiah';
    return toTitleCaseWords(angkaKeTerbilang(num) + ' rupiah');
  });

  handlebars.registerHelper('toTitleCase', function (value) {
    return toTitleCaseWords(String(value));
  });

  handlebars.registerHelper('inc', function (value) {
    return (parseInt(value, 10) || 0) + 1;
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

  helpersRegistered = true;
}

// Auto-parse multiline specifications into subComponents and row-by-row specs if not already structured
function autoParseSpecification(rawText: string) {
  if (!rawText || !rawText.includes(':')) return null;
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const subComponents: Array<{ name: string; qty: string; specs: Array<{ label: string; value: string }> }> = [];
  let currentComp = { name: '', qty: '', specs: [] as Array<{ label: string; value: string }> };

  for (const line of lines) {
    if (line.includes(':')) {
      const idx = line.indexOf(':');
      let label = line.slice(0, idx).trim().replace(/^[-*•\d+.]\s*/, '');
      let value = line.slice(idx + 1).trim();
      if (!currentComp.name && subComponents.length === 0) {
        currentComp = { name: '', qty: '', specs: [] };
        subComponents.push(currentComp);
      }
      currentComp.specs.push({ label, value });
    } else {
      // Sub-assembly header line like "CENTRIFUGAL FAN"
      const name = line.replace(/^[-*•]\s*/, '').trim();
      currentComp = { name, qty: '', specs: [] };
      subComponents.push(currentComp);
    }
  }

  const valid = subComponents.filter((c) => c.name || c.specs.length > 0);
  return valid.length > 0 ? valid : null;
}

export async function POST(req: Request) {
  try {
    registerHelpers();

    const body = await req.json();
    
    // Provide safe defaults for optional document fields and items
    const sanitizedBody = {
      titleQuotation: '',
      clientAddress: '',
      clientAttn: '',
      clientPhone: '',
      clientEmail: '',
      clientCc: '',
      note: '',
      leadTime: '',
      paymentTerms: '',
      nonPpn: true,
      includeBriAccount: Boolean(body?.includeBriAccount ?? false),
      includeNote: body?.includeNote !== undefined ? Boolean(body.includeNote) : Boolean(body?.note && body.note.trim()),
      includeLeadTime: body?.includeLeadTime !== undefined ? Boolean(body.includeLeadTime) : Boolean(body?.leadTime && body.leadTime.trim()),
      poNumber: '',
      terbilang: '',
      pph23: 0,
      invoicePaymentMode: body?.invoicePaymentMode || (body?.isDpInvoice ? 'DP' : 'NORMAL'),
      isDpInvoice: false,
      dpPercent: 0,
      downPayment: 0,
      remainingPayment: 0,
      baType: body?.baType || 'PENYELESAIAN',
      baCompletionDate: body?.baCompletionDate || '',
      baDpPercent: body?.baDpPercent || '',
      baPoDate: body?.baPoDate || '',
      baDateSpellout: body?.baDateSpellout || '',
      ...body,
      items: Array.isArray(body?.items)
        ? body.items.map((item: any, idx: number) => ({
            itemNo: String(item.itemNo ?? idx + 1),
            description: String(item.description ?? ''),
            specification: String(item.specification ?? ''),
            subComponents: Array.isArray(item.subComponents) ? item.subComponents : [],
            qty: String(item.qty ?? ''),
            unitPrice: Number(item.unitPrice ?? 0),
            subTotal: Number(item.subTotal ?? 0),
          }))
        : [],
    };

    // Validate input data against enhanced schema
    const parsedData = ExtractedDocumentSchema.safeParse(sanitizedBody);
    if (!parsedData.success) {
      return NextResponse.json({ error: 'Invalid data format', details: parsedData.error }, { status: 400 });
    }
    
    const data: any = { ...parsedData.data };

    const itemsSum = Array.isArray(data.items)
      ? data.items.reduce((acc: number, it: any) => acc + (Number(it.subTotal) || 0), 0)
      : 0;

    if (data.docType === 'INVOICE') {
      const mode = data.invoicePaymentMode || (data.isDpInvoice ? 'DP' : 'NORMAL');
      const baseSubTotal = itemsSum > 0 ? itemsSum : data.totalAmount;
      const effectiveDpPercent = data.dpPercent && data.dpPercent > 0 ? data.dpPercent : 40;
      const dpAmount =
        data.downPayment && data.downPayment > 0
          ? data.downPayment
          : Math.round(baseSubTotal * (effectiveDpPercent / 100));
      const remAmount =
        data.remainingPayment && data.remainingPayment > 0
          ? data.remainingPayment
          : Math.max(0, baseSubTotal - dpAmount);

      if (mode === 'DP') {
        data.isDpInvoice = true;
        data.isPelunasanInvoice = false;
        data.subTotalAmount = baseSubTotal;
        data.dpAmount = dpAmount;
        data.dpLabel = `DP ${effectiveDpPercent}%`;
        data.payableAmount = dpAmount;
      } else if (mode === 'PELUNASAN') {
        data.isDpInvoice = false;
        data.isPelunasanInvoice = true;
        data.subTotalAmount = baseSubTotal;
        data.dpAmount = dpAmount;
        data.dpLabel = `DP ${effectiveDpPercent} %`;
        data.remainingAmount = remAmount;
        data.payableAmount = remAmount;
      } else if (data.pph23 && data.pph23 > 0) {
        data.isDpInvoice = false;
        data.isPelunasanInvoice = false;
        data.subTotalAmount = itemsSum > 0 ? itemsSum : (data.totalAmount + data.pph23);
        data.payableAmount = data.totalAmount;
      } else {
        data.isDpInvoice = false;
        data.isPelunasanInvoice = false;
        data.subTotalAmount = data.totalAmount;
        data.payableAmount = data.totalAmount;
      }
    } else if (data.pph23 && data.pph23 > 0) {
      data.subTotalAmount = itemsSum > 0 ? itemsSum : (data.totalAmount + data.pph23);
      data.payableAmount = data.totalAmount;
    } else {
      data.subTotalAmount = data.totalAmount;
      data.payableAmount = data.totalAmount;
    }

    // Auto-parse multiline specifications into row-by-row specs if subComponents is empty
    if (data.docType === 'PENAWARAN' && Array.isArray(data.items)) {
      data.items = data.items.map((item: any) => {
        if ((!item.subComponents || item.subComponents.length === 0) && item.specification && item.specification.includes(':')) {
          const parsed = autoParseSpecification(item.specification);
          if (parsed) {
            return {
              ...item,
              subComponents: parsed,
              specification: '',
            };
          }
        }
        return item;
      });
    }

    // Prepare Berita Acara specific metadata (DP vs Penyelesaian Pekerjaan)
    if (data.docType === 'BERITA_ACARA') {
      data.isBaDp = data.baType === 'DP' || data.baType === 'BA_DP' || (data.docNumber && data.docNumber.toUpperCase().includes('BA-DP'));
      data.docTitle = data.isBaDp ? 'Berita Acara Pembayaran DP' : 'Berita Acara Penyelesaian Pekerjaan';
      data.dateSpellout = generateIndonesianDateSpellout(data.date);
    }

    // Embed STS stamp as base64 data URI if available (excluded for INVOICE to allow physical meterai & wet ink signature)
    const stampPath = path.join(process.cwd(), 'public', 'sts-stamp.png');
    if (fs.existsSync(stampPath) && data.docType !== 'INVOICE') {
      const stampBuffer = fs.readFileSync(stampPath);
      data.stampBase64 = `data:image/png;base64,${stampBuffer.toString('base64')}`;
    }

    // Map docType to template file
    const templatesMap: Record<string, string> = {
      INVOICE: 'invoice.html',
      PO: 'po.html',
      BERITA_ACARA: 'berita-acara.html',
      PENAWARAN: 'penawaran.html',
    };

    const templateFileName = templatesMap[data.docType];
    if (!templateFileName) {
      return NextResponse.json({ error: 'Unsupported document type' }, { status: 400 });
    }

    const templatePath = path.join(process.cwd(), 'src', 'templates', templateFileName);
    const templateHtml = fs.readFileSync(templatePath, 'utf8');

    // Compile template using Handlebars
    const template = handlebars.compile(templateHtml);
    const htmlContent = template(data);

    // Launch puppeteer (local Chrome/Edge in dev, @sparticuz/chromium on Vercel)
    let browser;
    let pdfBuffer;
    try {
      browser = await launchBrowser();
      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });

      // Generate PDF with standard A4 margins matching Word
      pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' }
      });
    } finally {
      if (browser) {
        await browser.close();
      }
    }

    // Return PDF to client
    const safeDocNumber = (data.docNumber || 'doc').replace(/[\/\\:*?"<>|]/g, '_');
    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${data.docType}_${safeDocNumber}.pdf"`,
      },
    });
  } catch (error: any) {
    console.error('PDF generation error:', error);
    return NextResponse.json({ 
      error: 'Failed to generate PDF',
      details: error?.message || String(error)
    }, { status: 500 });
  }
}
