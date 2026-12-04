"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Download,
  FileCheck2,
  FileText,
  ListPlus,
  Loader2,
  Plus,
  ReceiptText,
  Sparkles,
  Trash2,
  UploadCloud,
  Wand2,
  X,
} from "lucide-react";

import { ExtractedDocumentSchema, ExtractedDocument } from "@/lib/schema";
import { SAMPLE_PRESETS, SamplePreset } from "@/lib/sample-presets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type DocTypeOption = ExtractedDocument["docType"];
type PresetCategory = SamplePreset["category"];

interface NoticeState {
  type: "success" | "error";
  message: string;
}

const DOC_TYPE_TABS: Array<{ value: DocTypeOption; label: string; shortLabel: string }> = [
  { value: "PENAWARAN", label: "Penawaran Harga", shortLabel: "Penawaran" },
  { value: "INVOICE", label: "Invoice", shortLabel: "Invoice" },
  { value: "BERITA_ACARA", label: "Berita Acara", shortLabel: "Berita Acara" },
  { value: "PO", label: "Purchase Order", shortLabel: "PO" },
];

const PRESET_CATEGORIES: Array<{ value: PresetCategory; label: string }> = [
  { value: "PENAWARAN", label: "Penawaran" },
  { value: "INVOICE", label: "Invoice" },
  { value: "BERITA_ACARA", label: "Berita Acara" },
];

function formatIdr(amount: number | undefined): string {
  const num = Number(amount);
  if (!num || Number.isNaN(num)) return "Rp 0";
  return "Rp " + new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(num);
}

