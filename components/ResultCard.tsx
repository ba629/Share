"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Copy,
  Download,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Share2,
  type LucideIcon
} from "lucide-react";
import { useState } from "react";
import type { PaymentStatus, PersonResult } from "@/lib/fairmeal";
import { formatMoney, maskPromptPayNumber } from "@/lib/fairmeal";
import { PromptPayQR } from "@/components/PromptPayQR";
import { cn } from "@/lib/utils";

const paymentStatusMeta: Record<PaymentStatus, { className: string }> = {
  pending: {
    className: "bg-zinc-100 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
  },
  review: {
    className: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200"
  },
  paid: {
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200"
  }
};

type ResultCardProps = {
  result: PersonResult;
  qrCode?: string;
  accountName: string;
  promptpayNumber: string;
  paymentStatus: PaymentStatus;
  shareCardId: string;
  isExporting: boolean;
  onStatusChange: (id: string, status: PaymentStatus) => void;
  onCopy: (amountText: string) => void;
  onShareLine: (result: PersonResult) => void;
  onShareCard: (result: PersonResult) => void;
  onSaveQr: (result: PersonResult) => void;
};

export function ResultCard({
  result,
  qrCode,
  accountName,
  promptpayNumber,
  paymentStatus,
  shareCardId,
  isExporting,
  onStatusChange,
  onCopy,
  onShareLine,
  onShareCard,
  onSaveQr
}: ResultCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const amountText = formatMoney(result.totalCents);
  const displayAccountName = accountName.trim() || "บัญชีผู้รับเงิน";
  const maskedPromptPay = maskPromptPayNumber(promptpayNumber) || "ยังไม่ได้กรอก";
  const statusMeta = paymentStatusMeta[paymentStatus];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.985 }}
      transition={{ duration: 0.22 }}
      className={cn(
        "group relative rounded-[1.75rem] border bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift dark:bg-zinc-900/88",
        paymentStatus === "paid"
          ? "border-emerald-200 ring-1 ring-emerald-500/20 dark:border-emerald-400/30"
          : "border-zinc-200 dark:border-white/10"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "grid h-12 w-12 shrink-0 place-items-center rounded-full text-base font-black text-white shadow-lg",
              paymentStatus === "paid" ? "bg-emerald-600" : "bg-zinc-950 dark:bg-white dark:text-zinc-950"
            )}
          >
            {getInitial(result.name)}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-lg font-black text-zinc-950 dark:text-white">
              {result.name}
            </h3>
            <select
              value={paymentStatus}
              onChange={(event) => onStatusChange(result.id, event.target.value as PaymentStatus)}
              className={cn(
                "mt-1 h-9 rounded-full border-0 px-3 text-xs font-black outline-none transition focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950",
                statusMeta.className
              )}
              aria-label={`สถานะการจ่ายของ ${result.name}`}
            >
              <option value="pending">⏳ รอโอน</option>
              <option value="review">⚠️ รอตรวจสอบ</option>
              <option value="paid">✅ โอนแล้ว</option>
            </select>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[2rem] font-black leading-none tracking-normal text-emerald-600 dark:text-emerald-300">
            {amountText}
          </p>
          <p className="mt-1 text-xs font-black text-zinc-400 dark:text-zinc-500">บาท</p>
        </div>
      </div>

      <div className="mt-4">
        <PromptPayQR qrCode={qrCode} personName={result.name} amountText={amountText} />
      </div>

      <div className="mt-4 rounded-3xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950">
        <p className="truncate text-base font-black text-zinc-950 dark:text-white">
          {displayAccountName}
        </p>
        <p className="mt-0.5 text-sm font-bold text-zinc-500 dark:text-zinc-400">
          {maskedPromptPay}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_1fr_1.25fr_3.25rem] gap-2">
        <ActionButton icon={Copy} label="Copy" onClick={() => onCopy(amountText)} />
        <ActionButton icon={MessageCircle} label="LINE" onClick={() => onShareLine(result)} />
        <ActionButton
          icon={isExporting ? Loader2 : Share2}
          label={isExporting ? "กำลังแชร์" : "แชร์การ์ด"}
          onClick={() => onShareCard(result)}
          disabled={isExporting}
          spinning={isExporting}
        />
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="เมนูเพิ่มเติม"
            aria-expanded={menuOpen}
            className="grid h-12 w-full place-items-center rounded-2xl border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900 dark:focus:ring-offset-zinc-950"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-14 z-10 min-w-40 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-lift dark:border-white/10 dark:bg-zinc-950"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSaveQr(result);
                    setMenuOpen(false);
                  }}
                  disabled={!qrCode}
                  className="flex h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-black text-zinc-800 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-100 dark:hover:bg-zinc-900"
                >
                  <Download className="h-4 w-4" />
                  Save QR
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-3">
        <button
          type="button"
          onClick={() => setDetailsOpen((open) => !open)}
          aria-expanded={detailsOpen}
          className="flex h-11 w-full items-center justify-between rounded-2xl px-3 text-sm font-black text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:text-zinc-400 dark:hover:bg-zinc-950 dark:hover:text-white dark:focus:ring-offset-zinc-950"
        >
          ดูรายการอาหาร
          <ChevronDown className={cn("h-4 w-4 transition", detailsOpen && "rotate-180")} />
        </button>
        <AnimatePresence initial={false}>
          {detailsOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="grid gap-2 px-3 pb-2 pt-1 text-sm">
                {result.items.length === 0 ? (
                  <p className="rounded-2xl bg-zinc-50 px-3 py-2 font-bold text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
                    ยังไม่มีรายการอาหาร
                  </p>
                ) : (
                  result.items.map((item, index) => (
                    <div key={item.id} className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-zinc-500 dark:text-zinc-400">
                        {item.name.trim() || `รายการที่ ${index + 1}`}
                      </span>
                      <span className="shrink-0 font-black text-zinc-900 dark:text-zinc-100">
                        {formatMoney(Math.round(Math.max(0, item.price) * 100))}
                      </span>
                    </div>
                  ))
                )}
                <div className="mt-1 flex items-center justify-between gap-3 border-t border-zinc-200 pt-2 dark:border-white/10">
                  <span className="font-black text-zinc-700 dark:text-zinc-200">ฐานอาหาร</span>
                  <span className="font-black text-zinc-950 dark:text-white">
                    {formatMoney(result.foodCents)}
                  </span>
                </div>
                <DetailLine label="รายการส่วนตัว" value={result.personalFoodCents} />
                <DetailLine label="รายการแชร์" value={result.sharedFoodCents} />
                <DetailLine label="ส่วนลด" value={-result.discountCents} />
                <DetailLine label="Service" value={result.serviceCents} />
                <DetailLine label="VAT" value={result.vatCents} />
                <DetailLine label="ค่าส่ง" value={result.deliveryFeeCents} />
                {result.roundingAdjustmentCents !== 0 && (
                  <DetailLine label="ปัดเศษ" value={result.roundingAdjustmentCents} />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ShareCardPreview
        id={shareCardId}
        result={result}
        qrCode={qrCode}
        accountName={displayAccountName}
        maskedPromptPay={maskedPromptPay}
        amountText={amountText}
      />
    </motion.article>
  );
}

function ShareCardPreview({
  id,
  result,
  qrCode,
  accountName,
  maskedPromptPay,
  amountText
}: {
  id: string;
  result: PersonResult;
  qrCode?: string;
  accountName: string;
  maskedPromptPay: string;
  amountText: string;
}) {
  return (
    <div
      id={id}
      aria-hidden="true"
      className="fixed left-[-10000px] top-0 w-[390px] overflow-hidden rounded-[2rem] bg-white p-6 text-zinc-950 shadow-none"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
            FairMeal Splitter
          </p>
          <h3 className="mt-2 truncate text-2xl font-black">{result.name}</h3>
        </div>
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-600 text-lg font-black text-white">
          {getInitial(result.name)}
        </div>
      </div>

      <div className="mt-5 rounded-[1.5rem] bg-emerald-600 p-4 text-white">
        <p className="text-sm font-bold text-white/80">ยอดที่ต้องจ่าย</p>
        <p className="mt-1 text-4xl font-black leading-none">{amountText}</p>
        <p className="mt-1 text-right text-sm font-bold text-white/80">บาท</p>
      </div>

      <div className="mt-5">
        <p className="text-sm font-black text-zinc-700">รายการอาหาร</p>
        <div className="mt-2 space-y-2">
          {result.items.length === 0 ? (
            <p className="rounded-2xl bg-zinc-50 px-3 py-2 text-sm font-bold text-zinc-500">
              ยังไม่มีรายการอาหาร
            </p>
          ) : (
            result.items.map((item, index) => (
              <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-bold text-zinc-600">
                  {item.name.trim() || `รายการที่ ${index + 1}`}
                </span>
                <span className="shrink-0 font-black">{formatMoney(Math.round(Math.max(0, item.price) * 100))}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-2 rounded-[1.5rem] bg-zinc-50 p-4 text-sm">
        <ShareDetail label="รายการส่วนตัว" value={result.personalFoodCents} />
        <ShareDetail label="รายการแชร์" value={result.sharedFoodCents} />
        <ShareDetail label="ส่วนลด" value={-result.discountCents} />
        <ShareDetail label="Service" value={result.serviceCents} />
        <ShareDetail label="VAT" value={result.vatCents} />
        <ShareDetail label="ค่าส่ง" value={result.deliveryFeeCents} />
        {result.roundingAdjustmentCents !== 0 && (
          <ShareDetail label="ปัดเศษ" value={result.roundingAdjustmentCents} />
        )}
      </div>

      <div className="mt-5 grid place-items-center rounded-[1.5rem] border border-zinc-100 bg-zinc-50 p-4">
        {qrCode ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrCode}
            alt=""
            className="h-auto w-[220px] rounded-2xl bg-white p-2"
          />
        ) : (
          <div className="grid h-[220px] w-[220px] place-items-center rounded-2xl bg-white text-center text-sm font-black text-zinc-400">
            QR PromptPay
          </div>
        )}
      </div>

      <div className="mt-5 rounded-[1.5rem] bg-zinc-50 px-4 py-3">
        <p className="truncate text-base font-black">{accountName}</p>
        <p className="mt-0.5 text-sm font-bold text-zinc-500">PromptPay: {maskedPromptPay}</p>
      </div>
    </div>
  );
}

function DetailLine({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-zinc-500 dark:text-zinc-400">{label}</span>
      <span className="font-black text-zinc-900 dark:text-zinc-100">{formatMoney(value)}</span>
    </div>
  );
}

function ShareDetail({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-bold text-zinc-500">{label}</span>
      <span className="font-black text-zinc-950">{formatMoney(value)}</span>
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  spinning
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  spinning?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-zinc-200 bg-white px-1 text-xs font-black text-zinc-800 shadow-sm transition hover:-translate-y-0.5 hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-55 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900 dark:focus:ring-offset-zinc-950 sm:text-sm"
    >
      <Icon className={cn("h-4 w-4 shrink-0", spinning && "animate-spin")} />
      {label}
    </button>
  );
}

function getInitial(name: string) {
  return name.trim().replace(/\s+/g, "").slice(0, 1).toUpperCase() || "?";
}
