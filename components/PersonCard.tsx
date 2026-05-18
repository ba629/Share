"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, Utensils } from "lucide-react";
import type { FoodItem, Person } from "@/lib/fairmeal";
import { formatMoney, formatParticipantFallback } from "@/lib/fairmeal";
import { cn } from "@/lib/utils";

type PersonCardProps = {
  person: Person;
  index: number;
  sharePercent: number;
  personTotalCents: number;
  nameError?: string;
  itemErrors?: Record<string, string>;
  disableRemove: boolean;
  showWeight: boolean;
  onNameChange: (id: string, name: string) => void;
  onWeightChange: (id: string, weight: number) => void;
  onAddItem: (personId: string) => void;
  onUpdateItem: (personId: string, itemId: string, patch: Partial<FoodItem>) => void;
  onRemoveItem: (personId: string, itemId: string) => void;
  onRemove: (id: string) => void;
};

const avatarColors = [
  ["#10b981", "#047857"],
  ["#f59e0b", "#b45309"],
  ["#14b8a6", "#0f766e"],
  ["#84cc16", "#4d7c0f"],
  ["#22c55e", "#15803d"],
  ["#eab308", "#a16207"]
];

export function PersonCard({
  person,
  index,
  sharePercent,
  personTotalCents,
  nameError,
  itemErrors,
  disableRemove,
  showWeight,
  onNameChange,
  onWeightChange,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onRemove
}: PersonCardProps) {
  const [from, to] = avatarColors[getHash(person.name || String(index)) % avatarColors.length];
  const displayName = person.name.trim() || formatParticipantFallback(index);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-soft transition dark:border-white/10 dark:bg-zinc-900/88"
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-lg font-black text-white shadow-lg"
          style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
        >
          {getInitial(displayName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                {formatParticipantFallback(index)}
              </p>
              <h3 className="truncate text-base font-black text-zinc-950 dark:text-white">{displayName}</h3>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              {sharePercent.toFixed(0)}%
            </span>
          </div>
        </div>
        <button
          type="button"
          aria-label={`ลบ ${displayName}`}
          onClick={() => onRemove(person.id)}
          disabled={disableRemove}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-300 dark:focus:ring-offset-zinc-950"
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>

      <label className="mt-4 block space-y-1.5">
        <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">ชื่อผู้สั่ง</span>
        <input
          value={person.name}
          onChange={(event) => onNameChange(person.id, event.target.value)}
          className={cn(
            "h-14 w-full rounded-2xl border bg-zinc-50 px-4 text-base font-semibold text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:bg-zinc-950 dark:text-white dark:focus:bg-zinc-950",
            nameError ? "border-rose-300 dark:border-rose-400" : "border-zinc-200 dark:border-white/10"
          )}
          placeholder="เช่น มิกซ์, เจน, บอส"
          autoComplete="off"
        />
        {nameError && <p className="text-xs font-bold text-rose-600 dark:text-rose-300">{nameError}</p>}
      </label>

      {showWeight && (
        <label className="mt-3 block space-y-1.5">
          <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">น้ำหนักการหาร</span>
          <input
            inputMode="decimal"
            value={String(person.weight ?? 1)}
            onChange={(event) => onWeightChange(person.id, toNumber(event.target.value))}
            onWheel={(event) => event.currentTarget.blur()}
            className="h-12 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 text-right text-base font-black text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-950 dark:text-white"
            placeholder="1"
          />
        </label>
      )}

      <div className="mt-4 rounded-[1.35rem] bg-zinc-50 p-3 dark:bg-zinc-950">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-emerald-700 shadow-sm dark:bg-zinc-900 dark:text-emerald-300">
              <Utensils className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-black text-zinc-950 dark:text-white">รายการอาหาร</p>
              <p className="truncate text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                เพิ่มได้หลายเมนูต่อผู้สั่ง
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onAddItem(person.id)}
            className="flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3 text-xs font-black text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950"
          >
            <Plus className="h-4 w-4" />
            เพิ่มรายการ
          </button>
        </div>

        <AnimatePresence initial={false}>
          {person.items.length === 0 ? (
            <motion.div
              key="empty-items"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-2xl border border-dashed border-zinc-300 bg-white p-4 text-center text-sm font-bold text-zinc-500 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400"
            >
              เพิ่มเมนูแรกของผู้สั่งนี้
            </motion.div>
          ) : (
            <motion.div key="items" layout className="space-y-2">
              {person.items.map((item, itemIndex) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="grid gap-2 rounded-2xl bg-white p-3 shadow-sm dark:bg-zinc-900 sm:grid-cols-[minmax(0,1fr)_9rem_2.75rem] sm:items-start"
                >
                  <label className="space-y-1.5">
                    <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                      เมนู {itemIndex + 1}
                    </span>
                    <input
                      value={item.name}
                      onChange={(event) =>
                        onUpdateItem(person.id, item.id, { name: event.target.value })
                      }
                      className="h-12 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-3 text-sm font-bold text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:focus:bg-zinc-950"
                      placeholder={itemIndex === 0 ? "เพิ่มเมนูแรกของผู้สั่งนี้" : "ชื่อเมนู"}
                      autoComplete="off"
                    />
                  </label>

                  <label className="space-y-1.5">
                    <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">ราคา</span>
                    <input
                      inputMode="decimal"
                      value={item.price === 0 ? "" : String(item.price)}
                      onChange={(event) =>
                        onUpdateItem(person.id, item.id, { price: toNumber(event.target.value) })
                      }
                      onWheel={(event) => event.currentTarget.blur()}
                      className={cn(
                        "h-12 w-full rounded-2xl border bg-zinc-50 px-3 text-right text-sm font-black text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:bg-zinc-950 dark:text-white dark:focus:bg-zinc-950",
                        itemErrors?.[item.id]
                          ? "border-rose-300 dark:border-rose-400"
                          : "border-zinc-200 dark:border-white/10"
                      )}
                      placeholder="0.00"
                      aria-label={`ราคา ${item.name || `รายการที่ ${itemIndex + 1}`}`}
                    />
                    {itemErrors?.[item.id] && (
                      <p className="text-xs font-bold text-rose-600 dark:text-rose-300">
                        {itemErrors[item.id]}
                      </p>
                    )}
                  </label>

                  <button
                    type="button"
                    aria-label={`ลบรายการ ${item.name || itemIndex + 1}`}
                    onClick={() => onRemoveItem(person.id, item.id)}
                    className="grid h-12 w-full place-items-center rounded-2xl bg-rose-50 text-rose-600 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:ring-offset-2 dark:bg-rose-400/10 dark:text-rose-300 dark:focus:ring-offset-zinc-950 sm:mt-6 sm:w-11"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 dark:bg-zinc-900">
          <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400">รวมของผู้สั่งนี้</span>
          <span className="text-lg font-black text-zinc-950 dark:text-white">
            {formatMoney(personTotalCents)} บาท
          </span>
        </div>
      </div>
    </motion.article>
  );
}

function getHash(value: string) {
  return value.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function getInitial(name: string) {
  return name.trim().replace(/\s+/g, "").slice(0, 1).toUpperCase() || "?";
}

function toNumber(value: string) {
  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}