export function DocumentWorkspace() {
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState("Mengekstrak data...");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Record<number, boolean>>({ 0: true });
  const [activePresetTab, setActivePresetTab] = useState<PresetCategory>("PENAWARAN");
  const [activePresetId, setActivePresetId] = useState<string | null>("dust-collector");
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [renderKey, setRenderKey] = useState(0);

  const initialPreset = SAMPLE_PRESETS.find((p) => p.id === "dust-collector")?.data;

  const form = useForm<ExtractedDocument>({
    resolver: zodResolver(ExtractedDocumentSchema),
    defaultValues: initialPreset || {
      docType: "PENAWARAN",
      docNumber: "STS/SPH/SSG/09/10/26",
      date: "09 Oktober 2026",
      clientName: "PT. Maju Bersama",
      clientAddress: "",
      titleQuotation: "Pembuatan Baru Dust Collector",
      clientAttn: "Ibu Giacinta",
      clientPhone: "",
      clientEmail: "",
      clientCc: "",
      leadTime: "1 Bulan",
      paymentTerms: "40% DP, 60% setelah selesai pekerjaan",
      note: "",
      nonPpn: true,
      includeBriAccount: false,
      includeNote: false,
      includeLeadTime: true,
      poNumber: "",
      terbilang: "",
      pph23: 0,
      invoicePaymentMode: "NORMAL",
      isDpInvoice: false,
      dpPercent: 0,
      downPayment: 0,
      remainingPayment: 0,
      baType: "PENYELESAIAN",
      baCompletionDate: "",
      baDpPercent: "",
      baPoDate: "",
      baDateSpellout: "",
      totalAmount: 320000000,
      items: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const docType = form.watch("docType");
  const clientName = form.watch("clientName");
  const docNumber = form.watch("docNumber");
  const totalAmount = form.watch("totalAmount");
  const pph23 = form.watch("pph23");
  const invoicePaymentMode = form.watch("invoicePaymentMode") || "NORMAL";
  const isDpInvoice = form.watch("isDpInvoice");
  const dpPercent = form.watch("dpPercent");
  const downPayment = form.watch("downPayment");
  const remainingPayment = form.watch("remainingPayment");
  const baType = form.watch("baType");

  const getBaseInvoiceTotal = () => {
    const items = form.getValues("items") || [];
    const itemsSum = items.reduce((acc, it) => acc + (Number(it.subTotal) || 0), 0);
    return itemsSum > 0 ? itemsSum : Number(form.getValues("totalAmount")) || 0;
  };

  const applyInvoicePaymentMode = (mode: "NORMAL" | "DP" | "PELUNASAN", percentOverride?: number) => {
    form.setValue("invoicePaymentMode", mode, { shouldDirty: true });
    form.setValue("isDpInvoice", mode === "DP", { shouldDirty: true });

    if (mode === "NORMAL") {
      form.setValue("dpPercent", 0, { shouldDirty: true });
      form.setValue("downPayment", 0, { shouldDirty: true });
      form.setValue("remainingPayment", 0, { shouldDirty: true });
      return;
    }

    const currentPct = Number(form.getValues("dpPercent"));
    const effectivePct =
      percentOverride !== undefined
        ? percentOverride
        : currentPct > 0
        ? currentPct
        : 40;
    const baseTotal = getBaseInvoiceTotal();
    const dpAmount = Math.round(baseTotal * (effectivePct / 100));
    const remAmount = Math.max(0, baseTotal - dpAmount);

    form.setValue("dpPercent", effectivePct, { shouldDirty: true });
    form.setValue("downPayment", dpAmount, { shouldDirty: true });
    form.setValue("remainingPayment", remAmount, { shouldDirty: true });
    form.setValue("terbilang", "", { shouldDirty: true });
  };

  const toggleExpand = (index: number) => {
    setExpandedItems((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const updateItems = (updater: (items: ExtractedDocument["items"]) => void) => {
    const currentItems = structuredClone(form.getValues("items") || []);
    updater(currentItems);
    form.setValue("items", currentItems, { shouldDirty: true, shouldTouch: true });
    setRenderKey((k) => k + 1);
  };

  const addSubComponent = (itemIndex: number) => {
    updateItems((items) => {
      const item = items[itemIndex];
      if (!item) return;
      item.subComponents = item.subComponents || [];
      item.subComponents.push({
        name: "Sub-Komponen Baru",
        qty: "1 Set",
        specs: [{ label: "Type", value: "" }],
      });
    });
  };

  const removeSubComponent = (itemIndex: number, subIndex: number) => {
    updateItems((items) => {
      const subComps = items[itemIndex]?.subComponents;
      if (subComps) {
        subComps.splice(subIndex, 1);
      }
    });
  };

  const moveSubComponent = (itemIndex: number, subIndex: number, direction: "up" | "down") => {
    updateItems((items) => {
      const subComps = items[itemIndex]?.subComponents;
      if (!subComps) return;
      const targetIndex = direction === "up" ? subIndex - 1 : subIndex + 1;
      if (targetIndex < 0 || targetIndex >= subComps.length) return;
      const [moved] = subComps.splice(subIndex, 1);
      subComps.splice(targetIndex, 0, moved);
    });
  };

  const addSpecItem = (itemIndex: number, subIndex: number) => {
    updateItems((items) => {
      const sub = items[itemIndex]?.subComponents?.[subIndex];
      if (!sub) return;
      sub.specs = sub.specs || [];
      sub.specs.push({ label: "", value: "" });
    });
  };

  const removeSpecItem = (itemIndex: number, subIndex: number, specIndex: number) => {
    updateItems((items) => {
      const specs = items[itemIndex]?.subComponents?.[subIndex]?.specs;
      if (specs) {
        specs.splice(specIndex, 1);
      }
    });
  };

  const moveSpecItem = (itemIndex: number, subIndex: number, specIndex: number, direction: "up" | "down") => {
    updateItems((items) => {
      const specs = items[itemIndex]?.subComponents?.[subIndex]?.specs;
      if (!specs) return;
      const targetIndex = direction === "up" ? specIndex - 1 : specIndex + 1;
      if (targetIndex < 0 || targetIndex >= specs.length) return;
      const [moved] = specs.splice(specIndex, 1);
      specs.splice(targetIndex, 0, moved);
    });
  };

  const moveItem = (itemIndex: number, direction: "up" | "down") => {
    updateItems((items) => {
      const targetIndex = direction === "up" ? itemIndex - 1 : itemIndex + 1;
      if (targetIndex < 0 || targetIndex >= items.length) return;
      const [moved] = items.splice(itemIndex, 1);
      items.splice(targetIndex, 0, moved);
      items.forEach((it, idx) => {
        it.itemNo = String(idx + 1);
      });
    });
  };

  const parseTextToSpecs = (itemIndex: number) => {
    const text = form.getValues(`items.${itemIndex}.specification`);
    if (!text || !text.includes(":")) {
      setNotice({
        type: "error",
        message: "Masukkan teks spesifikasi dengan format 'Label : Nilai' per baris terlebih dahulu.",
      });
      return;
    }
    const lines = text
      .split(/\r?\n|;/)
      .map((l: string) => l.trim())
      .filter(Boolean);
    const subComponents: ExtractedDocument["items"][number]["subComponents"] = [];
    let currentComp = { name: "", qty: "", specs: [] as Array<{ label: string; value: string }> };

    for (const line of lines) {
      if (line.includes(":")) {
        const idx = line.indexOf(":");
        const label = line.slice(0, idx).trim().replace(/^[-*•\d+.]\s*/, "");
        const value = line.slice(idx + 1).trim();
        if (!currentComp.name && subComponents.length === 0) {
          currentComp = { name: "Spesifikasi Teknis", qty: "", specs: [] };
          subComponents.push(currentComp);
        }
        currentComp.specs.push({ label, value });
      } else {
        const name = line.replace(/^[-*•]\s*/, "").trim();
        currentComp = { name, qty: "", specs: [] };
        subComponents.push(currentComp);
      }
    }

    if (subComponents.length > 0) {
      updateItems((items) => {
        items[itemIndex].subComponents = subComponents;
        items[itemIndex].specification = "";
      });
      setNotice({
        type: "success",
        message: "Spesifikasi teks berhasil dikonversi menjadi baris tabel.",
      });
    }
  };

  const applyPreset = (preset: SamplePreset) => {
    form.reset(structuredClone(preset.data));
    const expanded: Record<number, boolean> = {};
    (preset.data.items || []).forEach((_, idx) => {
      expanded[idx] = true;
    });
    setExpandedItems(expanded);
    setActivePresetId(preset.id);
    setRenderKey((k) => k + 1);
    setNotice({
      type: "success",
      message: `Preset "${preset.label}" (${preset.client}) berhasil dimuat.`,
    });
  };

  const convertToInvoice = () => {
    const currentNum = form.getValues("docNumber") || "";
    const invNum =
      currentNum.replace(/^STS\/SPH\//i, "STS/INV/").replace(/^STS\/Q\//i, "STS/INV/") ||
      "STS/INV/2026/001";
    form.setValue("docType", "INVOICE");
    form.setValue("docNumber", invNum);
    if (!form.getValues("poNumber")) {
      form.setValue("poNumber", "-");
    }
    setActivePresetId(null);
    setRenderKey((k) => k + 1);
    setNotice({
      type: "success",
      message: `Dokumen dikonversi menjadi Invoice (${invNum}). Periksa detail PO & alamat sebelum mengunduh.`,
    });
  };

  const processUploadedFile = async (file: File) => {
    setNotice(null);
    setIsExtracting(true);
    setExtractStatus("Mengirim dokumen ke Groq Vision AI...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      setExtractStatus("Menganalisis tulisan tangan & tabel dengan Vision AI...");

      const response = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.details || data.error || "Gagal mengekstrak data");
      }

      form.reset({
        clientAddress: "",
        pph23: 0,
        invoicePaymentMode: "NORMAL",
        isDpInvoice: false,
        dpPercent: 0,
        baType: "PENYELESAIAN",
        baCompletionDate: "",
        baDpPercent: "",
        baPoDate: "",
        baDateSpellout: "",
        ...data,
      });

      const expanded: Record<number, boolean> = {};
      (data.items || []).forEach((_: unknown, idx: number) => {
        expanded[idx] = true;
      });
      setExpandedItems(expanded);
      setActivePresetId(null);
      setRenderKey((k) => k + 1);
      setNotice({
        type: "success",
        message: "Dokumen berhasil diekstrak oleh AI. Silakan periksa kembali seluruh rincian sebelum mengunduh PDF.",
      });
    } catch (error: unknown) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Silakan coba lagi.";
      setNotice({
        type: "error",
        message: `Error ekstraksi dokumen: ${message}`,
      });
    } finally {
      setIsExtracting(false);
      setExtractStatus("Mengekstrak data...");
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await processUploadedFile(file);
    event.target.value = "";
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isExtracting) return;
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice({
        type: "error",
        message: "Format file tidak didukung. Harap unggah gambar (PNG, JPG, WEBP).",
      });
      return;
    }
    await processUploadedFile(file);
  };

  const onSubmit = async (data: ExtractedDocument) => {
    setNotice(null);
    setIsGenerating(true);
    try {
      const response = await fetch("/api/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.details || errJson.error || "Failed to generate PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeNum = (data.docNumber || "document").replace(/[\/\\:*?"<>|]/g, "_");
      a.download = `${data.docType}_${safeNum}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setNotice({
        type: "success",
        message: `PDF resmi ${data.docType}_${safeNum}.pdf berhasil diunduh.`,
      });
    } catch (error: unknown) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Silakan coba lagi.";
      setNotice({
        type: "error",
        message: `Gagal menghasilkan PDF: ${message}`,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const activeTemplateName =
    docType === "PENAWARAN"
      ? "Penawaran Harga Resmi (format-quotation)"
      : docType === "INVOICE"
      ? "Invoice Resmi STS (Materai 10.000 Ready)"
      : docType === "BERITA_ACARA"
      ? baType === "DP"
        ? "Berita Acara Pembayaran DP + Stempel STS"
        : "Berita Acara Penyelesaian 100% + Stempel STS"
      : "Purchase Order (PO) CV. STS";

  const filteredPresets = SAMPLE_PRESETS.filter((p) => p.category === activePresetTab);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Skip Link for Keyboard Accessibility */}
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[#1f4e79] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Langsung ke area kerja dokumen
      </a>

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Brand Identity */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1f4e79] text-white font-bold text-sm tracking-wider shadow-xs"
              >
                STS
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-tight">
                  STS Doc Studio
                </h1>
                <p className="text-xs text-slate-500">
                  CV. Surya Terang Sejahtera • Generator Dokumen Resmi
                </p>
              </div>
            </div>

            {/* Mobile Primary CTA */}
            <Button
              type="submit"
              form="sts-doc-form"
              size="sm"
              disabled={isGenerating}
              className="md:hidden bg-[#1f4e79] hover:bg-[#173d60] text-white font-semibold"
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Download className="w-4 h-4 mr-1.5" /> PDF
                </>
              )}
            </Button>
          </div>

          {/* Document Type Segmented Switcher */}
          <nav aria-label="Pilih tipe dokumen" className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto">
            {DOC_TYPE_TABS.map((tab) => {
              const isActive = docType === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    form.setValue("docType", tab.value);
                    if (tab.value !== "PO") {
                      setActivePresetTab(tab.value);
                    }
                  }}
                  aria-pressed={isActive}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "bg-white text-[#1f4e79] shadow-xs ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                  }`}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </nav>

          {/* Desktop Primary CTA */}
          <div className="hidden md:flex items-center gap-2">
            <Button
              type="submit"
              form="sts-doc-form"
              disabled={isGenerating}
              className="bg-[#1f4e79] hover:bg-[#173d60] text-white font-semibold shadow-xs px-4"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memproses PDF...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" /> Download PDF Resmi
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Inline Status / Error Banner */}
      {notice && (
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-4">
          <div
            role={notice.type === "error" ? "alert" : "status"}
            className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
              notice.type === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-900"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {notice.type === "error" ? (
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
              )}
              <span>{notice.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup notifikasi"
              className="rounded p-1 hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Two-Column Workspace */}
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1">
        {/* Left Sidebar: AI Upload, Summary & Categorized Presets */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          {/* Card 1: AI Upload Dropzone */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2 text-slate-900">
                <Sparkles className="w-4 h-4 text-[#1f4e79]" />
                Scan Dokumen / Coretan (AI)
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Unggah foto coretan tangan, PO klien, atau surat penawaran untuk ekstraksi otomatis.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                  isDragging
                    ? "border-[#1f4e79] bg-blue-50/60"
                    : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
                }`}
              >
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  id="file-upload"
                  onChange={handleFileUpload}
                  disabled={isExtracting}
                />
                <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                  {isExtracting ? (
                    <>
                      <Loader2 className="w-9 h-9 text-[#1f4e79] animate-spin mb-2.5" />
                      <span className="text-sm font-semibold text-[#1f4e79] animate-pulse">
                        {extractStatus}
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center mb-2.5">
                        <UploadCloud className="w-5 h-5 text-[#1f4e79]" />
                      </div>
                      <span className="text-sm font-medium text-slate-800">
                        Klik atau seret foto ke sini
                      </span>
                      <span className="text-xs text-slate-500 mt-1">
                        Mendukung PNG, JPG hingga 10MB
                      </span>
                    </>
                  )}
                </label>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Live Summary */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2 text-slate-900">
                <FileCheck2 className="w-4 h-4 text-[#1f4e79]" />
                Ringkasan Dokumen
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-md bg-slate-50 border border-slate-200/80 p-3 space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Template Aktif</span>
                  <span className="font-semibold text-slate-800 text-right">{activeTemplateName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Klien</span>
                  <span className="font-medium text-slate-800 text-right truncate max-w-[180px]">
                    {clientName || "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">No. Dokumen</span>
                  <span className="font-mono text-slate-700 text-right truncate max-w-[180px]">
                    {docNumber || "-"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Jumlah Item</span>
                  <span className="font-semibold text-slate-800 tabular-nums">{fields.length} Item</span>
                </div>
                {docType === "INVOICE" && Number(pph23) > 0 && invoicePaymentMode === "NORMAL" && (
                  <div className="flex justify-between gap-2 text-amber-700">
                    <span>Potongan PPh 23</span>
                    <span className="font-semibold tabular-nums">- {formatIdr(pph23)}</span>
                  </div>
                )}
                {docType === "INVOICE" && invoicePaymentMode === "DP" && (
                  <div className="flex justify-between gap-2 text-[#1f4e79]">
                    <span>Tagihan DP ({dpPercent || 40}%)</span>
                    <span className="font-semibold tabular-nums">{formatIdr(downPayment)}</span>
                  </div>
                )}
                {docType === "INVOICE" && invoicePaymentMode === "PELUNASAN" && (
                  <>
                    <div className="flex justify-between gap-2 text-slate-600">
                      <span>Potongan DP ({dpPercent || 40}%)</span>
                      <span className="font-semibold tabular-nums">- {formatIdr(downPayment)}</span>
                    </div>
                    <div className="flex justify-between gap-2 text-[#1f4e79]">
                      <span>Sisa Total</span>
                      <span className="font-semibold tabular-nums">{formatIdr(remainingPayment)}</span>
                    </div>
                  </>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline gap-2">
                  <span className="font-semibold text-slate-700">
                    {docType === "INVOICE" && invoicePaymentMode !== "NORMAL" ? "Total PO" : "Grand Total"}
                  </span>
                  <span className="text-base font-bold text-[#1f4e79] tabular-nums">
                    {formatIdr(totalAmount)}
                  </span>
                </div>
              </div>

              {docType === "PENAWARAN" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={convertToInvoice}
                  className="w-full justify-center border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-[#1f4e79] font-semibold text-xs h-9"
                >
                  <ReceiptText className="w-3.5 h-3.5 mr-1.5" />
                  Konversi Penawaran ke Invoice
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Card 3: Categorized Presets */}
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2 text-slate-900">
                <ClipboardList className="w-4 h-4 text-[#1f4e79]" />
                Preset Dokumen Cepat
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Pilih contoh dokumen siap pakai untuk langsung diedit atau diunduh.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {PRESET_CATEGORIES.map((cat) => {
                  const count = SAMPLE_PRESETS.filter((p) => p.category === cat.value).length;
                  const isActive = activePresetTab === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setActivePresetTab(cat.value)}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? "bg-white text-[#1f4e79] shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1">
                {filteredPresets.map((preset) => {
                  const isSelected = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`w-full text-left rounded-md border px-3 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? "border-[#1f4e79] bg-blue-50/60 text-slate-900"
                          : "border-slate-200 bg-white hover:bg-slate-50 text-slate-800"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{preset.label}</div>
                        <div className="text-[11px] text-slate-500 truncate">{preset.client}</div>
                      </div>
                      {preset.badge && (
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200">
                          {preset.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </aside>

        {/* Main Editor Workspace */}
        <main id="main-workspace" className="lg:col-span-8">
          <Card className="border-slate-200 shadow-xs">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-lg font-bold text-slate-900">
                Editor Data Dokumen
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-500">
                Periksa dan sesuaikan detail sebelum mengunduh PDF format resmi CV. Surya Terang Sejahtera.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <form id="sts-doc-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-7">
                {/* Section 1: Informasi Umum */}
                <section className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1f4e79] text-[11px] font-bold text-white">
                      1
                    </span>
                    <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                      Informasi Umum
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <Label className="text-xs font-semibold text-slate-700">Tipe Dokumen</Label>
                        {docType === "PENAWARAN" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={convertToInvoice}
                            className="h-6 px-2 text-[11px] font-semibold text-[#1f4e79] bg-blue-50 hover:bg-blue-100 border border-blue-200 flex items-center gap-1 rounded"
                          >
                            <ReceiptText className="w-3 h-3" /> Jadikan Invoice
                          </Button>
                        )}
                      </div>
                      <Select
                        value={docType}
                        onValueChange={(val) => {
                          if (val) form.setValue("docType", val as DocTypeOption);
                        }}
                      >
                        <SelectTrigger className="bg-white">
                          <SelectValue placeholder="Pilih Tipe Dokumen" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PENAWARAN">Penawaran Harga (Quotation)</SelectItem>
                          <SelectItem value="INVOICE">Invoice</SelectItem>
                          <SelectItem value="BERITA_ACARA">Berita Acara</SelectItem>
                          <SelectItem value="PO">Purchase Order (PO)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">No. Dokumen</Label>
                      <Input {...form.register("docNumber")} placeholder="STS/SPH/SSG/09/10/26" />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Tanggal</Label>
                      <Input {...form.register("date")} placeholder="09 Oktober 2026" />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Nama Klien / Perusahaan (To)</Label>
                      <Input {...form.register("clientName")} placeholder="PT. Maju Bersama" />
                    </div>
                  </div>
                </section>

                {/* Section 2: Detail Khusus */}
                {docType === "PENAWARAN" && (
                  <section className="p-4 bg-blue-50/40 border border-blue-200/80 rounded-lg space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1f4e79] text-[11px] font-bold text-white">
                        2
                      </span>
                      <h2 className="text-xs font-bold text-[#1f4e79] uppercase tracking-wider">
                        Detail Khusus Penawaran Harga
                      </h2>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Judul / Subjek Penawaran (untuk &quot;...&quot;)
                      </Label>
                      <Input
                        {...form.register("titleQuotation")}
                        placeholder="Contoh: Pembuatan Baru Dust Collector"
                        className="bg-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Alamat Klien (Opsional - ditampilkan di bawah nama PT)
                      </Label>
                      <Input
                        {...form.register("clientAddress")}
                        placeholder="Kosongkan jika tidak perlu mencantumkan alamat"
                        className="bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">Attn (Penerima)</Label>
                        <Input {...form.register("clientAttn")} placeholder="Ibu Giacinta" className="bg-white" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">CC (Tembusan)</Label>
                        <Input {...form.register("clientCc")} placeholder="Kosongkan jika tidak ada" className="bg-white" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">Phone (Klien)</Label>
                        <Input {...form.register("clientPhone")} placeholder="-" className="bg-white" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">Email (Klien)</Label>
                        <Input {...form.register("clientEmail")} placeholder="-" className="bg-white" />
                      </div>
                    </div>

                    {/* Waktu Pengadaan & Catatan Checklist */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2 bg-white p-3 rounded-md border border-blue-100 shadow-2xs">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                          <label
                            htmlFor="includeLeadTime"
                            className="text-xs font-semibold text-slate-800 flex items-center gap-2 cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              id="includeLeadTime"
                              {...form.register("includeLeadTime")}
                              className="w-4 h-4 text-[#1f4e79] rounded border-slate-300 cursor-pointer"
                            />
                            <span>Waktu Pengadaan</span>
                          </label>
                          <span
                            className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${
                              form.watch("includeLeadTime")
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {form.watch("includeLeadTime") ? "Dimunculkan" : "Disembunyikan"}
                          </span>
                        </div>
                        <Input
                          {...form.register("leadTime")}
                          placeholder="Contoh: 1 Bulan / 30 Hari"
                          className="bg-white text-xs disabled:opacity-40"
                          disabled={!form.watch("includeLeadTime")}
                        />
                      </div>

                      <div className="space-y-2 bg-white p-3 rounded-md border border-blue-100 shadow-2xs">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                          <label
                            htmlFor="includeNote"
                            className="text-xs font-semibold text-slate-800 flex items-center gap-2 cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              id="includeNote"
                              {...form.register("includeNote")}
                              className="w-4 h-4 text-[#1f4e79] rounded border-slate-300 cursor-pointer"
                            />
                            <span>Catatan</span>
                          </label>
                          <span
                            className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${
                              form.watch("includeNote")
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {form.watch("includeNote") ? "Dimunculkan" : "Disembunyikan"}
                          </span>
                        </div>
                        <Input
                          {...form.register("note")}
                          placeholder="Catatan tambahan (contoh: Delivery oleh pihak...)"
                          className="bg-white text-xs disabled:opacity-40"
                          disabled={!form.watch("includeNote")}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Syarat Pembayaran</Label>
                      <Input
                        {...form.register("paymentTerms")}
                        placeholder="40% DP, 60% setelah selesai pekerjaan"
                        className="bg-white"
                      />
                    </div>

                    <div className="pt-2 border-t border-blue-200/60">
                      <div className="flex items-start space-x-2.5 bg-white p-3 rounded-md border border-blue-100">
                        <input
                          type="checkbox"
                          id="includeBriAccount"
                          {...form.register("includeBriAccount")}
                          className="w-4 h-4 mt-0.5 text-[#1f4e79] rounded border-slate-300 cursor-pointer"
                        />
                        <label
                          htmlFor="includeBriAccount"
                          className="text-xs text-slate-700 cursor-pointer select-none space-y-0.5"
                        >
                          <span className="font-semibold text-slate-900 block">
                            Tambahkan Rekening Bank BRI di Bawah Bank Permata
                          </span>
                          <span className="text-slate-500 block">
                            Menampilkan rekening tambahan: <strong className="text-slate-800">Agus Jumadi — BRI 3263-01-024013-53-3</strong>
                          </span>
                        </label>
                      </div>
                    </div>
                  </section>
                )}

                {docType === "INVOICE" && (
                  <section className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1f4e79] text-[11px] font-bold text-white">
                          2
                        </span>
                        <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Detail Khusus Invoice
                        </h2>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          invoicePaymentMode === "NORMAL"
                            ? "bg-slate-200/80 text-slate-700"
                            : "bg-blue-100 text-[#1f4e79]"
                        }`}
                      >
                        {invoicePaymentMode === "DP"
                          ? `Tagih DP ${dpPercent || 40}%`
                          : invoicePaymentMode === "PELUNASAN"
                          ? `Pelunasan (Sisa Total)`
                          : "Invoice Normal (100%)"}
                      </span>
                    </div>

                    {/* 3-Mode Jenis Pembayaran Invoice */}
                    <div className="bg-white border border-slate-200 rounded-md p-3 space-y-3">
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold text-slate-700">
                          Jenis Tagihan Invoice
                        </Label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
                          {[
                            { value: "NORMAL" as const, label: "Normal / Full (100%)" },
                            { value: "DP" as const, label: "Invoice DP (Tagih DP)" },
                            { value: "PELUNASAN" as const, label: "Pelunasan (Sisa Total)" },
                          ].map((opt) => {
                            const active = invoicePaymentMode === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => applyInvoicePaymentMode(opt.value)}
                                className={`py-1.5 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                  active
                                    ? "bg-white text-[#1f4e79] shadow-xs ring-1 ring-slate-200"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {invoicePaymentMode !== "NORMAL" && (
                        <div className="space-y-3 pt-2 border-t border-slate-100">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] text-slate-600">
                              {invoicePaymentMode === "DP"
                                ? "Menagih uang muka (DP) sebesar persentase dari Total PO."
                                : "Menagih sisa pelunasan setelah dikurangi DP yang sudah dibayar."}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {[30, 40, 50].map((pct) => (
                                <button
                                  key={pct}
                                  type="button"
                                  onClick={() => applyInvoicePaymentMode(invoicePaymentMode, pct)}
                                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                                    Number(dpPercent) === pct
                                      ? "bg-[#1f4e79] text-white border-[#1f4e79]"
                                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                                  }`}
                                >
                                  {pct}%
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <Label htmlFor="dpPercentInput" className="text-[11px] font-semibold text-slate-700">
                                Persentase DP (%)
                              </Label>
                              <Input
                                id="dpPercentInput"
                                type="number"
                                min={1}
                                max={100}
                                value={dpPercent || ""}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  applyInvoicePaymentMode(invoicePaymentMode, Number.isNaN(val) ? 0 : val);
                                }}
                                placeholder="40"
                                className="h-8 text-xs bg-white tabular-nums"
                              />
                            </div>
                            <div
                              className={`rounded px-3 py-1.5 flex flex-col justify-center border ${
                                invoicePaymentMode === "DP"
                                  ? "bg-blue-50/80 border-blue-200"
                                  : "bg-slate-50 border-slate-200"
                              }`}
                            >
                              <span className="text-[11px] text-slate-600">
                                {invoicePaymentMode === "DP"
                                  ? `Tagihan DP (${dpPercent || 40}%)`
                                  : `Potongan DP (${dpPercent || 40}%)`}
                              </span>
                              <span
                                className={`text-sm font-bold tabular-nums ${
                                  invoicePaymentMode === "DP" ? "text-[#1f4e79]" : "text-slate-800"
                                }`}
                              >
                                {invoicePaymentMode === "PELUNASAN" ? `- ${formatIdr(downPayment)}` : formatIdr(downPayment)}
                              </span>
                            </div>
                            <div
                              className={`rounded px-3 py-1.5 flex flex-col justify-center border ${
                                invoicePaymentMode === "PELUNASAN"
                                  ? "bg-blue-50/80 border-blue-200"
                                  : "bg-slate-50 border-slate-200"
                              }`}
                            >
                              <span className="text-[11px] text-slate-600">
                                {invoicePaymentMode === "PELUNASAN" ? "Sisa Total (Ditagih)" : "Sisa Pelunasan"}
                              </span>
                              <span
                                className={`text-sm font-bold tabular-nums ${
                                  invoicePaymentMode === "PELUNASAN" ? "text-[#1f4e79]" : "text-slate-800"
                                }`}
                              >
                                {formatIdr(remainingPayment)}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">PO Number</Label>
                        <Input {...form.register("poNumber")} placeholder="TMA-PO26100003" className="bg-white" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">
                          Terbilang (Opsional - otomatis jika kosong)
                        </Label>
                        <Input
                          {...form.register("terbilang")}
                          placeholder="delapan juta delapan ratus dua puluh ribu rupiah"
                          className="bg-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">
                        Alamat Klien (Ditampilkan di Invoice)
                      </Label>
                      <Input
                        {...form.register("clientAddress")}
                        placeholder="Jl. Orchard Avenue, Cluster Garden Hous Blok BG1 No.87, Grand Wisata, Bekasi"
                        className="bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">Potongan PPh 23 (Rp)</Label>
                        <Input
                          type="number"
                          {...form.register("pph23", { valueAsNumber: true })}
                          placeholder="0 jika tanpa PPh 23"
                          className="bg-white tabular-nums"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">Down Payment / DP (Rp)</Label>
                        <Input
                          type="number"
                          {...form.register("downPayment", { valueAsNumber: true })}
                          placeholder="0 jika pelunasan full"
                          className="bg-white tabular-nums"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">Sisa Pembayaran (Rp)</Label>
                        <Input
                          type="number"
                          {...form.register("remainingPayment", { valueAsNumber: true })}
                          placeholder="0 jika tidak ada sisa"
                          className="bg-white tabular-nums"
                        />
                      </div>
                    </div>
                  </section>
                )}

                {docType === "BERITA_ACARA" && (
                  <section className="p-4 bg-indigo-50/40 border border-indigo-200 rounded-lg space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1f4e79] text-[11px] font-bold text-white">
                          2
                        </span>
                        <h2 className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
                          Detail Khusus Berita Acara
                        </h2>
                      </div>
                      <span className="text-[11px] font-medium text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded">
                        Kop Resmi CV. STS + Stempel
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Jenis Berita Acara</Label>
                      <Select
                        value={baType || "PENYELESAIAN"}
                        onValueChange={(val) => {
                          if (val) form.setValue("baType", val);
                        }}
                      >
                        <SelectTrigger className="bg-white">
                          <SelectValue placeholder="Pilih Jenis Berita Acara" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PENYELESAIAN">
                            1. Berita Acara Penyelesaian Pekerjaan (Progress 100%)
                          </SelectItem>
                          <SelectItem value="DP">
                            2. Berita Acara Pembayaran DP (Down Payment)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">Nama Pekerjaan / Project</Label>
                        <Input
                          {...form.register("titleQuotation")}
                          placeholder="Ducting Inlet & Dumper / Screw Conveyor"
                          className="bg-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-slate-700">No. PO / Kontrak</Label>
                        <Input
                          {...form.register("poNumber")}
                          placeholder="073/PO/PC/11112025"
                          className="bg-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-700">Alamat Lengkap Perusahaan Klien</Label>
                      <Input
                        {...form.register("clientAddress")}
                        placeholder="Kawasan Industri MM2100, Cikarang Barat / Taman Tekno BSD"
                        className="bg-white"
                      />
                    </div>

                    {baType === "DP" ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-indigo-100">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-700">Persentase DP</Label>
                          <Input
                            {...form.register("baDpPercent")}
                            placeholder="40% (empat puluh persen)"
                            className="bg-white"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-700">Tanggal PO / Kontrak</Label>
                          <Input
                            {...form.register("baPoDate")}
                            placeholder="8 Mei"
                            className="bg-white"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-700">Nilai DP (Rp)</Label>
                          <Input
                            type="number"
                            {...form.register("downPayment", { valueAsNumber: true })}
                            placeholder="260000000"
                            className="bg-white tabular-nums"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-indigo-100">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-700">Tanggal Selesai Pekerjaan</Label>
                          <Input
                            {...form.register("baCompletionDate")}
                            placeholder="27 November 2025 (Opsional)"
                            className="bg-white"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-700">PIC / CC Klien</Label>
                          <Input
                            {...form.register("clientAttn")}
                            placeholder="Bpk. Riyadh"
                            className="bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* Section 3: Line Items & Specifications */}
                <section className="space-y-3">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1f4e79] text-[11px] font-bold text-white">
                        {docType === "PO" ? 2 : 3}
                      </span>
                      <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                        Daftar Item &amp; Spesifikasi Teknis
                      </h2>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        append({
                          itemNo: String(fields.length + 1),
                          description: "",
                          specification: "",
                          qty: "1 Set",
                          unitPrice: 0,
                          subTotal: 0,
                          subComponents: [],
                        })
                      }
                      className="h-8 text-xs font-semibold border-slate-300"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Tambah Item
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {fields.map((field, index) => {
                      const isExpanded = !!expandedItems[index];
                      const subComps = form.watch(`items.${index}.subComponents`) || [];

                      return (
                        <div key={field.id} className="border border-slate-200 rounded-lg p-3.5 bg-white space-y-3 shadow-2xs">
                          <div className="grid grid-cols-12 gap-2 items-center">
                            <div className="col-span-2 sm:col-span-1">
                              <Label className="text-[11px] text-slate-500">No</Label>
                              <Input
                                {...form.register(`items.${index}.itemNo`)}
                                className="h-8 text-center text-xs tabular-nums"
                              />
                            </div>
                            <div className="col-span-10 sm:col-span-4">
                              <Label className="text-[11px] text-slate-500">Description</Label>
                              <Input
                                {...form.register(`items.${index}.description`)}
                                placeholder="Dust Collector Unit 1"
                                className="h-8 text-xs font-medium"
                              />
                            </div>
                            <div className="col-span-3 sm:col-span-1">
                              <Label className="text-[11px] text-slate-500">Q&apos;ty</Label>
                              <Input
                                {...form.register(`items.${index}.qty`)}
                                placeholder="1 Set"
                                className="h-8 text-xs text-center"
                              />
                            </div>
                            <div className="col-span-4 sm:col-span-2">
                              <Label className="text-[11px] text-slate-500">Price/Unit (Rp)</Label>
                              <Input
                                type="number"
                                placeholder="0"
                                {...form.register(`items.${index}.unitPrice`, { valueAsNumber: true })}
                                className="h-8 text-xs text-right font-medium tabular-nums"
                              />
                            </div>
                            <div className="col-span-5 sm:col-span-2">
                              <Label className="text-[11px] text-slate-500">Total Price (Rp)</Label>
                              <Input
                                type="number"
                                {...form.register(`items.${index}.subTotal`, { valueAsNumber: true })}
                                className="h-8 text-xs text-right font-bold tabular-nums"
                              />
                            </div>
                            <div className="col-span-12 sm:col-span-2 flex justify-end items-center gap-1 sm:pt-4">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={index === 0}
                                className="h-8 w-8 p-0 text-slate-400 hover:text-[#1f4e79] disabled:opacity-25"
                                onClick={() => moveItem(index, "up")}
                                title="Geser item ke atas"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={index === fields.length - 1}
                                className="h-8 w-8 p-0 text-slate-400 hover:text-[#1f4e79] disabled:opacity-25"
                                onClick={() => moveItem(index, "down")}
                                title="Geser item ke bawah"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-slate-500 hover:text-slate-800"
                                onClick={() => toggleExpand(index)}
                                title={isExpanded ? "Tutup rincian" : "Buka rincian"}
                              >
                                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                                onClick={() => remove(index)}
                                title="Hapus item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="border-t border-slate-100 pt-3 mt-2 bg-slate-50/70 p-3 rounded-md space-y-4">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap justify-between items-center gap-2">
                                  <Label className="text-xs font-semibold text-slate-700">
                                    Spesifikasi Teks / Input Cepat (Tekan Enter untuk ganti baris)
                                  </Label>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs flex items-center gap-1 text-[#1f4e79] border-blue-200 bg-blue-50/70 hover:bg-blue-100/70"
                                    onClick={() => parseTextToSpecs(index)}
                                  >
                                    <Wand2 className="w-3.5 h-3.5" /> Konversi ke Baris Tabel
                                  </Button>
                                </div>
                                <textarea
                                  rows={4}
                                  {...form.register(`items.${index}.specification`)}
                                  placeholder={"Contoh (tekan Enter untuk ganti baris):\nDimension : Ø 400 x 6000 x 3 mm\nMaterial : Mild Steel"}
                                  className="w-full rounded-md border border-input bg-white px-3 py-2 text-xs leading-relaxed shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
                                />
                              </div>

                              <div className="space-y-3">
                                <div className="flex flex-wrap justify-between items-center gap-2">
                                  <Label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                    Rincian Spesifikasi Per Baris ({subComps.length} Bagian):
                                  </Label>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs flex items-center gap-1 border-slate-300 bg-white hover:bg-slate-50"
                                    onClick={() => addSubComponent(index)}
                                  >
                                    <ListPlus className="w-3.5 h-3.5 text-[#1f4e79]" /> Tambah Bagian
                                  </Button>
                                </div>

                                {subComps.map((sub, sIdx) => (
                                  <div
                                    key={`sub-${renderKey}-${sIdx}`}
                                    className="bg-white border border-slate-200 rounded-md p-3 space-y-2.5 shadow-2xs"
                                  >
                                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                      <div className="flex-1">
                                        <Label className="text-[11px] text-slate-500 font-semibold">
                                          Nama Bagian / Assembly
                                        </Label>
                                        <Input
                                          key={`sub-name-${renderKey}-${sIdx}`}
                                          {...form.register(`items.${index}.subComponents.${sIdx}.name`)}
                                          placeholder="Contoh: Centrifugal Fan / Dust Collector"
                                          className="h-7 text-xs font-bold bg-slate-50/60"
                                        />
                                      </div>
                                      <div className="w-24">
                                        <Label className="text-[11px] text-slate-500 font-semibold">
                                          Q&apos;ty Bagian
                                        </Label>
                                        <Input
                                          key={`sub-qty-${renderKey}-${sIdx}`}
                                          {...form.register(`items.${index}.subComponents.${sIdx}.qty`)}
                                          placeholder="1 Set"
                                          className="h-7 text-xs text-center bg-slate-50/60"
                                        />
                                      </div>
                                      <div className="flex items-center gap-0.5 pt-4">
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          disabled={sIdx === 0}
                                          className="h-7 w-7 p-0 text-slate-400 hover:text-[#1f4e79] disabled:opacity-25"
                                          onClick={() => moveSubComponent(index, sIdx, "up")}
                                          title="Geser bagian ke atas"
                                        >
                                          <ArrowUp className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          disabled={sIdx === subComps.length - 1}
                                          className="h-7 w-7 p-0 text-slate-400 hover:text-[#1f4e79] disabled:opacity-25"
                                          onClick={() => moveSubComponent(index, sIdx, "down")}
                                          title="Geser bagian ke bawah"
                                        >
                                          <ArrowDown className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                                          onClick={() => removeSubComponent(index, sIdx)}
                                          title="Hapus bagian ini"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                      </div>
                                    </div>

                                    <div className="space-y-1.5">
                                      <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold text-slate-500 px-1">
                                        <div className="col-span-4">Parameter (Description)</div>
                                        <div className="col-span-6">Nilai (Specification)</div>
                                        <div className="col-span-2 text-center">Urutan &amp; Aksi</div>
                                      </div>

                                      {sub.specs?.map((_, pIdx) => (
                                        <div
                                          key={`spec-${renderKey}-${sIdx}-${pIdx}`}
                                          className="grid grid-cols-12 gap-2 items-center"
                                        >
                                          <div className="col-span-4">
                                            <Input
                                              key={`spec-l-${renderKey}-${sIdx}-${pIdx}`}
                                              {...form.register(
                                                `items.${index}.subComponents.${sIdx}.specs.${pIdx}.label`
                                              )}
                                              placeholder="e.g. Type / Capacity"
                                              className="h-7 text-xs"
                                            />
                                          </div>
                                          <div className="col-span-6">
                                            <Input
                                              key={`spec-v-${renderKey}-${sIdx}-${pIdx}`}
                                              {...form.register(
                                                `items.${index}.subComponents.${sIdx}.specs.${pIdx}.value`
                                              )}
                                              placeholder="e.g. NS-55A-70 / 245m³/min"
                                              className="h-7 text-xs"
                                            />
                                          </div>
                                          <div className="col-span-2 flex items-center justify-center gap-0.5">
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              disabled={pIdx === 0}
                                              className="h-6 w-6 p-0 text-slate-400 hover:text-[#1f4e79] disabled:opacity-25"
                                              onClick={() => moveSpecItem(index, sIdx, pIdx, "up")}
                                              title="Geser baris ke atas"
                                            >
                                              <ArrowUp className="w-3 h-3" />
                                            </Button>
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              disabled={pIdx === (sub.specs?.length || 0) - 1}
                                              className="h-6 w-6 p-0 text-slate-400 hover:text-[#1f4e79] disabled:opacity-25"
                                              onClick={() => moveSpecItem(index, sIdx, pIdx, "down")}
                                              title="Geser baris ke bawah"
                                            >
                                              <ArrowDown className="w-3 h-3" />
                                            </Button>
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              className="h-6 w-6 p-0 text-slate-400 hover:text-red-600"
                                              onClick={() => removeSpecItem(index, sIdx, pIdx)}
                                              title="Hapus baris parameter"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </Button>
                                          </div>
                                        </div>
                                      ))}

                                      <div className="pt-1.5">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          className="h-7 text-xs text-[#1f4e79] bg-blue-50/60 hover:bg-blue-100/60 border-blue-200 flex items-center gap-1 font-medium"
                                          onClick={() => addSpecItem(index, sIdx)}
                                        >
                                          <Plus className="w-3.5 h-3.5" /> Tambah Baris Parameter
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                ))}

                                {subComps.length === 0 && (
                                  <div className="text-xs text-slate-500 italic bg-white p-3 rounded border border-slate-200 text-center">
                                    Belum ada rincian baris parameter. Klik &quot;Tambah Bagian&quot; atau konversi teks spesifikasi di atas.
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {fields.length === 0 && (
                      <div className="text-center py-6 border border-dashed border-slate-300 rounded-lg text-sm text-slate-500">
                        Belum ada item ditambahkan. Klik &quot;Tambah Item&quot; di kanan atas untuk memulai.
                      </div>
                    )}
                  </div>
                </section>

                {/* Section 4: Grand Total & Download CTA */}
                <section className="border-t border-slate-200 pt-5 space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="text-xs sm:text-sm text-slate-600">
                      Grand Total akan diformat otomatis ke Rupiah:{" "}
                      <strong className="text-[#1f4e79] tabular-nums">{formatIdr(totalAmount)}</strong>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <Label htmlFor="totalAmountInput" className="text-sm font-bold whitespace-nowrap text-slate-800">
                        Grand Total (Rp):
                      </Label>
                      <Input
                        id="totalAmountInput"
                        type="number"
                        {...form.register("totalAmount", { valueAsNumber: true })}
                        className="w-full sm:w-48 text-right font-bold text-base bg-white tabular-nums"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-auto min-h-12 whitespace-normal text-center text-sm sm:text-base py-3.5 px-4 leading-snug font-semibold bg-[#1f4e79] hover:bg-[#173d60] text-white shadow-sm"
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 mr-2 shrink-0 animate-spin" />
                        <span>Menghasilkan PDF Format Resmi...</span>
                      </>
                    ) : (
                      <>
                        <FileText className="w-4 h-4 sm:w-5 sm:h-5 mr-2 shrink-0" />
                        <span>Download PDF Resmi (Word Layout + Stempel STS)</span>
                      </>
                    )}
                  </Button>
                </section>
              </form>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
