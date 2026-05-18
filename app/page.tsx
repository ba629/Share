"use client";

import QRCode from "qrcode";
import generatePromptPayPayload from "promptpay-qr";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ClipboardList,
  Loader2,
  Plus,
  QrCode,
  ReceiptText,
  RotateCcw,
  Share2,
  Sparkles
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AccountProfilePanel } from "@/components/AccountProfilePanel";
import { EmptyState } from "@/components/EmptyState";
import { ExpenseSettings } from "@/components/ExpenseSettings";
import { PersonCard } from "@/components/PersonCard";
import { ReceiptOcrPanel } from "@/components/ReceiptOcrPanel";
import { ResultCard } from "@/components/ResultCard";
import { SplitMethodTabs } from "@/components/SplitMethodTabs";
import { SummaryBar } from "@/components/SummaryBar";
import {
  buildAllSummaryText,
  buildPersonShareText,
  calculateSplit,
  centsToPromptPayAmount,
  formatMoney,
  formatMoneyInput,
  formatPercentInput,
  getPersonFoodCents,
  isNegativeNumber,
  maskPromptPayNumber,
  normalizePromptPayNumber,
  parseDecimal,
  parseMoneyToCents,
  samplePeople,
  type AccountProfile,
  type CalculationResult,
  type DiscountType,
  type FoodItem,
  type Person,
  type PersonResult,
  type SplitMode
} from "@/lib/fairmeal";
import type { OcrReceiptResult } from "@/lib/ocr";
import {
  dataUrlToFile,
  downloadDataUrl,
  exportElementToPng,
  generatePromptPayQrWithoutAmount,
  shareImageOrDownload
} from "@/lib/share";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "fairmeal-splitter-state-v2";
const THEME_KEY = "fairmeal-splitter-theme";

type ExpenseField = "delivery";
type PercentField = "servicePercent" | "vatPercent";
type SavedState = {
  people: Person[];
  discountType: DiscountType;
  discount: string;
  servicePercent: string;
  vatPercent: string;
  delivery: string;
  splitMode: SplitMode;
  accountName: string;
  promptpayNumber: string;
  accountProfiles: AccountProfile[];
  activeProfileId: string;
  billName: string;
  promptPayId?: string;
};

