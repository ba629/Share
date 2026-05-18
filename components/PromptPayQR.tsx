"use client";

import { QrCode } from "lucide-react";

type PromptPayQRProps = {
  qrCode?: string;
  personName: string;
  amountText: string;
};

export function PromptPayQR({ qrCode, personName, amountText }: PromptPayQRProps) {
  return (
    <div className="grid min-h-[236px] place-items-center rounded-[1.75rem] border border-white/60 bg-white/50 p-3 shadow-inner backdrop-blur-md dark:border-white/10 dark:bg-zinc-800/70">
      {qrCode ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={qrCode}
          alt={`PromptPay QR สำหรับ ${personName} ${amountText} บาท`}
          className="h-auto w-[220px] max-w-full rounded-2xl bg-white p-2 shadow-sm"
        />
      ) : (
        <div className="text-center text-zinc-400 dark:text-zinc-500">
          <QrCode className="mx-auto h-12 w-12" />
          <p className="mt-2 text-sm font-bold">สร้าง QR หลังกรอกบัญชี</p>
        </div>
      )}
    </div>
  );
}
