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
    <section className="glass-panel p-4 sm:p-5">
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
          className="glass-input h-14 w-full rounded-2xl px-4 text-base font-black"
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

      <div className="mt-4 rounded-3xl border border-emerald-200/70 bg-emerald-50/70 p-4 shadow-sm backdrop-blur-md dark:border-emerald-400/20 dark:bg-emerald-400/10">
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
            "glass-input h-14 w-full rounded-2xl px-4 text-base font-black",
            accountNameError && "border-rose-300 dark:border-rose-400"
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
            "glass-input h-14 w-full rounded-2xl px-4 text-base font-black",
            promptPayError && "border-rose-300 dark:border-rose-400"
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
          className="ios-secondary flex h-14 w-full items-center justify-center gap-2 rounded-full px-5 text-base font-black"
        >
          <Save className="h-5 w-5" />
          บันทึกบัญชีนี้
        </button>
        <button
          type="button"
          onClick={onGenerateQr}
          disabled={!canGenerateQr}
          className="ios-primary flex h-14 w-full items-center justify-center gap-2 rounded-full px-5 text-base font-black focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950"
        >
          <QrCode className="h-5 w-5" />
          Generate QR
        </button>
      </div>
    </section>
  );
}
