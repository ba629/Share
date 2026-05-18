export type FoodItem = {
  id: string;
  name: string;
  price: number;
  shared?: boolean;
};

export type SharedItem = {
  id: string;
  name: string;
  price: number;
  participantIds: string[];
};

export type Person = {
  id: string;
  name: string;
  items: FoodItem[];
  weight?: number;
};

export type AccountProfile = {
  id: string;
  accountName: string;
  promptpayNumber: string;
};

export type SplitMode = "fair" | "equal" | "weighted" | "shared-only";

export type DiscountType = "amount" | "percent";

export type ExpenseMode = "amount" | "percent";

export type RoundingMode = "none" | "nearest-1" | "nearest-5" | "nearest-10";

export type PaymentStatus = "pending" | "review" | "paid";

export type PersonResult = {
  id: string;
  name: string;
  items: FoodItem[];
  weight: number;
  personalFoodCents: number;
  sharedFoodCents: number;
  foodCents: number;
  discountCents: number;
  serviceCents: number;
  vatCents: number;
  deliveryFeeCents: number;
  roundingAdjustmentCents: number;
  totalCents: number;
};

export type CalculationResult = {
  originalTotalCents: number;
  sharedTotalCents: number;
  requestedDiscountCents: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  discountCents: number;
  afterDiscountCents: number;
  serviceMode: ExpenseMode;
  serviceCents: number;
  vatMode: ExpenseMode;
  vatCents: number;
  deliveryMode: ExpenseMode;
  deliveryFeeCents: number;
  unroundedNetTotalCents: number;
  roundingMode: RoundingMode;
  roundingAdjustmentCents: number;
  netTotalCents: number;
  results: PersonResult[];
};

export const samplePeople: Person[] = [
  { id: "a", name: "", weight: 1, items: [{ id: "a-item-1", name: "กะเพราไก่", price: 70 }] },
  { id: "b", name: "", weight: 1, items: [{ id: "b-item-1", name: "ข้าวผัด", price: 50 }] }
];

export const splitModeLabels: Record<SplitMode, string> = {
  fair: "Fair Split",
  equal: "Equal Split",
  weighted: "Weighted",
  "shared-only": "Shared Only"
};

export const splitModeDescriptions: Record<SplitMode, string> = {
  fair: "กินเท่าไหร่จ่ายเท่านั้น รวมรายการแชร์ตามผู้ที่เลือก",
  equal: "รวมอาหารทั้งหมดแล้วหารเท่ากัน เหมาะกับมื้อที่แชร์กันจริง ๆ",
  weighted: "หารตามน้ำหนักที่กำหนดเอง เช่น ผู้ใหญ่/เด็ก หรือคนกินเยอะ/น้อย",
  "shared-only": "คิดเฉพาะรายการแชร์ เหมาะกับแยกบิลรายการที่แชร์ออกจากรายการส่วนตัว"
};

export function formatParticipantFallback(index: number): string {
  return `ผู้สั่ง #${index + 1}`;
}

export function parseMoneyToCents(value: string): number {
  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return 0;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
}

