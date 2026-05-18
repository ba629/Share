"use client";

import { motion } from "framer-motion";
import { BadgePercent, Divide, Sparkles } from "lucide-react";
import {
  splitModeDescriptions,
  splitModeLabels,
  type SplitMode
} from "@/lib/fairmeal";
import { cn } from "@/lib/utils";

const modes: Array<{ value: SplitMode; icon: typeof Sparkles; suffix?: string }> = [
  { value: "proportional-discount", icon: Sparkles, suffix: "⭐" },
  { value: "equal-discount", icon: BadgePercent },
  { value: "equal-total", icon: Divide }
];

export function SplitMethodTabs({
  value,
  onChange
}: {
  value: SplitMode;
  onChange: (value: SplitMode) => void;
}) {
  return (
    <section className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-zinc-900/84">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
            Split method
          </p>
          <h2 className="text-lg font-black text-zinc-950 dark:text-white">เลือกวิธีหาร</h2>
        </div>
      </div>
      <div
        role="tablist"
        aria-label="เลือกวิธีหารค่าอาหาร"
        className="grid grid-cols-3 gap-2 rounded-2xl bg-zinc-100 p-1.5 dark:bg-zinc-950"
      >
        {modes.map((mode) => {
          const selected = value === mode.value;
          const Icon = mode.icon;
          return (
            <button
              key={mode.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(mode.value)}
              className={cn(
                "relative min-h-14 overflow-hidden rounded-xl px-2 text-xs font-black transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-zinc-100 dark:focus:ring-offset-zinc-950 sm:text-sm",
                selected ? "text-emerald-950 dark:text-white" : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              {selected && (
                <motion.span
                  layoutId="split-tab"
                  className="absolute inset-0 rounded-xl bg-white shadow-sm dark:bg-emerald-600"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative flex flex-col items-center gap-1">
                <Icon className="h-4 w-4" />
                <span className="leading-tight">
                  {splitModeLabels[mode.value]} {mode.suffix ?? ""}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <motion.p
        key={value}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold leading-6 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200"
      >
        {splitModeDescriptions[value]}
      </motion.p>
    </section>
  );
}
