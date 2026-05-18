"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Camera, FileImage, RotateCcw, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import type { Person } from "@/lib/fairmeal";
import { formatParticipantFallback } from "@/lib/fairmeal";
import { emptyOcrReceipt, normalizeOcrReceipt, type OcrReceiptResult } from "@/lib/ocr";
import { cn } from "@/lib/utils";

type ReceiptOcrPanelProps = {
  people: Person[];
  onImportReceipt: (receipt: OcrReceiptResult, assignments: Record<string, string>) => void;
};

export function ReceiptOcrPanel({ people, onImportReceipt }: ReceiptOcrPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [receipt, setReceipt] = useState<OcrReceiptResult | null>(null);
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [error, setError] = useState("");

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setLoading(true);
    setError("");
    setProgressText("กำลังอ่านข้อความจากบิล...");

    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append("files", file));
      const response = await fetch("/api/document-ai", {
        method: "POST",
        body: formData
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "อ่านบิลไม่สำเร็จ");
      }
      setReceipt(normalizeOcrReceipt(payload));
      setAssignments({});
      setProgressText("อ่านบิลสำเร็จ กรุณาตรวจสอบก่อนนำเข้า");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "อ่านบิลไม่สำเร็จ");
      setProgressText("");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function updateReceipt(patch: Partial<OcrReceiptResult>) {
    setReceipt((current) => normalizeOcrReceipt({ ...(current ?? emptyOcrReceipt), ...patch }));
  }

  function updateItem(index: number, patch: Partial<OcrReceiptResult["items"][number]>) {
    setReceipt((current) => {
      const next = normalizeOcrReceipt(current ?? emptyOcrReceipt);
      next.items = next.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item
      );
      return next;
    });
  }

  function updateAssignment(index: number, personId: string) {
    setAssignments((current) => ({
      ...current,
      [String(index)]: personId
    }));
  }

  function removeItem(index: number) {
    updateReceipt({
      items: receipt?.items.filter((_, itemIndex) => itemIndex !== index) ?? []
    });
    setAssignments((current) => {
      const next: Record<string, string> = {};
      Object.entries(current).forEach(([key, value]) => {
        const currentIndex = Number(key);
        if (!Number.isInteger(currentIndex) || currentIndex === index) return;
        next[String(currentIndex > index ? currentIndex - 1 : currentIndex)] = value;
      });
      return next;
    });
  }

  function clearOcr() {
    setReceipt(null);
    setAssignments({});
    setError("");
    setProgressText("");
  }

  return (
    <section className="rounded-[2rem] border border-zinc-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-zinc-900/84 sm:p-5">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/jpeg,image/png,image/webp"
        capture="environment"
        multiple
        className="hidden"
        onChange={(event) => void handleFiles(event.target.files)}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
            <Camera className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
              OCR Receipt
            </p>
            <h2 className="text-xl font-black text-zinc-950 dark:text-white">สแกนบิล</h2>
            <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">
              อัปโหลดรูป/PDF บิลหรือถ่ายรูปจากมือถือ แล้วตรวจสอบก่อนนำเข้า
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 text-base font-black text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-60 dark:focus:ring-offset-zinc-950"
        >
          <FileImage className="h-5 w-5" />
          สแกนบิล
        </button>
      </div>

      {(loading || progressText || error) && (
        <div
          aria-live="polite"
          className={cn(
            "mt-4 rounded-2xl px-4 py-3 text-sm font-black",
            error
              ? "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300"
              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
          )}
        >
          {loading ? "กำลังอ่านข้อความจากบิล..." : error || progressText}
        </div>
      )}

      <AnimatePresence>
        {receipt && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-5 rounded-3xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-zinc-950"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-lg font-black text-zinc-950 dark:text-white">ตรวจผลสแกนก่อนนำเข้า</h3>
                <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                  OCR อาจอ่านผิดได้ แก้รายการและยอดให้ถูกต้องก่อนกดนำเข้า
                </p>
              </div>
              <span className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-zinc-600 shadow-sm dark:bg-zinc-900 dark:text-zinc-300">
                Confidence {(receipt.confidence * 100).toFixed(0)}%
              </span>
            </div>

            {receipt.confidence < 0.8 && (
              <div className="mt-4 flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-black text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                ผลสแกนอาจคลาดเคลื่อน กรุณาตรวจสอบก่อนนำเข้า
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <TextField
                label="ร้าน"
                value={receipt.restaurantName}
                onChange={(value) => updateReceipt({ restaurantName: value })}
              />
              <TextField label="วันที่" value={receipt.date} onChange={(value) => updateReceipt({ date: value })} />
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-zinc-950 dark:text-white">รายการที่อ่านได้</h4>
                <button
                  type="button"
                  onClick={() =>
                    updateReceipt({
                      items: [...receipt.items, { name: "", quantity: 1, unitPrice: 0, totalPrice: 0 }]
                    })
                  }
                  className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-emerald-700 shadow-sm transition hover:bg-emerald-50 dark:bg-zinc-900 dark:text-emerald-300"
                >
                  เพิ่มรายการ
                </button>
              </div>
              {receipt.items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 p-4 text-center text-sm font-bold text-zinc-500 dark:border-white/10">
                  ไม่พบรายการอาหารจากรูปนี้
                </div>
              ) : (
                receipt.items.map((item, index) => (
                  <div
                    key={`ocr-item-${index}`}
                    className="grid gap-2 rounded-2xl bg-white p-3 shadow-sm dark:bg-zinc-900 sm:grid-cols-[minmax(0,1.2fr)_5rem_7rem_7rem_minmax(8rem,0.8fr)_auto] sm:items-end"
                  >
                    <TextField
                      label="ชื่อรายการ"
                      value={item.name}
                      onChange={(value) => updateItem(index, { name: value })}
                    />
                    <NumberField
                      label="จำนวน"
                      value={item.quantity}
                      onChange={(value) => updateItem(index, { quantity: value })}
                    />
                    <NumberField
                      label="ราคาต่อหน่วย"
                      value={item.unitPrice}
                      onChange={(value) => updateItem(index, { unitPrice: value })}
                    />
                    <NumberField
                      label="รวม"
                      value={item.totalPrice}
                      onChange={(value) => updateItem(index, { totalPrice: value })}
                    />
                    <AssignField
                      label="ผู้สั่ง"
                      value={assignments[String(index)] ?? ""}
                      people={people}
                      onChange={(value) => updateAssignment(index, value)}
                    />
                    <button
                      type="button"
                      aria-label={`ลบรายการ ${item.name || index + 1}`}
                      onClick={() => removeItem(index)}
                      className="grid h-12 w-full place-items-center rounded-2xl bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:bg-rose-400/10 dark:text-rose-300 sm:w-12"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1.5">
                <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">ประเภทส่วนลด</span>
                <select
                  value={receipt.discount.type}
                  onChange={(event) =>
                    updateReceipt({
                      discount: { ...receipt.discount, type: event.target.value === "percent" ? "percent" : "amount" }
                    })
                  }
                  className="h-12 w-full rounded-2xl border border-zinc-200 bg-white px-3 text-sm font-black outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
                >
                  <option value="amount">บาท</option>
                  <option value="percent">%</option>
                </select>
              </label>
              <NumberField
                label="ส่วนลด"
                value={receipt.discount.value}
                onChange={(value) => updateReceipt({ discount: { ...receipt.discount, value } })}
              />
              <NumberField
                label="Service Charge %"
                value={receipt.serviceCharge}
                onChange={(value) => updateReceipt({ serviceCharge: value })}
              />
              <NumberField label="VAT %" value={receipt.vat} onChange={(value) => updateReceipt({ vat: value })} />
              <NumberField
                label="ยอดรวม"
                value={receipt.grandTotal}
                onChange={(value) => updateReceipt({ grandTotal: value })}
              />
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onImportReceipt(receipt, assignments)}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-5 py-3 font-black text-white transition hover:-translate-y-0.5 hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 dark:focus:ring-offset-zinc-950"
              >
                <Upload className="h-5 w-5" />
                นำเข้ารายการ
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-5 py-3 font-black text-zinc-800 transition hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="h-5 w-5" />
                สแกนใหม่
              </button>
              <button
                type="button"
                onClick={clearOcr}
                className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 font-black text-rose-700 transition hover:bg-rose-100 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-300"
              >
                <Trash2 className="h-5 w-5" />
                ล้างผล OCR
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function TextField({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1.5">
      <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-2xl border border-zinc-200 bg-white px-3 text-sm font-black text-zinc-950 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
      />
    </label>
  );
}

function AssignField({
  label,
  value,
  people,
  onChange
}: {
  label: string;
  value: string;
  people: Person[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1.5">
      <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-2xl border border-zinc-200 bg-white px-3 text-sm font-black text-zinc-950 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
      >
        <option value="">ยังไม่ระบุผู้สั่ง</option>
        {people.map((person, index) => (
          <option key={person.id} value={person.id}>
            {person.name.trim() || formatParticipantFallback(index)}
          </option>
        ))}
      </select>
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="space-y-1.5">
      <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">{label}</span>
      <input
        inputMode="decimal"
        value={String(value)}
        onChange={(event) => onChange(toNumber(event.target.value))}
        onWheel={(event) => event.currentTarget.blur()}
        className="h-12 w-full rounded-2xl border border-zinc-200 bg-white px-3 text-right text-sm font-black text-zinc-950 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
      />
    </label>
  );
}

function toNumber(value: string) {
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}
