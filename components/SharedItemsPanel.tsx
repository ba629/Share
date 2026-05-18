"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus, Share2, Trash2 } from "lucide-react";
import type { Person, SharedItem } from "@/lib/fairmeal";
import { formatMoney, formatParticipantFallback, moneyNumberToCents } from "@/lib/fairmeal";
import { cn } from "@/lib/utils";

type SharedItemsPanelProps = {
  people: Person[];
  sharedItems: SharedItem[];
  onAdd: () => void;
  onUpdate: (id: string, patch: Partial<SharedItem>) => void;
  onRemove: (id: string) => void;
  onToggleParticipant: (itemId: string, participantId: string) => void;
};

export function SharedItemsPanel({
  people,
  sharedItems,
  onAdd,
  onUpdate,
  onRemove,
  onToggleParticipant
}: SharedItemsPanelProps) {
  return (
    <section className="rounded-[2rem] border border-zinc-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-zinc-900/84 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
            <Share2 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
              Shared dishes
            </p>
            <h2 className="text-xl font-black text-zinc-950 dark:text-white">รายการแชร์</h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={people.length === 0}
          className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 text-sm font-black text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 dark:focus:ring-offset-zinc-950"
        >
          <Plus className="h-4 w-4" />
          เพิ่มรายการแชร์
        </button>
      </div>

      <AnimatePresence initial={false}>
        {sharedItems.length === 0 ? (
          <motion.div
            key="empty-shared"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-3xl border border-dashed border-zinc-300 bg-zinc-50 p-5 text-center text-sm font-bold text-zinc-500 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-400"
          >
            เพิ่มเมนูที่แชร์กัน เช่น หม้อไฟ พิซซ่า หรือของหวานรวม
          </motion.div>
        ) : (
          <motion.div key="shared-list" layout className="space-y-3">
            {sharedItems.map((item, itemIndex) => {
              const participantCount = item.participantIds.length;
              const perPersonCents =
                participantCount > 0 ? Math.round(moneyNumberToCents(item.price) / participantCount) : 0;
              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-3xl bg-zinc-50 p-3 dark:bg-zinc-950"
                >
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_9rem_2.75rem] sm:items-start">
                    <label className="space-y-1.5">
                      <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                        รายการแชร์ {itemIndex + 1}
                      </span>
                      <input
                        value={item.name}
                        onChange={(event) => onUpdate(item.id, { name: event.target.value })}
                        className="h-12 w-full rounded-2xl border border-zinc-200 bg-white px-3 text-sm font-bold text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
                        placeholder="เช่น หม้อไฟ"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">ราคา</span>
                      <input
                        inputMode="decimal"
                        value={item.price === 0 ? "" : String(item.price)}
                        onChange={(event) => onUpdate(item.id, { price: toNumber(event.target.value) })}
                        onWheel={(event) => event.currentTarget.blur()}
                        className="h-12 w-full rounded-2xl border border-zinc-200 bg-white px-3 text-right text-sm font-black text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
                        placeholder="0.00"
                      />
                    </label>
                    <button
                      type="button"
                      aria-label={`ลบรายการแชร์ ${item.name || itemIndex + 1}`}
                      onClick={() => onRemove(item.id)}
                      className="grid h-12 w-full place-items-center rounded-2xl bg-rose-50 text-rose-600 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:ring-offset-2 dark:bg-rose-400/10 dark:text-rose-300 dark:focus:ring-offset-zinc-950 sm:mt-6 sm:w-11"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {people.map((person, personIndex) => {
                      const selected = item.participantIds.includes(person.id);
                      return (
                        <button
                          key={person.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => onToggleParticipant(item.id, person.id)}
                          className={cn(
                            "min-h-10 rounded-full border px-3 text-sm font-black transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950",
                            selected
                              ? "border-emerald-200 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                              : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
                          )}
                        >
                          {person.name.trim() || formatParticipantFallback(personIndex)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
                    {participantCount > 0
                      ? `หาร ${participantCount} ผู้สั่ง ประมาณ ${formatMoney(perPersonCents)} บาท/ราย`
                      : "เลือกผู้สั่งอย่างน้อย 1 รายเพื่อคำนวณรายการแชร์นี้"}
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function toNumber(value: string) {
  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}
