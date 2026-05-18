"use client";

import { QrCode, Save, UserRound, WalletCards } from "lucide-react";
import type { AccountProfile } from "@/lib/fairmeal";
import { maskPromptPayNumber } from "@/lib/fairmeal";
import { cn } from "@/lib/utils";

type AccountProfilePanelProps = {
  accountName: string;
  promptpayNumber: string;
  profiles: AccountProfile[];
  activeProfileId: string;
  accountNameError?: string;
  promptPayError?: string;
  canGenerateQr: boolean;
  onAccountNameChange: (value: string) => void;
  onPromptpayNumberChange: (value: string) => void;
  onSelectProfile: (id: string) => void;
  onSaveProfile: () => void;
  onGenerateQr: () => void;
};

export function AccountProfilePanel({
  accountName,
  promptpayNumber,
  profiles,
  activeProfileId,
  accountNameError,
  promptPayError,
  canGenerateQr,
  onAccountNameChange,
  onPromptpayNumberChange,
  onSelectProfile,
  onSaveProfile,
  onGenerateQr
}: AccountProfilePanelProps) {
  return (
    <section className="rounded-[2rem] border border-zinc-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-zinc-900/84 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
          <WalletCards className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-xl font-black text-zinc-950 dark:text-white">บัญชีรับเงิน</h2>
          <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">
            เลือกหรือบันทึก PromptPay ที่ใช้บ่อย
          </p>
        </div>
      </div>

      <label className="mt-4 block space-y-1.5">
        <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">โปรไฟล์บัญชี</span>
        <select
          value={activeProfileId}
          onChange={(event) => onSelectProfile(event.target.value)}
          className="h-14 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 text-base font-black text-zinc-950 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:focus:bg-zinc-950"
          aria-label="เลือกบัญชี PromptPay ที่บันทึกไว้"
        >
          <option value="">กรอกบัญชีใหม่</option>
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.accountName} · {maskPromptPayNumber(profile.promptpayNumber)}
            </option>
          ))}
        </select>
      </label>

      <div className="mt-4 rounded-3xl border border-emerald-100 bg-emerald-50/80 p-4 dark:border-emerald-400/20 dark:bg-emerald-400/10">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-emerald-700 shadow-sm dark:bg-zinc-950 dark:text-emerald-300">
            <UserRound className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-black text-zinc-950 dark:text-white">
              {accountName.trim() || "ชื่อบัญชี"}
            </p>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
              {maskPromptPayNumber(promptpayNumber) || "PromptPay"}
            </p>
          </div>
        </div>
      </div>

      <label className="mt-4 block space-y-1.5">
        <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">ชื่อบัญชี</span>
        <input
          value={accountName}
          onChange={(event) => onAccountNameChange(event.target.value)}
          className={cn(
            "h-14 w-full rounded-2xl border bg-zinc-50 px-4 text-base font-black text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:bg-zinc-950 dark:text-white dark:focus:bg-zinc-950",
            accountNameError ? "border-rose-300 dark:border-rose-400" : "border-zinc-200 dark:border-white/10"
          )}
          placeholder="เช่น Siva T."
          autoComplete="name"
        />
        {accountNameError && (
          <p className="text-xs font-bold text-rose-600 dark:text-rose-300">{accountNameError}</p>
        )}
      </label>

      <label className="mt-3 block space-y-1.5">
        <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">
          เบอร์ PromptPay หรือเลขบัตรประชาชน
        </span>
        <input
          inputMode="numeric"
          value={promptpayNumber}
          onChange={(event) => onPromptpayNumberChange(event.target.value)}
          className={cn(
            "h-14 w-full rounded-2xl border bg-zinc-50 px-4 text-base font-black text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:bg-zinc-950 dark:text-white dark:focus:bg-zinc-950",
            promptPayError ? "border-rose-300 dark:border-rose-400" : "border-zinc-200 dark:border-white/10"
          )}
          placeholder="0812345678"
          autoComplete="off"
        />
        {promptPayError ? (
          <p className="text-xs font-bold text-rose-600 dark:text-rose-300">{promptPayError}</p>
        ) : (
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            จะแสดงบน QR card เป็น {maskPromptPayNumber(promptpayNumber) || "081-xxx-5678"}
          </p>
        )}
      </label>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
        <button
          type="button"
          onClick={onSaveProfile}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 text-base font-black text-emerald-800 transition hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200 dark:hover:bg-emerald-400/15 dark:focus:ring-offset-zinc-950"
        >
          <Save className="h-5 w-5" />
          บันทึกบัญชีนี้
        </button>
        <button
          type="button"
          onClick={onGenerateQr}
          disabled={!canGenerateQr}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-5 text-base font-black text-white shadow-lg shadow-zinc-950/10 transition hover:-translate-y-0.5 hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:translate-y-0 disabled:bg-zinc-300 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 dark:focus:ring-offset-zinc-950 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400"
        >
          <QrCode className="h-5 w-5" />
          Generate QR
        </button>
      </div>
    </section>
  );
}
