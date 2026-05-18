                                                                                                                                                      "use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Settings2, Truck } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { DiscountType } from "@/lib/fairmeal";
import { cn } from "@/lib/utils";

type ExpenseSettingsProps = {
  discountType: DiscountType;
  discount: string;
  servicePercent: string;
  vatPercent: string;
  delivery: string;
  errors: {
    discount?: string;
    servicePercent?: string;
    vatPercent?: string;
    delivery?: string;  
  };
  onDiscountTypeChange: (value: DiscountType) => void;
  onDiscountChange: (value: string) => void;
  onServicePercentChange: (value: string) => void;
  onVatPercentChange: (value: string) => void;
  onDeliveryChange: (value: string) => void;
  onDiscountBlur: () => void;
  onMoneyBlur: (field: "delivery") => void;
  onPercentBlur: (field: "servicePercent" | "vatPercent") => void;
};

export function ExpenseSettings({
  discountType,
  discount,
  servicePercent,
  vatPercent,
  delivery,
  errors,
  onDiscountTypeChange,
  onDiscountChange,
  onServicePercentChange,
  onVatPercentChange,
  onDeliveryChange,
  onDiscountBlur,
  onMoneyBlur,
  onPercentBlur
}: ExpenseSettingsProps) {
  const [open, setOpen] = useState(true);

  return (
    <section className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-zinc-900/84">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl text-left focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950"
      >
        <span className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
            <Settings2 className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-lg font-black text-zinc-950 dark:text-white">
              ค่าใช้จ่ายเพิ่มเติม
            </span>
            <span className="block text-sm font-semibold text-zinc-500 dark:text-zinc-400">
              ส่วนลด, service, VAT และค่าส่ง
            </span>
          </span>
        </span>
        <ChevronDown className={cn("h-5 w-5 text-zinc-500 transition", open && "rotate-180")} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="grid gap-3 pt-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div
                  role="radiogroup"
                  aria-label="ประเภทส่วนลด"
                  className="grid grid-cols-2 gap-1 rounded-2xl bg-zinc-100 p-1 dark:bg-zinc-950"
                >
                  <DiscountTypeButton
                    value="amount"
                    selected={discountType === "amount"}
                    onClick={onDiscountTypeChange}
                  >
                    บาท
                  </DiscountTypeButton>
                  <DiscountTypeButton
                    value="percent"
                    selected={discountType === "percent"}
                    onClick={onDiscountTypeChange}
                  >
                    %
                  </DiscountTypeButton>
                </div>
                <SmartField
                  label="ส่วนลด"
                  value={discount}
                  onChange={onDiscountChange}
                  onBlur={onDiscountBlur}
                  error={errors.discount}
                  suffix={discountType === "amount" ? "฿" : "%"}
                />
              </div>
              <SmartField
                icon={Truck}
                label="ค่าส่ง / ค่าบริการเพิ่มเติม"
                value={delivery}
                onChange={onDeliveryChange}
                onBlur={() => onMoneyBlur("delivery")}
                error={errors.delivery}
                suffix="฿"
              />
              <SmartField
                label="Service Charge"
                value={servicePercent}
                onChange={onServicePercentChange}
                onBlur={() => onPercentBlur("servicePercent")}
                error={errors.servicePercent}
                suffix="%"
              />
              <SmartField
                label="VAT"
                value={vatPercent}
                onChange={onVatPercentChange}
                onBlur={() => onPercentBlur("vatPercent")}
                error={errors.vatPercent}
                suffix="%"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function DiscountTypeButton({
  value,
  selected,
  onClick,
  children
}: {
  value: DiscountType;
  selected: boolean;
  onClick: (value: DiscountType) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => onClick(value)}
      className={cn(
        "h-10 rounded-xl text-sm font-black transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950",
        selected
          ? "bg-white text-emerald-700 shadow-sm dark:bg-emerald-600 dark:text-white"
          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
      )}
    >
      {children}
    </button>
  );
}

function SmartField({
  icon: Icon,
  label,
  value,
  suffix,
  error,
  onChange,
  onBlur
}: {
  icon?: typeof Truck;
  label: string;
  value: string;
  suffix: string;
  error?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  return (
    <label className="space-y-1.5">
      <span className="flex items-center gap-1.5 text-sm font-bold text-zinc-700 dark:text-zinc-200">
        {Icon && <Icon className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />}
        {label}
      </span>
      <div className="relative">
        <input
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          onWheel={(event) => event.currentTarget.blur()}
          className={cn(
            "h-14 w-full rounded-2xl border bg-zinc-50 px-4 pr-10 text-right text-lg font-black text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:bg-zinc-950 dark:text-white dark:focus:bg-zinc-950",
            error ? "border-rose-300 dark:border-rose-400" : "border-zinc-200 dark:border-white/10"
          )}
          placeholder="0"
          autoComplete="off"
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-black text-zinc-400">
          {suffix}
        </span>
      </div>
      {error && <p className="text-xs font-bold text-rose-600 dark:text-rose-300">{error}</p>}
    </label>
  );
}
