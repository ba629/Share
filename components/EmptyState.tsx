"use client";

import { motion } from "framer-motion";
import { Plus, UsersRound } from "lucide-react";

export function EmptyState({ onAddPerson }: { onAddPerson: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-dashed border-emerald-300 bg-emerald-50/80 p-6 text-center dark:border-emerald-400/30 dark:bg-emerald-400/10"
    >
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white text-emerald-700 shadow-sm dark:bg-zinc-900 dark:text-emerald-300">
        <UsersRound className="h-7 w-7" />
      </div>
      <h3 className="mt-4 text-xl font-black text-zinc-950 dark:text-white">
        เริ่มเพิ่มผู้สั่งรายแรกได้เลย 👋
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-600 dark:text-zinc-300">
        ใส่ชื่อผู้สั่งและรายการอาหาร ระบบจะสรุปยอดจ่ายให้ทันที
      </p>
      <button
        type="button"
        onClick={onAddPerson}
        className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950"
      >
        <Plus className="h-5 w-5" />
        + เพิ่มผู้สั่ง
      </button>
    </motion.div>
  );
}