export function parsePercent(value: string): number {
  const parsed = Number(value.trim().replace(/,/g, ""));
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

export function parseDecimal(value: string): number {
  const parsed = Number(value.trim().replace(/,/g, ""));
  if (!Number.isFinite(parsed)) return 0;
  return parsed;
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export function formatMoneyInput(value: string): string {
  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return "";
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return value;
  return parsed.toFixed(2);
}

export function moneyNumberToCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

export function getPersonFoodCents(person: Person): number {
  return person.items.reduce((sum, item) => sum + Math.max(0, moneyNumberToCents(item.price)), 0);
}

export function getPersonWeight(person: Person): number {
  return Number.isFinite(person.weight) && Number(person.weight) > 0 ? Number(person.weight) : 1;
}

export function formatPercentInput(value: string): string {
  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return "";
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return value;
  return Number.isInteger(parsed) ? String(parsed) : parsed.toFixed(2);
}

export function isNegativeNumber(value: string): boolean {
  const trimmed = value.trim();
  return trimmed !== "" && Number(trimmed.replace(/,/g, "")) < 0;
}

export function centsToPromptPayAmount(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export function normalizePromptPayNumber(value: string): string {
  return value.replace(/\D/g, "");
}

export function maskPromptPayNumber(value: string): string {
  const digits = normalizePromptPayNumber(value);
  if (digits.length === 0) return "";
  if (digits.length >= 7) {
    return `${digits.slice(0, 3)}-xxx-${digits.slice(-4)}`;
  }
  if (digits.length > 3) {
    return `${digits.slice(0, 3)}-${"x".repeat(Math.max(digits.length - 3, 1))}`;
  }
  return digits;
}

export function calculateSplit(
  people: Person[],
  sharedItems: SharedItem[],
  discountType: DiscountType,
  discountInput: string,
  serviceMode: ExpenseMode,
  serviceInput: string,
  vatMode: ExpenseMode,
  vatInput: string,
  deliveryMode: ExpenseMode,
  deliveryFeeInput: string,
  mode: SplitMode,
  roundingMode: RoundingMode
): CalculationResult {
  const personalTotals = Object.fromEntries(
    people.map((person) => [person.id, getPersonFoodCents(person)])
  );
  const sharedTotals = allocateSharedItems(people, sharedItems);
  const sharedTotalCents = Object.values(sharedTotals).reduce((sum, cents) => sum + cents, 0);
  const allFoodTotalCents =
    people.reduce((sum, person) => sum + (personalTotals[person.id] ?? 0), 0) + sharedTotalCents;
  const originalTotalCents = mode === "shared-only" ? sharedTotalCents : allFoodTotalCents;
  const baseAllocations = allocateBaseAmounts(people, personalTotals, sharedTotals, originalTotalCents, mode);
  const discountValue = Math.max(0, parseDecimal(discountInput));
  const requestedDiscountCents =
    discountType === "percent"
      ? Math.round(originalTotalCents * (discountValue / 100))
      : Math.max(0, parseMoneyToCents(discountInput));
  const discountCents =
    discountType === "percent"
      ? Math.min(Math.round(originalTotalCents * (Math.min(discountValue, 100) / 100)), originalTotalCents)
      : Math.min(requestedDiscountCents, originalTotalCents);
  const discountAmount = discountCents / 100;
  const afterDiscountCents = originalTotalCents - discountCents;
  const serviceCents = resolveExpenseCents(serviceMode, serviceInput, afterDiscountCents);
  const vatCents = resolveExpenseCents(vatMode, vatInput, afterDiscountCents);
  const deliveryFeeCents = resolveExpenseCents(deliveryMode, deliveryFeeInput, afterDiscountCents);
  const unroundedNetTotalCents = afterDiscountCents + serviceCents + vatCents + deliveryFeeCents;
  const targetNetTotalCents = roundCents(unroundedNetTotalCents, roundingMode);

  const count = people.length;
  const equalWeights = people.map(() => (count > 0 ? 1 : 0));
  const baseWeights = people.map((person) => baseAllocations[person.id] ?? 0);
  const weightedModeWeights = people.map(getPersonWeight);
  const splitWeights =
    mode === "equal" ? equalWeights : mode === "weighted" ? weightedModeWeights : baseWeights;
  const fallbackWeights = splitWeights.some((weight) => weight > 0) ? splitWeights : equalWeights;
  const discountWeights = splitWeights;
  const discountAllocations = allocateCents(discountCents, discountWeights);
  const afterDiscountAmounts = people.map((person, index) =>
    Math.max(0, (baseAllocations[person.id] ?? 0) - (discountAllocations[index] ?? 0))
  );
  const afterDiscountWeights =
    afterDiscountAmounts.reduce((sum, cents) => sum + cents, 0) > 0 ? afterDiscountAmounts : fallbackWeights;
  const expenseWeights =
    mode === "equal" ? equalWeights : mode === "weighted" ? weightedModeWeights : afterDiscountWeights;
  const serviceAllocations = allocateCents(serviceCents, expenseWeights);
  const vatAllocations = allocateCents(vatCents, expenseWeights);
  const deliveryAllocations = allocateCents(deliveryFeeCents, expenseWeights);
  const rawTotals = people.map((person, index) =>
    Math.max(0, (baseAllocations[person.id] ?? 0) - (discountAllocations[index] ?? 0)) +
    (serviceAllocations[index] ?? 0) +
    (vatAllocations[index] ?? 0) +
    (deliveryAllocations[index] ?? 0)
  );
  const roundedTotals = allocateRoundedTotals(rawTotals, targetNetTotalCents, roundingMode);

  const results: PersonResult[] = people.map((person, index) => {
    const totalBeforeRounding = rawTotals[index] ?? 0;
    const totalCents = roundedTotals[index] ?? 0;
    return {
      id: person.id,
      name: person.name.trim() || formatParticipantFallback(index),
      weight: getPersonWeight(person),
      items: person.items.map((item) => ({
        ...item,
        price: Number.isFinite(item.price) ? Math.max(0, item.price) : 0
      })),
      personalFoodCents: personalTotals[person.id] ?? 0,
      sharedFoodCents: sharedTotals[person.id] ?? 0,
      foodCents: baseAllocations[person.id] ?? 0,
      discountCents: discountAllocations[index] ?? 0,
      serviceCents: serviceAllocations[index] ?? 0,
      vatCents: vatAllocations[index] ?? 0,
      deliveryFeeCents: deliveryAllocations[index] ?? 0,
      roundingAdjustmentCents: totalCents - totalBeforeRounding,
      totalCents
    };
  });
  const roundingAdjustmentCents = targetNetTotalCents - unroundedNetTotalCents;

  return {
    originalTotalCents,
    sharedTotalCents,
    requestedDiscountCents,
    discountType,
    discountValue,
    discountAmount,
    discountCents,
    afterDiscountCents,
    serviceMode,
    serviceCents,
    vatMode,
    vatCents,
    deliveryMode,
    deliveryFeeCents,
    unroundedNetTotalCents,
    roundingMode,
    roundingAdjustmentCents,
    netTotalCents: targetNetTotalCents,
    results
  };
}

function allocateSharedItems(people: Person[], sharedItems: SharedItem[]): Record<string, number> {
  const totals = Object.fromEntries(people.map((person) => [person.id, 0]));
  const personIds = new Set(people.map((person) => person.id));

  sharedItems.forEach((item) => {
    const participantIds = item.participantIds.filter((id) => personIds.has(id));
    if (participantIds.length === 0) return;
    const allocations = allocateCents(Math.max(0, moneyNumberToCents(item.price)), participantIds.map(() => 1));
    participantIds.forEach((id, index) => {
      totals[id] = (totals[id] ?? 0) + (allocations[index] ?? 0);
    });
  });

  return totals;
}

function allocateBaseAmounts(
  people: Person[],
  personalTotals: Record<string, number>,
  sharedTotals: Record<string, number>,
  originalTotalCents: number,
  mode: SplitMode
): Record<string, number> {
  if (mode === "equal") {
    const allocations = allocateCents(originalTotalCents, people.map(() => 1));
    return Object.fromEntries(people.map((person, index) => [person.id, allocations[index] ?? 0]));
  }

  if (mode === "weighted") {
    const allocations = allocateCents(originalTotalCents, people.map(getPersonWeight));
    return Object.fromEntries(people.map((person, index) => [person.id, allocations[index] ?? 0]));
  }

  if (mode === "shared-only") {
    return Object.fromEntries(people.map((person) => [person.id, sharedTotals[person.id] ?? 0]));
  }

  return Object.fromEntries(
    people.map((person) => [
      person.id,
      (personalTotals[person.id] ?? 0) + (sharedTotals[person.id] ?? 0)
    ])
  );
}

function resolveExpenseCents(mode: ExpenseMode, value: string, baseCents: number): number {
  if (mode === "percent") {
    return Math.max(0, Math.round(baseCents * (parsePercent(value) / 100)));
  }
  return Math.max(0, parseMoneyToCents(value));
}

function allocateCents(totalCents: number, weights: number[]): number[] {
  const sanitizedWeights = weights.map((weight) => (Number.isFinite(weight) && weight > 0 ? weight : 0));
  const weightTotal = sanitizedWeights.reduce((sum, weight) => sum + weight, 0);
  if (weights.length === 0) return [];
  if (weightTotal <= 0) return weights.map(() => 0);

  const rawAllocations = sanitizedWeights.map((weight) => totalCents * (weight / weightTotal));
  const allocations = rawAllocations.map((value) => Math.floor(value));
  let remaining = totalCents - allocations.reduce((sum, cents) => sum + cents, 0);
  const order = rawAllocations
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);

  for (let i = 0; remaining > 0 && order.length > 0; i += 1) {
    allocations[order[i % order.length].index] += 1;
    remaining -= 1;
  }

  return allocations;
}

function roundCents(cents: number, mode: RoundingMode): number {
  const unit = getRoundingUnitCents(mode);
  if (unit <= 1) return cents;
  return Math.round(cents / unit) * unit;
}

function allocateRoundedTotals(rawTotals: number[], targetCents: number, mode: RoundingMode): number[] {
  if (mode === "none") {
    const totals = rawTotals.map(Math.round);
    const diff = targetCents - totals.reduce((sum, cents) => sum + cents, 0);
    if (totals.length > 0) totals[totals.length - 1] += diff;
    return totals;
  }

  const rounded = rawTotals.map((cents) => roundCents(cents, mode));
  const diff = targetCents - rounded.reduce((sum, cents) => sum + cents, 0);
  if (rounded.length > 0) rounded[rounded.length - 1] += diff;
  return rounded;
}

function getRoundingUnitCents(mode: RoundingMode): number {
  if (mode === "nearest-1") return 100;
  if (mode === "nearest-5") return 500;
  if (mode === "nearest-10") return 1000;
  return 1;
}

export function buildLineSummary(calculation: CalculationResult): string {
  const enteredDiscount =
    calculation.discountType === "percent"
      ? `${calculation.discountValue}%`
      : `${formatMoney(Math.round(calculation.discountValue * 100))} บาท`;

  return [
    "SplitBite",
    `ส่วนลดที่กรอก: ${enteredDiscount}`,
    `มูลค่าส่วนลดจริง: ${formatMoney(calculation.discountCents)} บาท`,
    `ยอดก่อนลด: ${formatMoney(calculation.originalTotalCents)} บาท`,
    `Service Charge: ${formatMoney(calculation.serviceCents)} บาท`,
    `VAT: ${formatMoney(calculation.vatCents)} บาท`,
    `ค่าส่ง: ${formatMoney(calculation.deliveryFeeCents)} บาท`,
    `ยอดสุทธิ: ${formatMoney(calculation.netTotalCents)} บาท`,
    "",
    "ยอดที่ผู้สั่งแต่ละรายต้องจ่าย:",
    ...calculation.results.map((result) => `- ${result.name}: ${formatMoney(result.totalCents)} บาท`)
  ].join("\n");
}

export function buildPersonShareText(result: PersonResult): string {
  const itemLines =
    result.items.length > 0
      ? result.items.map(
          (item, index) =>
            `- ${item.name.trim() || `รายการที่ ${index + 1}`} ${formatMoney(Math.round(Math.max(0, item.price) * 100))}`
        )
      : ["- ยังไม่มีรายการอาหาร"];

  return [
    `${result.name}: ${formatMoney(result.totalCents)} บาท`,
    ...itemLines,
    result.sharedFoodCents > 0 ? `รายการแชร์: ${formatMoney(result.sharedFoodCents)} บาท` : "",
    `Service/VAT/ค่าส่ง: ${formatMoney(result.serviceCents + result.vatCents + result.deliveryFeeCents)} บาท`
  ].filter(Boolean).join("\n");
}

export function buildAllSummaryText({
  calculation,
  billName,
  accountName,
  promptpayNumber
}: {
  calculation: CalculationResult;
  billName?: string;
  accountName?: string;
  promptpayNumber?: string;
}): string {
  const billLine = billName?.trim() ? [`ร้าน/บิล: ${billName.trim()}`] : [];
  const accountLines =
    accountName?.trim() || promptpayNumber?.trim()
      ? [
          "",
          "โอนที่บัญชี:",
          accountName?.trim() || "ยังไม่ได้กรอกชื่อบัญชี",
          `PromptPay: ${maskPromptPayNumber(promptpayNumber ?? "") || "ยังไม่ได้กรอก"}`
        ]
      : [];

  return [
    "สรุปค่าอาหาร 🍽️",
    ...billLine,
    `ยอดรวม: ${formatMoney(calculation.originalTotalCents)} บาท`,
    calculation.sharedTotalCents > 0 ? `รายการแชร์: ${formatMoney(calculation.sharedTotalCents)} บาท` : "",
    `ส่วนลด: -${formatMoney(calculation.discountCents)} บาท`,
    `Service Charge: ${formatMoney(calculation.serviceCents)} บาท`,
    `VAT: ${formatMoney(calculation.vatCents)} บาท`,
    `ค่าส่ง: ${formatMoney(calculation.deliveryFeeCents)} บาท`,
    `ยอดสุทธิ: ${formatMoney(calculation.netTotalCents)} บาท`,
    "",
    ...calculation.results.flatMap((result, index) => [
      `${result.name}: ${formatMoney(result.totalCents)} บาท`,
      ...(result.items.length > 0
        ? result.items.map(
            (item, itemIndex) =>
              `- ${item.name.trim() || `รายการที่ ${itemIndex + 1}`} ${formatMoney(Math.round(Math.max(0, item.price) * 100))}`
          )
        : ["- ยังไม่มีรายการอาหาร"]),
      result.sharedFoodCents > 0 ? `- รายการแชร์ ${formatMoney(result.sharedFoodCents)}` : "",
      result.roundingAdjustmentCents !== 0 ? `- ปัดเศษ ${formatMoney(result.roundingAdjustmentCents)}` : "",
      ""
    ]),
    ...accountLines
  ].join("\n").trim();
}
