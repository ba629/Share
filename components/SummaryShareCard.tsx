"use client";

import type { CalculationResult } from "@/lib/fairmeal";
import { formatMoney, maskPromptPayNumber } from "@/lib/fairmeal";

type SummaryShareCardProps = {
  id: string;
  shareCardRef: (element: HTMLDivElement | null) => void;
  calculation: CalculationResult;
  billName: string;
  accountName: string;
  promptpayNumber: string;
  qrCode: string;
};

export function SummaryShareCard({
  id,
  shareCardRef,
  calculation,
  billName,
  accountName,
  promptpayNumber,
  qrCode
}: SummaryShareCardProps) {
  const title = billName.trim() || "สรุปค่าอาหาร";
  const displayAccountName = accountName.trim() || "ยังไม่ได้กรอกชื่อบัญชี";
  const maskedPromptPay = maskPromptPayNumber(promptpayNumber) || "ยังไม่ได้กรอก PromptPay";

  return (
    <div
      id={id}
      ref={shareCardRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-[-10000px] top-0 w-[420px] overflow-hidden rounded-[2rem] bg-white p-6 text-zinc-950 opacity-100 shadow-none"
      style={{ zIndex: -1 }}
    >
      <div className="rounded-[1.75rem] bg-gradient-to-br from-emerald-500 to-teal-500 p-5 text-white">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-white/75">SplitBite</p>
        <h2 className="mt-2 text-3xl font-black leading-tight">{title}</h2>
        <p className="mt-2 text-sm font-bold text-white/78">หารค่าอาหารแบบแฟร์ พร้อม QR PromptPay</p>
      </div>

      <div className="mt-5 grid gap-2 rounded-[1.5rem] bg-zinc-50 p-4 text-sm">
        <ShareRow label="ยอดก่อนลด" value={calculation.originalTotalCents} />
        {calculation.sharedTotalCents > 0 && (
          <ShareRow label="รายการแชร์" value={calculation.sharedTotalCents} />
        )}
        <ShareRow label="ส่วนลด" value={-calculation.discountCents} />
        <ShareRow label="Service Charge" value={calculation.serviceCents} />
        <ShareRow label="VAT" value={calculation.vatCents} />
        <ShareRow label="ค่าส่ง / ค่าบริการเพิ่มเติม" value={calculation.deliveryFeeCents} />
        {calculation.roundingAdjustmentCents !== 0 && (
          <ShareRow label="ปรับปัดเศษ" value={calculation.roundingAdjustmentCents} />
        )}
        <div className="mt-2 flex items-end justify-between gap-3 border-t border-zinc-200 pt-3">
          <span className="text-base font-black text-zinc-700">ยอดสุทธิ</span>
          <span className="text-3xl font-black text-emerald-600">
            {formatMoney(calculation.netTotalCents)}
          </span>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {calculation.results.map((result, resultIndex) => (
          <section key={result.id} className="rounded-[1.5rem] border border-zinc-100 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-black text-zinc-400">ผู้สั่ง #{resultIndex + 1}</p>
                <h3 className="mt-0.5 truncate text-xl font-black">{result.name}</h3>
              </div>
              <div className="text-right">
                <p className="text-xl font-black text-emerald-600">{formatMoney(result.totalCents)}</p>
                <p className="text-xs font-bold text-zinc-400">บาท</p>
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              {result.items.length > 0 ? (
                result.items.map((item, itemIndex) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-bold text-zinc-600">
                      {item.name.trim() || `รายการที่ ${itemIndex + 1}`}
                    </span>
                    <span className="shrink-0 font-black">
                      {formatMoney(Math.round(Math.max(0, item.price) * 100))}
                    </span>
                  </div>
                ))
              ) : (
                <p className="rounded-2xl bg-zinc-50 px-3 py-2 text-sm font-bold text-zinc-500">
                  ยังไม่มีรายการอาหาร
                </p>
              )}
              {result.sharedFoodCents > 0 && (
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-bold text-zinc-500">ส่วนแบ่งรายการแชร์</span>
                  <span className="font-black">{formatMoney(result.sharedFoodCents)}</span>
                </div>
              )}
            </div>

            <div className="mt-3 grid gap-1.5 rounded-2xl bg-zinc-50 p-3 text-xs">
              <ShareRow label="ยอดอาหาร" value={result.foodCents} compact />
              <ShareRow label="ส่วนลด" value={-result.discountCents} compact />
              <ShareRow label="Service" value={result.serviceCents} compact />
              <ShareRow label="VAT" value={result.vatCents} compact />
              <ShareRow label="ค่าส่ง" value={result.deliveryFeeCents} compact />
            </div>
          </section>
        ))}
      </div>

      <div className="mt-5 rounded-[1.5rem] bg-zinc-50 p-4">
        <p className="text-sm font-black text-zinc-700">โอนที่บัญชี</p>
        <p className="mt-1 truncate text-lg font-black">{displayAccountName}</p>
        <p className="text-sm font-bold text-zinc-500">PromptPay: {maskedPromptPay}</p>

        <div className="mt-4 grid place-items-center rounded-[1.5rem] border border-zinc-100 bg-white p-4">
          {qrCode ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrCode}
              alt=""
              data-share-qr="true"
              className="h-auto w-[240px] rounded-2xl bg-white p-2"
            />
          ) : (
            <div className="grid h-[240px] w-[240px] place-items-center rounded-2xl bg-white text-center text-sm font-black text-zinc-400">
              QR PromptPay
            </div>
          )}
        </div>
        <p className="mt-3 text-center text-xs font-bold text-zinc-400">
          QR กลางแบบไม่ระบุยอด
        </p>
      </div>
    </div>
  );
}

function ShareRow({
  label,
  value,
  compact
}: {
  label: string;
  value: number;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={compact ? "font-bold text-zinc-500" : "font-bold text-zinc-500"}>{label}</span>
      <span className={compact ? "font-black text-zinc-900" : "font-black text-zinc-950"}>
        {formatMoney(value)}
      </span>
    </div>
  );
}
