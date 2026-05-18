"use client";

import { Moon, ReceiptText, Sun, Users, WalletCards } from "lucide-react";
import { motion } from "framer-motion";
import { formatMoney } from "@/lib/fairmeal";
import { cn } from "@/lib/utils";

type SummaryBarProps = {
  originalTotalCents: number;
  netTotalCents: number;
  peopleCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
};

export function SummaryBar({
  originalTotalCents,
  netTotalCents,
  peopleCount,
  isDark,
  onToggleTheme
}: SummaryBarProps) {
  return (
    <motion.header
      initial={{ y: -18, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="sticky top-0 z-30 -mx-4 border-b border-white/70 bg-zinc-50/82 px-4 py-3 backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-950/78 sm:-mx-6 sm:px-6"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <Metric icon={ReceiptText} label="ยอดรวม" value={`${formatMoney(originalTotalCents)} ฿`} />
        <Metric
          icon={WalletCards}
          label="ยอดสุทธิ"
          value={`${formatMoney(netTotalCents)} ฿`}
          highlighted
        />
        <Metric icon={Users} label="ผู้สั่ง" value={`${peopleCount}`} compact />
        <button
          type="button"
          aria-label={isDark ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
          onClick={onToggleTheme}
          className="ml-1 grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-zinc-200 bg-white text-zinc-800 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:ring-offset-zinc-950"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </div>
    </motion.header>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  highlighted,
  compact
}: {
  icon: typeof ReceiptText;
  label: string;
  value: string;
  highlighted?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0 flex-1 rounded-2xl border p-3 shadow-sm transition",
        highlighted
          ? "border-emerald-200 bg-emerald-600 text-white shadow-emerald-600/20 dark:border-emerald-400/40"
          : "border-zinc-200 bg-white/88 text-zinc-900 dark:border-white/10 dark:bg-zinc-900/88 dark:text-zinc-100",
        compact && "max-w-[5.75rem] flex-none"
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-full",
            highlighted ? "bg-white/18" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10"
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className={cn("text-[11px] font-semibold", highlighted ? "text-white/80" : "text-zinc-500 dark:text-zinc-400")}>
            {label}
          </p>
          <p className="truncate text-sm font-black tracking-normal sm:text-base">{value}</p>
        </div>
      </div>
    </div>
  );
}