export default function Home() {
  const [people, setPeople] = useState<Person[]>(samplePeople);
  const [discountType, setDiscountType] = useState<DiscountType>("amount");
  const [discount, setDiscount] = useState("20");
  const [servicePercent, setServicePercent] = useState("0");
  const [vatPercent, setVatPercent] = useState("0");
  const [delivery, setDelivery] = useState("0");
  const [splitMode, setSplitMode] = useState<SplitMode>("proportional-discount");
  const [accountName, setAccountName] = useState("");
  const [promptpayNumber, setPromptpayNumber] = useState("");
  const [accountProfiles, setAccountProfiles] = useState<AccountProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState("");
  const [billName, setBillName] = useState("");
  const [qrCodes, setQrCodes] = useState<Record<string, string>>({});
  const [summaryQrCode, setSummaryQrCode] = useState("");
  const [paidPeople, setPaidPeople] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState("");
  const [qrError, setQrError] = useState("");
  const [exportingPersonId, setExportingPersonId] = useState("");
  const [sharingSummary, setSharingSummary] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    const savedState = readSavedState();
    if (savedState) {
      setPeople(savedState.people);
      setDiscountType(savedState.discountType);
      setDiscount(savedState.discount);
      setServicePercent(savedState.servicePercent);
      setVatPercent(savedState.vatPercent);
      setDelivery(savedState.delivery);
      setSplitMode(savedState.splitMode);
      setAccountName(savedState.accountName);
      setPromptpayNumber(savedState.promptpayNumber);
      setAccountProfiles(savedState.accountProfiles);
      setActiveProfileId(savedState.activeProfileId);
      setBillName(savedState.billName);
    }

    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const nextIsDark =
      savedTheme === "dark" ||
      (savedTheme === null && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setIsDark(nextIsDark);
    document.documentElement.classList.toggle("dark", nextIsDark);
    setHydrated(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    if (hydrated) {
      window.localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    }
  }, [hydrated, isDark]);

  useEffect(() => {
    if (!hydrated) return;
    const state: SavedState = {
      people,
      discountType,
      discount,
      servicePercent,
      vatPercent,
      delivery,
      splitMode,
      accountName,
      promptpayNumber,
      accountProfiles,
      activeProfileId,
      billName
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [
    hydrated,
    people,
    discountType,
    discount,
    servicePercent,
    vatPercent,
    delivery,
    splitMode,
    accountName,
    promptpayNumber,
    accountProfiles,
    activeProfileId,
    billName
  ]);

  const calculation = useMemo(
    () => calculateSplit(people, discountType, discount, servicePercent, vatPercent, delivery, splitMode),
    [people, discountType, discount, servicePercent, vatPercent, delivery, splitMode]
  );

  const validation = useMemo(
    () =>
      buildValidation(
        people,
        discountType,
        discount,
        servicePercent,
        vatPercent,
        delivery,
        accountName,
        promptpayNumber,
        calculation
      ),
    [people, discountType, discount, servicePercent, vatPercent, delivery, accountName, promptpayNumber, calculation]
  );

  const canGenerateQr =
    !validation.hasCalculationError &&
    !validation.accountNameError &&
    !validation.promptPayError &&
    promptpayNumber.trim() !== "" &&
    calculation.results.length > 0;

  useEffect(() => {
    if (!hydrated) return;
    const cleanedPromptPay = normalizePromptPayNumber(promptpayNumber);
    if (!cleanedPromptPay || validation.promptPayError) {
      setSummaryQrCode("");
      return;
    }

    let active = true;
    void generatePromptPayQrWithoutAmount(cleanedPromptPay)
      .then((dataUrl) => {
        if (active) setSummaryQrCode(dataUrl);
      })
      .catch(() => {
        if (active) setSummaryQrCode("");
      });

    return () => {
      active = false;
    };
  }, [hydrated, promptpayNumber, validation.promptPayError]);

  const updatePersonName = useCallback((id: string, name: string) => {
    setPeople((current) =>
      current.map((person) => (person.id === id ? { ...person, name } : person))
    );
    setQrCodes({});
  }, []);

  const addPerson = useCallback(() => {
    setPeople((current) => [
      ...current,
      { id: createId(), name: `คนที่ ${current.length + 1}`, items: [createFoodItem()] }
    ]);
    setQrCodes({});
  }, []);

  const removePerson = useCallback((id: string) => {
    setPeople((current) => current.filter((person) => person.id !== id));
    setQrCodes({});
  }, []);

  const addFoodItem = useCallback((personId: string) => {
    setPeople((current) =>
      current.map((person) =>
        person.id === personId
          ? { ...person, items: [...person.items, createFoodItem()] }
          : person
      )
    );
    setQrCodes({});
  }, []);

  const updateFoodItem = useCallback(
    (personId: string, itemId: string, patch: Partial<FoodItem>) => {
      setPeople((current) =>
        current.map((person) =>
          person.id === personId
            ? {
                ...person,
                items: person.items.map((item) =>
                  item.id === itemId ? { ...item, ...patch } : item
                )
              }
            : person
        )
      );
      setQrCodes({});
    },
    []
  );

  const removeFoodItem = useCallback((personId: string, itemId: string) => {
    setPeople((current) =>
      current.map((person) =>
        person.id === personId
          ? { ...person, items: person.items.filter((item) => item.id !== itemId) }
          : person
      )
    );
    setQrCodes({});
  }, []);

  const formatExpenseField = useCallback((field: ExpenseField) => {
    if (field === "delivery") setDelivery((value) => formatMoneyInput(value));
  }, []);

  const formatDiscount = useCallback(() => {
    setDiscount((value) =>
      discountType === "percent" ? formatPercentInput(value) : formatMoneyInput(value)
    );
  }, [discountType]);

  const formatPercentField = useCallback((field: PercentField) => {
    if (field === "servicePercent") setServicePercent((value) => formatPercentInput(value));
    if (field === "vatPercent") setVatPercent((value) => formatPercentInput(value));
  }, []);

  const selectAccountProfile = useCallback(
    (id: string) => {
      setActiveProfileId(id);
      const profile = accountProfiles.find((item) => item.id === id);
      if (!profile) return;
      setAccountName(profile.accountName);
      setPromptpayNumber(profile.promptpayNumber);
      setQrCodes({});
    },
    [accountProfiles]
  );

  const saveAccountProfile = useCallback(() => {
    const cleanedPromptPay = normalizePromptPayNumber(promptpayNumber);
    if (accountName.trim() === "" || promptpayNumber.trim() === "" || !/^\d+$/.test(promptpayNumber.trim())) {
      setQrError("กรอกชื่อบัญชีและเลข PromptPay เป็นตัวเลขก่อนบันทึกบัญชี");
      return;
    }

    const existingProfile = accountProfiles.find(
      (profile) => profile.promptpayNumber === cleanedPromptPay
    );
    const profileId = activeProfileId || existingProfile?.id || createId();
    const nextProfile: AccountProfile = {
      id: profileId,
      accountName: accountName.trim(),
      promptpayNumber: cleanedPromptPay
    };

    setAccountProfiles((current) =>
      current.some((profile) => profile.id === profileId)
        ? current.map((profile) => (profile.id === profileId ? nextProfile : profile))
        : [...current, nextProfile]
    );
    setActiveProfileId(profileId);
    setPromptpayNumber(cleanedPromptPay);
    setQrError("");
    setToast("บันทึกบัญชีนี้แล้ว");
    window.setTimeout(() => setToast(""), 1800);
  }, [accountName, accountProfiles, activeProfileId, promptpayNumber]);

  const generateQrCodes = useCallback(async () => {
    setQrError("");
    setToast("");
    if (!canGenerateQr) {
      setQrError("กรอกชื่อบัญชีและ PromptPay เป็นตัวเลขก่อนสร้าง QR");
      return;
    }

    try {
      const entries = await Promise.all(
        calculation.results.map(async (result) => {
          const payload = generatePromptPayPayload(promptpayNumber.trim(), {
            amount: centsToPromptPayAmount(result.totalCents)
          });
          const dataUrl = await QRCode.toDataURL(payload, {
            errorCorrectionLevel: "M",
            margin: 1,
            width: 360
          });
          return [result.id, dataUrl] as const;
        })
      );
      setQrCodes(Object.fromEntries(entries));
      setToast("คำนวณและสร้าง QR สำเร็จ");
      triggerConfetti(setShowConfetti);
    } catch {
      setQrError("สร้าง QR ไม่สำเร็จ กรุณาตรวจเลข PromptPay แล้วลองอีกครั้ง");
    }
  }, [calculation.results, canGenerateQr, promptpayNumber]);

  const copyAmount = useCallback(async (amountText: string) => {
    await navigator.clipboard.writeText(amountText);
    setToast(`คัดลอก ${amountText} บาทแล้ว`);
    window.setTimeout(() => setToast(""), 1800);
  }, []);

  const shareAllSummary = useCallback(async () => {
    setQrError("");
    setToast("");
    if (calculation.results.length === 0 || validation.hasCalculationError) {
      setQrError("ตรวจรายการอาหารและยอดให้ถูกต้องก่อนแชร์สรุป");
      return;
    }
    if (promptpayNumber.trim() === "" || validation.promptPayError) {
      setQrError("กรอก PromptPay เป็นตัวเลขก่อนแชร์สรุปทั้งหมด");
      return;
    }

    setSharingSummary(true);
    try {
      const cleanedPromptPay = normalizePromptPayNumber(promptpayNumber);
      const text = buildAllSummaryText({
        calculation,
        billName,
        accountName,
        promptpayNumber
      });
      const qrDataUrl = summaryQrCode || (await generatePromptPayQrWithoutAmount(cleanedPromptPay));
      if (!summaryQrCode) setSummaryQrCode(qrDataUrl);
      const file = await dataUrlToFile(qrDataUrl, "fairmeal-summary-qr.png");
      const shareData: ShareData = {
        title: "FairMeal Splitter",
        text,
        files: [file]
      };
      const navigatorWithShare = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };

      if (
        typeof navigatorWithShare.share === "function" &&
        (!navigatorWithShare.canShare || navigatorWithShare.canShare(shareData))
      ) {
        try {
          await navigatorWithShare.share(shareData);
          setToast("แชร์สรุปทั้งหมดแล้ว");
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "AbortError")) throw error;
        }
      } else {
        await navigator.clipboard.writeText(text);
        downloadDataUrl(qrDataUrl, "fairmeal-summary-qr.png");
        setToast("คัดลอกสรุปแล้ว และดาวน์โหลด QR แล้ว");
      }
    } catch {
      setQrError("แชร์สรุปทั้งหมดไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setSharingSummary(false);
      window.setTimeout(() => setToast(""), 2200);
    }
  }, [
    accountName,
    billName,
    calculation,
    promptpayNumber,
    summaryQrCode,
    validation.hasCalculationError,
    validation.promptPayError
  ]);

  const sharePersonToLine = useCallback(
    (result: PersonResult) => {
      openLineShare(
        [
          "FairMeal Splitter",
          buildPersonShareText(result),
          accountName.trim() ? `บัญชี: ${accountName.trim()}` : "ยังไม่ได้กรอกชื่อบัญชี",
          promptpayNumber.trim()
            ? `PromptPay: ${maskPromptPayNumber(promptpayNumber)}`
            : "ยังไม่ได้กรอก PromptPay"
        ].join("\n")
      );
    },
    [accountName, promptpayNumber]
  );

  const sharePersonCard = useCallback(
    async (result: PersonResult) => {
      setQrError("");
      setToast("");
      if (accountName.trim() === "" || promptpayNumber.trim() === "" || validation.promptPayError) {
        setQrError("กรอกชื่อบัญชีและ PromptPay เป็นตัวเลขก่อนแชร์การ์ด");
        return;
      }

      setExportingPersonId(result.id);
      try {
        let qrCode = qrCodes[result.id];
        if (!qrCode) {
          qrCode = await generatePromptPayQrWithAmount(promptpayNumber, result.totalCents);
          setQrCodes((current) => ({ ...current, [result.id]: qrCode }));
          await waitForNextPaint();
        }

        const personText = buildPersonShareText(result);
        const fallbackName = `${safeFileName(personText.split("\n")[0]) || "fairmeal-card"}.png`;
        const file = await exportElementToPng(getShareCardElementId(result.id));
        const status = await shareImageOrDownload(file, fallbackName);
        if (status === "shared") setToast("แชร์การ์ดแล้ว");
        if (status === "downloaded") setToast("ดาวน์โหลดการ์ด PNG แล้ว");
      } catch {
        setQrError("แชร์การ์ดไม่สำเร็จ กรุณาลองอีกครั้ง");
      } finally {
        setExportingPersonId("");
        window.setTimeout(() => setToast(""), 2000);
      }
    },
    [accountName, promptpayNumber, qrCodes, validation.promptPayError]
  );

  const saveQr = useCallback(
    (result: PersonResult) => {
      const qrCode = qrCodes[result.id];
      if (!qrCode) return;
      const link = document.createElement("a");
      link.href = qrCode;
      link.download = `fairmeal-${result.name.replace(/\s+/g, "-")}-${formatMoney(result.totalCents)}.png`;
      link.click();
    },
    [qrCodes]
  );

  const togglePaid = useCallback((id: string) => {
    setPaidPeople((current) => ({ ...current, [id]: !current[id] }));
  }, []);

  const clearAll = useCallback(() => {
    setPeople([]);
    setDiscountType("amount");
    setDiscount("0");
    setServicePercent("0");
    setVatPercent("0");
    setDelivery("0");
    setSplitMode("proportional-discount");
    setAccountName("");
    setPromptpayNumber("");
    setActiveProfileId("");
    setBillName("");
    setQrCodes({});
    setSummaryQrCode("");
    setPaidPeople({});
    setQrError("");
    setToast("ล้างข้อมูลแล้ว");
  }, []);

  const loadSample = useCallback(() => {
    setPeople(samplePeople);
    setDiscountType("amount");
    setDiscount("20");
    setServicePercent("0");
    setVatPercent("0");
    setDelivery("0");
    setSplitMode("proportional-discount");
    setBillName("ตัวอย่าง FairMeal");
    setQrCodes({});
    setPaidPeople({});
    setQrError("");
    setToast("โหลดตัวอย่างแล้ว");
  }, []);

  const importOcrReceipt = useCallback((receipt: OcrReceiptResult, assignments: Record<string, string>) => {
    const existingIds = new Set(people.map((person) => person.id));
    const itemsByPerson = new Map<string, FoodItem[]>();
    const unassignedItems: FoodItem[] = [];

    receipt.items.forEach((item, index) => {
      const foodItem = createFoodItem(
        item.name.trim() || `รายการที่ ${index + 1}`,
        Math.max(0, item.totalPrice)
      );
      const assignedPersonId = assignments[String(index)];
      if (assignedPersonId && existingIds.has(assignedPersonId)) {
        itemsByPerson.set(assignedPersonId, [
          ...(itemsByPerson.get(assignedPersonId) ?? []),
          foodItem
        ]);
      } else {
        unassignedItems.push(foodItem);
      }
    });

    const importedPeople = people.map((person) => ({
      ...person,
      items: [...person.items, ...(itemsByPerson.get(person.id) ?? [])]
    }));

    if (unassignedItems.length > 0) {
      const unassignedIndex = importedPeople.findIndex(
        (person) => person.name.trim() === "ยังไม่ระบุคน"
      );
      if (unassignedIndex >= 0) {
        importedPeople[unassignedIndex] = {
          ...importedPeople[unassignedIndex],
          items: [...importedPeople[unassignedIndex].items, ...unassignedItems]
        };
      } else {
        importedPeople.push({
          id: createId(),
          name: "ยังไม่ระบุคน",
          items: unassignedItems
        });
      }
    }

    const originalCents = receipt.items.reduce(
      (sum, item) => sum + Math.max(0, Math.round(item.totalPrice * 100)),
      0
    );
    const discountCents =
      receipt.discount.type === "percent"
        ? Math.round(originalCents * (Math.min(Math.max(receipt.discount.value, 0), 100) / 100))
        : Math.round(Math.max(receipt.discount.value, 0) * 100);
    const afterDiscountCents = Math.max(0, originalCents - Math.min(discountCents, originalCents));
    const serviceCents = Math.round(afterDiscountCents * (Math.max(receipt.serviceCharge, 0) / 100));
    const vatCents = Math.round(afterDiscountCents * (Math.max(receipt.vat, 0) / 100));
    const grandTotalCents = Math.round(Math.max(receipt.grandTotal, 0) * 100);
    const deliveryFeeCents = Math.max(
      0,
      grandTotalCents - (afterDiscountCents + serviceCents + vatCents)
    );

    setPeople(importedPeople);
    setDiscountType(receipt.discount.type);
    setDiscount(
      receipt.discount.type === "percent"
        ? formatPercentInput(String(receipt.discount.value))
        : formatMoneyInput(String(receipt.discount.value))
    );
    setServicePercent(formatPercentInput(String(receipt.serviceCharge)));
    setVatPercent(formatPercentInput(String(receipt.vat)));
    setDelivery(formatMoneyInput(String(deliveryFeeCents / 100)));
    setBillName(receipt.restaurantName.trim());
    setQrCodes({});
    setPaidPeople({});
    setToast("นำเข้ารายการจาก OCR แล้ว");
  }, [people]);

  return (
    <main className="min-h-screen pb-28 text-zinc-950 dark:text-zinc-50">
      <SummaryBar
        originalTotalCents={calculation.originalTotalCents}
        netTotalCents={calculation.netTotalCents}
        peopleCount={people.length}
        isDark={isDark}
        onToggleTheme={() => setIsDark((current) => !current)}
      />
      <ConfettiBurst show={showConfetti} />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6 lg:py-8">
        <section className="rounded-[2rem] border border-white/80 bg-white/82 p-5 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/78 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-black text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                <Sparkles className="h-4 w-4" />
                ใส่รายการอาหาร แล้วระบบจะคำนวณให้อัตโนมัติ
              </p>
              <h1 className="mt-4 text-4xl font-black tracking-normal text-zinc-950 dark:text-white sm:text-5xl">
                FairMeal Splitter
              </h1>
              <p className="mt-3 text-base font-semibold leading-7 text-zinc-600 dark:text-zinc-300">
                หารค่าอาหารแบบแฟร์ สรุปยอดชัด พร้อม QR PromptPay ต่อคนในหน้าเดียว
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:min-w-[24rem]">
              <QuickAction icon={RotateCcw} label="ล้างทั้งหมด" onClick={clearAll} />
              <QuickAction icon={ClipboardList} label="โหลดตัวอย่าง" onClick={loadSample} />
              <QuickAction icon={Share2} label="แชร์สรุปทั้งหมด" onClick={shareAllSummary} />
            </div>
          </div>
        </section>

        <ReceiptOcrPanel people={people} onImportReceipt={importOcrReceipt} />

        <div className="grid gap-5 lg:grid-cols-[1fr_24rem] lg:items-start">
          <div className="space-y-5">
            <section className="rounded-[2rem] border border-zinc-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-zinc-900/84 sm:p-5">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
                    Meal members
                  </p>
                  <h2 className="text-2xl font-black text-zinc-950 dark:text-white">
                    ใครกินอะไรบ้าง 🍽️
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addPerson}
                  className="hidden h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 font-black text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950 sm:flex"
                >
                  <Plus className="h-5 w-5" />
                  เพิ่มคน
                </button>
              </div>

              <AnimatePresence mode="popLayout">
                {people.length === 0 ? (
                  <EmptyState key="empty" onAddPerson={addPerson} />
                ) : (
                  <motion.div key="people" layout className="space-y-3">
                    {people.map((person, index) => (
                      <PersonCard
                        key={person.id}
                        person={person}
                        index={index}
                        sharePercent={getSharePercent(person, calculation.originalTotalCents)}
                        personTotalCents={getPersonFoodCents(person)}
                        nameError={validation.personErrors[person.id]?.name}
                        itemErrors={validation.personErrors[person.id]?.items}
                        disableRemove={people.length <= 1}
                        onNameChange={updatePersonName}
                        onAddItem={addFoodItem}
                        onUpdateItem={updateFoodItem}
                        onRemoveItem={removeFoodItem}
                        onRemove={removePerson}
                      />
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            <ExpenseSettings
              discountType={discountType}
              discount={discount}
              servicePercent={servicePercent}
              vatPercent={vatPercent}
              delivery={delivery}
              errors={validation.expenseErrors}
              onDiscountTypeChange={(value) => {
                setDiscountType(value);
                setDiscount((current) =>
                  value === "percent" ? formatPercentInput(current) : formatMoneyInput(current)
                );
                setQrCodes({});
              }}
              onDiscountChange={(value) => {
                setDiscount(value);
                setQrCodes({});
              }}
              onServicePercentChange={(value) => {
                setServicePercent(value);
                setQrCodes({});
              }}
              onVatPercentChange={(value) => {
                setVatPercent(value);
                setQrCodes({});
              }}
              onDeliveryChange={(value) => {
                setDelivery(value);
                setQrCodes({});
              }}
              onDiscountBlur={formatDiscount}
              onMoneyBlur={formatExpenseField}
              onPercentBlur={formatPercentField}
            />

            <SplitMethodTabs
              value={splitMode}
              onChange={(value) => {
                setSplitMode(value);
                setQrCodes({});
              }}
            />
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <AccountProfilePanel
              accountName={accountName}
              promptpayNumber={promptpayNumber}
              profiles={accountProfiles}
              activeProfileId={activeProfileId}
              accountNameError={validation.accountNameError}
              promptPayError={validation.promptPayError}
              canGenerateQr={canGenerateQr}
              onAccountNameChange={(value) => {
                setAccountName(value);
                setActiveProfileId("");
                setQrCodes({});
              }}
              onPromptpayNumberChange={(value) => {
                setPromptpayNumber(value);
                setActiveProfileId("");
                setQrCodes({});
              }}
              onSelectProfile={selectAccountProfile}
              onSaveProfile={saveAccountProfile}
              onGenerateQr={generateQrCodes}
            />
            <StatusMessage error={qrError} message={toast} />
            <FinalSummaryCard
              calculation={calculation}
              billName={billName}
              accountName={accountName}
              promptpayNumber={promptpayNumber}
              summaryQrCode={summaryQrCode}
              isSharing={sharingSummary}
              onBillNameChange={setBillName}
              onShare={shareAllSummary}
            />
          </aside>
        </div>

        {validation.messages.length > 0 && (
          <section
            aria-live="polite"
            className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold leading-6 text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200"
          >
            {validation.messages.map((message) => (
              <p key={message}>{message}</p>
            ))}
          </section>
        )}

        <section className="rounded-[2rem] border border-zinc-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-zinc-900/84 sm:p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
                Payments
              </p>
              <h2 className="text-2xl font-black text-zinc-950 dark:text-white">ยอดที่ต้องจ่าย</h2>
            </div>
            <span className="rounded-full bg-zinc-100 px-3 py-1.5 text-sm font-black text-zinc-600 dark:bg-zinc-950 dark:text-zinc-300">
              {calculation.results.length} รายการ
            </span>
          </div>

          <AnimatePresence mode="popLayout">
            {calculation.results.length === 0 ? (
              <EmptyState key="payment-empty" onAddPerson={addPerson} />
            ) : (
              <motion.div key="payments" layout className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {calculation.results.map((result) => (
                  <ResultCard
                    key={result.id}
                    result={result}
                    qrCode={qrCodes[result.id]}
                    accountName={accountName}
                    promptpayNumber={promptpayNumber}
                    isPaid={Boolean(paidPeople[result.id])}
                    shareCardId={getShareCardElementId(result.id)}
                    isExporting={exportingPersonId === result.id}
                    onTogglePaid={togglePaid}
                    onCopy={copyAmount}
                    onShareLine={sharePersonToLine}
                    onShareCard={sharePersonCard}
                    onSaveQr={saveQr}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      <button
        type="button"
        aria-label="เพิ่มคน"
        onClick={addPerson}
        className="fixed bottom-5 right-5 z-40 flex h-16 items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 font-black text-white shadow-lift shadow-emerald-700/20 transition hover:-translate-y-1 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-950 sm:hidden"
      >
        <Plus className="h-6 w-6" />
        เพิ่มคน
      </button>
    </main>
  );
}

function QuickAction({
  icon: Icon,
  label,
  onClick
}: {
  icon: typeof RotateCcw;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-zinc-200 bg-white px-2 text-center text-xs font-black text-zinc-800 shadow-sm transition hover:-translate-y-0.5 hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900 dark:focus:ring-offset-zinc-950 sm:text-sm"
    >
      <Icon className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
      {label}
    </button>
  );
}

function FinalSummaryCard({
  calculation,
  billName,
  accountName,
  promptpayNumber,
  summaryQrCode,
  isSharing,
  onBillNameChange,
  onShare
}: {
  calculation: CalculationResult;
  billName: string;
  accountName: string;
  promptpayNumber: string;
  summaryQrCode: string;
  isSharing: boolean;
  onBillNameChange: (value: string) => void;
  onShare: () => void;
}) {
  const displayAccountName = accountName.trim() || "ยังไม่ได้กรอกชื่อบัญชี";
  const maskedPromptPay = maskPromptPayNumber(promptpayNumber) || "ยังไม่ได้กรอก PromptPay";

  return (
    <section className="rounded-[2rem] border border-zinc-200 bg-white p-4 shadow-soft dark:border-white/10 dark:bg-zinc-900/84 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
          <ReceiptText className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-xl font-black text-zinc-950 dark:text-white">สรุปบิลสุดท้าย</h2>
          <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">ตรวจยอดก่อนแชร์หรือจ่าย</p>
        </div>
      </div>

      <label className="mt-4 block space-y-1.5">
        <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">ชื่อบิล / ร้าน (ถ้ามี)</span>
        <input
          value={billName}
          onChange={(event) => onBillNameChange(event.target.value)}
          className="h-12 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 text-sm font-black text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/12 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:focus:bg-zinc-950"
          placeholder="เช่น ร้านข้าวมื้อเย็น"
          autoComplete="off"
        />
      </label>

      <dl className="mt-4 space-y-2">
        <SummaryRow label="ยอดก่อนลด" value={calculation.originalTotalCents} />
        <SummaryTextRow label="ส่วนลดที่กรอก" value={formatDiscountEntered(calculation)} />
        <SummaryRow label="มูลค่าส่วนลดจริง" value={-calculation.discountCents} />
        <SummaryRow label="Service Charge" value={calculation.serviceCents} />
        <SummaryRow label="VAT" value={calculation.vatCents} />
        <SummaryRow label="ค่าส่ง" value={calculation.deliveryFeeCents} />
      </dl>

      <div className="mt-4 rounded-3xl bg-emerald-600 p-4 text-white shadow-lg shadow-emerald-600/20">
        <div className="flex items-end justify-between gap-3">
          <span className="text-sm font-bold text-white/78">ยอดสุทธิ</span>
          <span className="text-3xl font-black tracking-normal">{formatMoney(calculation.netTotalCents)}</span>
        </div>
        <p className="mt-1 text-right text-sm font-bold text-white/80">บาท</p>
      </div>

      <div className="mt-4 rounded-3xl border border-zinc-100 bg-zinc-50 p-4 text-center dark:border-white/10 dark:bg-zinc-950">
        <div className="mb-3 flex items-center justify-center gap-2">
          <QrCode className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
          <p className="text-sm font-black text-zinc-800 dark:text-zinc-100">QR รับเงินกลาง</p>
        </div>
        {summaryQrCode ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={summaryQrCode}
            alt="PromptPay QR กลางแบบไม่ระบุจำนวนเงิน"
            className="mx-auto h-auto w-[180px] rounded-2xl bg-white p-2 shadow-sm"
          />
        ) : (
          <div className="mx-auto grid h-[180px] w-[180px] place-items-center rounded-2xl bg-white text-zinc-400 shadow-sm dark:bg-zinc-900 dark:text-zinc-500">
            <QrCode className="h-12 w-12" />
          </div>
        )}
        <p className="mt-3 truncate text-sm font-black text-zinc-950 dark:text-white">
          {displayAccountName}
        </p>
        <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
          PromptPay: {maskedPromptPay}
        </p>
      </div>

      <button
        type="button"
        onClick={onShare}
        disabled={calculation.results.length === 0 || isSharing}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 font-black text-emerald-800 transition hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200 dark:hover:bg-emerald-400/15 dark:focus:ring-offset-zinc-950"
      >
        {isSharing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Share2 className="h-5 w-5" />}
        {isSharing ? "กำลังแชร์..." : "แชร์สรุปทั้งหมด"}
      </button>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-zinc-50 px-4 py-3 text-sm dark:bg-zinc-950">
      <dt className="font-semibold text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="font-black text-zinc-950 dark:text-zinc-100">{formatMoney(value)} บาท</dd>
    </div>
  );
}

function SummaryTextRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-zinc-50 px-4 py-3 text-sm dark:bg-zinc-950">
      <dt className="font-semibold text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="font-black text-zinc-950 dark:text-zinc-100">{value}</dd>
    </div>
  );
}

function formatDiscountEntered(calculation: CalculationResult) {
  if (calculation.discountType === "percent") return `${calculation.discountValue}%`;
  return `${formatMoney(Math.round(calculation.discountValue * 100))} บาท`;
}

function StatusMessage({ error, message }: { error: string; message: string }) {
  if (!error && !message) return null;
  return (
    <p
      aria-live="polite"
      className={cn(
        "rounded-2xl px-4 py-3 text-sm font-black",
        error
          ? "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300"
          : "flex items-center gap-2 bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
      )}
    >
      {!error && <CheckCircle2 className="h-4 w-4" />}
      {error || message}
    </p>
  );
}

function ConfettiBurst({ show }: { show: boolean }) {
  const pieces = [
    ["left-[8%]", "bg-emerald-400", 0],
    ["left-[16%]", "bg-amber-400", 0.04],
    ["left-[24%]", "bg-teal-400", 0.08],
    ["left-[33%]", "bg-lime-400", 0.02],
    ["left-[42%]", "bg-emerald-500", 0.12],
    ["left-[52%]", "bg-amber-500", 0.05],
    ["left-[61%]", "bg-teal-500", 0.1],
    ["left-[70%]", "bg-lime-500", 0.03],
    ["left-[79%]", "bg-emerald-300", 0.13],
    ["left-[88%]", "bg-amber-300", 0.06]
  ] as const;

  return (
    <AnimatePresence>
      {show && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-64 overflow-hidden">
          {pieces.map(([left, color, delay], index) => (
            <motion.span
              key={`${left}-${index}`}
              initial={{ y: -20, opacity: 0, rotate: 0 }}
              animate={{ y: 230, opacity: [0, 1, 1, 0], rotate: 240 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.15, delay, ease: "easeOut" }}
              className={cn("absolute top-0 h-3 w-3 rounded-sm", left, color)}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}

function buildValidation(
  people: Person[],
  discountType: DiscountType,
  discount: string,
  servicePercent: string,
  vatPercent: string,
  delivery: string,
  accountName: string,
  promptpayNumber: string,
  calculation: CalculationResult
) {
  const messages: string[] = [];
  const personErrors: Record<string, { name?: string; items?: Record<string, string> }> = {};
  const expenseErrors: {
    discount?: string;
    servicePercent?: string;
    vatPercent?: string;
    delivery?: string;
  } = {};

  people.forEach((person, index) => {
    const errors: { name?: string; items?: Record<string, string> } = {};
    const itemErrors: Record<string, string> = {};
    if (person.name.trim() === "") errors.name = `ชื่อคนที่ ${index + 1} ต้องไม่ว่าง`;
    person.items.forEach((item, itemIndex) => {
      if (!Number.isFinite(item.price)) {
        itemErrors[item.id] = "ราคาต้องเป็นตัวเลข";
        messages.push(`${person.name || `คนที่ ${index + 1}`} รายการที่ ${itemIndex + 1} ต้องเป็นตัวเลข`);
      } else if (item.price < 0) {
        itemErrors[item.id] = "ราคาต้องไม่ติดลบ";
        messages.push(`${person.name || `คนที่ ${index + 1}`} รายการที่ ${itemIndex + 1} ราคาต้องไม่ติดลบ`);
      }
    });
    if (Object.keys(itemErrors).length > 0) errors.items = itemErrors;
    if (errors.name || errors.items) {
      personErrors[person.id] = errors;
      if (errors.name) messages.push(errors.name);
    }
  });

  if (people.length === 0) messages.push("ต้องมีรายชื่ออย่างน้อย 1 คน");
  const discountValue = parseDecimal(discount);
  if (isNegativeNumber(discount)) {
    expenseErrors.discount = "ส่วนลดต้องไม่ติดลบ";
    messages.push(expenseErrors.discount);
  } else if (discountType === "percent" && discountValue > 100) {
    expenseErrors.discount = "ส่วนลดเปอร์เซ็นต์ต้องไม่เกิน 100";
    messages.push(expenseErrors.discount);
  } else if (discountType === "amount" && calculation.requestedDiscountCents > calculation.originalTotalCents) {
    expenseErrors.discount = "ส่วนลดบาทต้องไม่มากกว่ายอดอาหารรวม";
    messages.push(expenseErrors.discount);
  }
  if (isNegativeNumber(servicePercent)) {
    expenseErrors.servicePercent = "Service Charge % ต้องไม่ติดลบ";
    messages.push(expenseErrors.servicePercent);
  }
  if (isNegativeNumber(vatPercent)) {
    expenseErrors.vatPercent = "VAT % ต้องไม่ติดลบ";
    messages.push(expenseErrors.vatPercent);
  }
  if (isNegativeNumber(delivery)) {
    expenseErrors.delivery = "ค่าส่งต้องไม่ติดลบ";
    messages.push(expenseErrors.delivery);
  }

  const accountNameError =
    promptpayNumber.trim() !== "" && accountName.trim() === ""
      ? "กรอกชื่อบัญชีก่อนสร้าง QR"
      : "";
  const promptPayError =
    promptpayNumber.trim() !== "" && !/^\d+$/.test(promptpayNumber.trim())
      ? "PromptPay ต้องเป็นตัวเลขเท่านั้น"
      : "";
  if (accountNameError) messages.push(accountNameError);
  if (promptPayError) messages.push(promptPayError);

  return {
    messages,
    personErrors,
    expenseErrors,
    accountNameError,
    promptPayError,
    hasCalculationError:
      people.length === 0 ||
      Object.keys(personErrors).length > 0 ||
      Boolean(
        expenseErrors.discount ||
          expenseErrors.servicePercent ||
          expenseErrors.vatPercent ||
          expenseErrors.delivery
      )
  };
}

function readSavedState(): SavedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    if (!Array.isArray(parsed.people) || !isSplitMode(parsed.splitMode)) return null;
    const accountProfiles = Array.isArray(parsed.accountProfiles)
      ? parsed.accountProfiles
          .filter(
            (profile): profile is AccountProfile =>
              Boolean(
                profile &&
                  typeof profile.id === "string" &&
                  typeof profile.accountName === "string" &&
                  typeof profile.promptpayNumber === "string"
              )
          )
          .map((profile) => ({
            id: profile.id,
            accountName: profile.accountName,
            promptpayNumber: profile.promptpayNumber
          }))
      : [];

    return {
      people: parsed.people
        .filter(isRecord)
        .filter((person) => typeof person.id === "string")
        .map(normalizeSavedPerson),
      discount: typeof parsed.discount === "string" ? parsed.discount : "0",
      discountType: isDiscountType(parsed.discountType) ? parsed.discountType : "amount",
      servicePercent: typeof parsed.servicePercent === "string" ? parsed.servicePercent : "0",
      vatPercent: typeof parsed.vatPercent === "string" ? parsed.vatPercent : "0",
      delivery: typeof parsed.delivery === "string" ? parsed.delivery : "0",
      splitMode: parsed.splitMode,
      accountName: typeof parsed.accountName === "string" ? parsed.accountName : "",
      promptpayNumber:
        typeof parsed.promptpayNumber === "string"
          ? parsed.promptpayNumber
          : typeof parsed.promptPayId === "string"
            ? parsed.promptPayId
            : "",
      accountProfiles,
      activeProfileId: typeof parsed.activeProfileId === "string" ? parsed.activeProfileId : "",
      billName: typeof parsed.billName === "string" ? parsed.billName : ""
    };
  } catch {
    return null;
  }
}

function normalizeSavedPerson(person: Record<string, unknown>): Person {
  const migratedItems =
    Array.isArray(person.items)
      ? person.items.filter(isRecord).map((item, index) => ({
          id: typeof item.id === "string" ? item.id : createId(),
          name: typeof item.name === "string" ? item.name : `รายการที่ ${index + 1}`,
          price: toFiniteNumber(item.price, 0)
        }))
      : typeof person.amount === "string"
        ? [createFoodItem("ยอดอาหารเดิม", parseMoneyToCents(person.amount) / 100)]
        : [];

  return {
    id: String(person.id),
    name: typeof person.name === "string" ? person.name : "",
    items: migratedItems
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function isSplitMode(value: unknown): value is SplitMode {
  return value === "proportional-discount" || value === "equal-discount" || value === "equal-total";
}

function isDiscountType(value: unknown): value is DiscountType {
  return value === "amount" || value === "percent";
}

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `person-${Date.now()}`;
}

function createFoodItem(name = "", price = 0): FoodItem {
  return {
    id: createId(),
    name,
    price
  };
}

function toFiniteNumber(value: unknown, fallback: number) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getSharePercent(person: Person, originalTotalCents: number) {
  if (originalTotalCents <= 0) return 0;
  return (getPersonFoodCents(person) / originalTotalCents) * 100;
}

async function generatePromptPayQrWithAmount(promptpayNumber: string, totalCents: number) {
  const payload = generatePromptPayPayload(normalizePromptPayNumber(promptpayNumber), {
    amount: centsToPromptPayAmount(totalCents)
  });
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 360
  });
}

function getShareCardElementId(resultId: string) {
  return `fairmeal-share-card-${resultId}`;
}

function safeFileName(value: string) {
  return value
    .trim()
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 90);
}

async function waitForNextPaint() {
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

function openLineShare(message: string) {
  const url = `https://line.me/R/share?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank");
}

function triggerConfetti(setShowConfetti: (value: boolean) => void) {
  setShowConfetti(true);
  window.setTimeout(() => setShowConfetti(false), 1300);
}
